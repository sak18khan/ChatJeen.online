import asyncio
import uuid
import json
import redis.asyncio as redis
from typing import Dict, List, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from contextlib import asynccontextmanager
from safety_sentinel import sentinel

redis_client = None
pubsub = None

async def redis_listener():
    await pubsub.subscribe("khantalk:messages", "khantalk:events")
    async for message in pubsub.listen():
        if message["type"] == "message":
            try:
                data = json.loads(message["data"])
                target = data.get("target")
                
                # Check if this server instance holds the connection for the target
                if target in manager.connections:
                    ws = manager.connections[target]
                    
                    if message["channel"] == "khantalk:messages":
                        content = data.get("content")
                        try:
                            await ws.send_json({"type": "message", "content": content})
                        except Exception:
                            pass
                    
                    elif message["channel"] == "khantalk:events":
                        event_type = data.get("type")
                        if event_type == "matched":
                            peer_username = data.get("peer_username", "Someone")
                            your_berry = data.get("your_berry", "berry_1")
                            peer_berry = data.get("peer_berry", "berry_2")
                            try:
                                await ws.send_json({
                                    "type": "system", 
                                    "content": f"Connected to {peer_username}! Say hi!",
                                    "your_berry": your_berry,
                                    "peer_berry": peer_berry,
                                    "peer_username": peer_username
                                })
                            except Exception:
                                pass
                        elif event_type == "peer_disconnect" or event_type == "peer_rejoin":
                            await redis_client.set(f"user_state:{target}", UserState.IDLE)
                            try:
                                peer_name = data.get("peer_username", "Someone")
                                await ws.send_json({"type": "system", "content": f"{peer_name} has disconnected."})
                            except Exception:
                                pass
                            await manager.join_queue(target)
                        elif event_type == "session_end":
                            try:
                                await ws.send_json({"type": "session_end"})
                            except Exception:
                                pass
                        elif event_type == "milestone":
                            try:
                                await ws.send_json({"type": "milestone"})
                            except Exception:
                                pass
            except Exception:
                pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    global redis_client, pubsub
    redis_url = os.environ.get("REDIS_URL", "redis://localhost:6379")
    redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
    pubsub = redis_client.pubsub()
    
    # Start background listener for pub/sub
    asyncio.create_task(redis_listener())
    
    yield
    
    # Shutdown
    if pubsub:
        await pubsub.aclose()
    if redis_client:
        await redis_client.aclose()

app = FastAPI(lifespan=lifespan)

import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Serve static files built by React
app.mount("/assets", StaticFiles(directory="frontend/dist/assets"), name="assets")

@app.get("/")
async def serve_spa():
    return FileResponse("frontend/dist/index.html")

class UserState:
    IDLE = "IDLE"
    WAITING = "WAITING"
    CHATTING = "CHATTING"


class Matchmaker:
    def __init__(self):
        self.connections: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket, username: str):
        await websocket.accept()
        self.connections[user_id] = websocket
        await redis_client.set(f"username:{user_id}", username)
        await redis_client.set(f"user_state:{user_id}", UserState.IDLE)
        await self.join_queue(user_id)

    async def disconnect(self, user_id: str):
        if user_id in self.connections:
            del self.connections[user_id]
        
        await redis_client.delete(f"user_state:{user_id}")
        await redis_client.delete(f"username:{user_id}")
        await redis_client.lrem("khantalk:queue", 0, user_id)
        
        peer_id = await redis_client.get(f"session:{user_id}")
        if peer_id:
            await redis_client.delete(f"session:{user_id}")
            await redis_client.delete(f"session:{peer_id}")
            
            # Publish disconnect event to peer
            user_name = await redis_client.get(f"username:{user_id}") or "Someone"
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "peer_disconnect", "target": peer_id, "peer_username": user_name})
            )

    async def run_milestone_timer(self, user_id: str, peer_id: str):
        await asyncio.sleep(300)
        session_peer = await redis_client.get(f"session:{user_id}")
        if session_peer == peer_id:
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "milestone", "target": user_id})
            )
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "milestone", "target": peer_id})
            )

    async def join_queue(self, user_id: str):
        # Clean up any existing session
        peer_id = await redis_client.get(f"session:{user_id}")
        if peer_id:
            await redis_client.delete(f"session:{user_id}")
            await redis_client.delete(f"session:{peer_id}")
            
            # Notify peer to rejoin queue via pubsub
            user_name = await redis_client.get(f"username:{user_id}") or "Someone"
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "peer_rejoin", "target": peer_id, "peer_username": user_name})
            )

        await redis_client.set(f"user_state:{user_id}", UserState.WAITING)
        
        ws = self.connections.get(user_id)
        if ws:
            try:
                await ws.send_json({"type": "system", "content": "Searching for someone..."})
            except Exception:
                pass
            
        # Try matching atomically with a Lua script
        # The script attempts to LPOP a peer from the queue. If it gets one, it creates a session for both.
        # If the queue is empty or only has the user themselves (defensive check), it RPUSHes the user.
        lua_script = """
        local queue_key = KEYS[1]
        local peer_id = redis.call('LPOP', queue_key)
        
        if peer_id == false then
            redis.call('RPUSH', queue_key, ARGV[1])
            return nil
        else
            if peer_id == ARGV[1] then
                redis.call('RPUSH', queue_key, ARGV[1])
                return nil
            end
            return peer_id
        end
        """
        matched_peer = await redis_client.eval(lua_script, 1, "khantalk:queue", user_id)
        
        if matched_peer:
            # Match found
            await redis_client.set(f"session:{user_id}", matched_peer)
            await redis_client.set(f"session:{matched_peer}", user_id)
            await redis_client.set(f"user_state:{user_id}", UserState.CHATTING)
            await redis_client.set(f"user_state:{matched_peer}", UserState.CHATTING)
            
            user_name = await redis_client.get(f"username:{user_id}") or "Someone"
            peer_name = await redis_client.get(f"username:{matched_peer}") or "Someone"
            
            import random
            user_berry = f"berry_{random.randint(1, 5)}"
            peer_berry = f"berry_{random.randint(1, 5)}"
            
            # Notify both
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({
                    "type": "matched", 
                    "target": user_id, 
                    "peer_username": peer_name,
                    "your_berry": user_berry,
                    "peer_berry": peer_berry
                })
            )
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({
                    "type": "matched", 
                    "target": matched_peer, 
                    "peer_username": user_name,
                    "your_berry": peer_berry,
                    "peer_berry": user_berry
                })
            )
            
            # Start milestone timer
            asyncio.create_task(self.run_milestone_timer(user_id, matched_peer))

    async def handle_message(self, user_id: str, message: dict):
        if message.get("type") == "DISCONNECT_USER":
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                # Remove session gracefully
                await redis_client.delete(f"session:{user_id}")
                await redis_client.delete(f"session:{peer_id}")
                
                await redis_client.set(f"user_state:{user_id}", UserState.IDLE)
                await redis_client.set(f"user_state:{peer_id}", UserState.IDLE)
                
                # Notify both clients that session ended
                await redis_client.publish(
                    "khantalk:events", 
                    json.dumps({"type": "session_end", "target": user_id})
                )
                await redis_client.publish(
                    "khantalk:events", 
                    json.dumps({"type": "session_end", "target": peer_id})
                )
            return

        content = message.get("content", "").strip()
        if content == "/next":
            await self.join_queue(user_id)
            return

        state = await redis_client.get(f"user_state:{user_id}")
        if state == UserState.CHATTING:
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                # --- Safety Sentinel API Check ---
                score = await sentinel.check_message(content)
                if score >= sentinel.toxicity_threshold:
                    await sentinel.log_flagged_session(user_id, content, score)
                    ws = self.connections.get(user_id)
                    if ws:
                        try:
                            await ws.send_json({"type": "system", "content": "Warning: Your message violated our safety policies and was blocked."})
                        except Exception:
                            pass
                    return
                # ---------------------------------
                
                # Publish the message to the peer via redis pub/sub
                await redis_client.publish(
                    "khantalk:messages", 
                    json.dumps({"target": peer_id, "content": content})
                )
        else:
            ws = self.connections.get(user_id)
            if ws:
                try:
                    await ws.send_json({"type": "system", "content": "You are not connected to someone yet."})
                except Exception:
                    pass

manager = Matchmaker()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, username: str = "Anonymous"):
    user_id = str(uuid.uuid4())
    await manager.connect(user_id, websocket, username)
    try:
        while True:
            data = await websocket.receive_json()
            await manager.handle_message(user_id, data)
    except WebSocketDisconnect:
        await manager.disconnect(user_id)


if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("server:app", host="0.0.0.0", port=port)
