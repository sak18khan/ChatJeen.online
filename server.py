import asyncio
import uuid
import json
import os
import base64
import redis.asyncio as redis
from typing import Dict, List, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from contextlib import asynccontextmanager
from safety_sentinel import sentinel
from google.cloud import pubsub_v1
try:
    from deep_translator import GoogleTranslator
except ImportError:
    GoogleTranslator = None

redis_client = None
pubsub = None
publisher = None
topic_path = None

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
                        msg_type = data.get("msg_type", "message")
                        try:
                            await ws.send_json({"type": msg_type, "content": content})
                        except Exception:
                            pass
                    
                    elif message["channel"] == "khantalk:events":
                        event_type = data.get("type")
                        if event_type == "matched":
                            peer_username = data.get("peer_username", "Someone")
                            try:
                                await ws.send_json({
                                    "type": "system", 
                                    "content": f"Connected to {peer_username}! Say hi!",
                                    "peer_username": peer_username
                                })
                            except Exception:
                                pass
                        elif event_type == "peer_status":
                            status = data.get("status")
                            peer_name = data.get("peer_username", "Someone")
                            try:
                                if status == "offline":
                                    await ws.send_json({"type": "peer_status", "status": "offline", "content": f"{peer_name} is offline. Waiting for reconnection..."})
                                elif status == "online":
                                    await ws.send_json({"type": "peer_status", "status": "online", "content": f"{peer_name} has reconnected."})
                                elif status == "disconnected":
                                    await redis_client.set(f"user_state:{target}", UserState.IDLE)
                                    await ws.send_json({"type": "peer_status", "status": "disconnected", "content": f"{peer_name} has permanently disconnected."})
                            except Exception:
                                pass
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
    global redis_client, pubsub, publisher, topic_path
    redis_url = os.environ.get("REDIS_URL", "redis://localhost:6379")
    redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
    pubsub = redis_client.pubsub()
    
    project_id = os.environ.get("GOOGLE_CLOUD_PROJECT")
    if project_id:
        publisher = pubsub_v1.PublisherClient()
        topic_path = publisher.topic_path(project_id, "chatjeen-messages")
    
    # Start background listener for pub/sub
    asyncio.create_task(redis_listener())
    
    yield
    
    # Shutdown
    if pubsub:
        await pubsub.aclose()
    if redis_client:
        await redis_client.aclose()

app = FastAPI(lifespan=lifespan)

# CORS Configuration
allowed_origins = [
    "https://chatjeen.online", 
    "https://www.chatjeen.online"
]
env_origins = os.environ.get("ALLOWED_ORIGINS")
if env_origins:
    allowed_origins.extend(env_origins.split(","))
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Session Configuration
production_domain = os.environ.get("PRODUCTION_DOMAIN", "chatjeen.online")
app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ.get("SESSION_SECRET", "super-secret-default-key-change-me"),
    domain=production_domain,
    https_only=True,
    same_site="lax"
)

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Serve static files built by React
app.mount("/assets", StaticFiles(directory="frontend/dist/assets"), name="assets")

@app.get("/{filename:path}")
async def serve_spa(filename: str = ""):
    file_path = f"frontend/dist/{filename}"
    if filename and os.path.isfile(file_path):
        return FileResponse(file_path)
    return FileResponse("frontend/dist/index.html")

class UserState:
    IDLE = "IDLE"
    WAITING = "WAITING"
    CHATTING = "CHATTING"


class Matchmaker:
    def __init__(self):
        self.connections: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket, username: str, lang: str = "en"):
        await websocket.accept()
        self.connections[user_id] = websocket
        
        # Save user language
        await redis_client.set(f"lang:{user_id}", lang)
        
        # Check if reconnecting
        existing_state = await redis_client.get(f"user_state:{user_id}")
        if existing_state:
            await redis_client.set(f"username:{user_id}", username)
            
            if existing_state == "OFFLINE":
                # Resurrect connection
                await redis_client.set(f"user_state:{user_id}", UserState.CHATTING)
                peer_id = await redis_client.get(f"session:{user_id}")
                if peer_id:
                    user_name = await redis_client.get(f"username:{user_id}") or "Someone"
                    await redis_client.publish(
                        "khantalk:events", 
                        json.dumps({"type": "peer_status", "target": peer_id, "status": "online", "peer_username": user_name})
                    )
            
            # Send offline messages
            offline_key = f"offline_msgs:{user_id}"
            offline_msgs = await redis_client.lrange(offline_key, 0, -1)
            if offline_msgs:
                for msg_data in offline_msgs:
                    try:
                        parsed = json.loads(msg_data)
                        msg_type = parsed.get("type", "message")
                        content = parsed.get("content", "")
                        await websocket.send_json({"type": msg_type, "content": content})
                    except Exception:
                        pass
                await redis_client.delete(offline_key)
            return

        # New connection
        await redis_client.set(f"username:{user_id}", username)
        await redis_client.set(f"user_state:{user_id}", UserState.IDLE)
        
        # Look for offline messages
        offline_key = f"offline_msgs:{user_id}"
        offline_msgs = await redis_client.lrange(offline_key, 0, -1)
        if offline_msgs:
            for msg_data in offline_msgs:
                try:
                    # Attempt to parse as JSON (new format)
                    parsed = json.loads(msg_data)
                    msg_type = parsed.get("type", "message")
                    content = parsed.get("content", "")
                    await websocket.send_json({"type": msg_type, "content": content})
                except json.JSONDecodeError:
                    # Fallback to plain text (old format)
                    try:
                        await websocket.send_json({"type": "message", "content": msg_data})
                    except Exception:
                        pass
                except Exception:
                    pass
            await redis_client.delete(offline_key)
            
        await self.join_queue(user_id)

    async def disconnect(self, user_id: str):
        if user_id in self.connections:
            del self.connections[user_id]
            
        current_state = await redis_client.get(f"user_state:{user_id}")
        if current_state == UserState.CHATTING:
            await redis_client.set(f"user_state:{user_id}", "OFFLINE")
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                user_name = await redis_client.get(f"username:{user_id}") or "Someone"
                await redis_client.publish(
                    "khantalk:events", 
                    json.dumps({"type": "peer_status", "target": peer_id, "status": "offline", "peer_username": user_name})
                )
            
            # Start grace period clock
            asyncio.create_task(self.check_disconnect_timeout(user_id))
        else:
            # Clean up immediately if they were just waiting or idle
            await self.cleanup_user(user_id)
            
    async def cleanup_user(self, user_id: str):
        await redis_client.delete(f"user_state:{user_id}")
        await redis_client.delete(f"username:{user_id}")
        await redis_client.lrem("khantalk:queue", 0, user_id)
        
        peer_id = await redis_client.get(f"session:{user_id}")
        if peer_id:
            await redis_client.delete(f"session:{user_id}")
            await redis_client.delete(f"session:{peer_id}")
            
            user_name = await redis_client.get(f"username:{user_id}") or "Someone"
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "peer_status", "target": peer_id, "status": "disconnected", "peer_username": user_name})
            )
            
    async def check_disconnect_timeout(self, user_id: str):
        await asyncio.sleep(10)
        current_state = await redis_client.get(f"user_state:{user_id}")
        if current_state == "OFFLINE":
            await self.cleanup_user(user_id)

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
            
            # Notify both
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({
                    "type": "matched", 
                    "target": user_id, 
                    "peer_username": peer_name
                })
            )
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({
                    "type": "matched", 
                    "target": matched_peer, 
                    "peer_username": user_name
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
        msg_type = message.get("msg_type", "message")
        
        if content == "/next":
            await self.join_queue(user_id)
            return

        state = await redis_client.get(f"user_state:{user_id}")
        if state == UserState.CHATTING:
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                # --- Safety Sentinel API Check ---
                if msg_type != "image/gif":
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
                
                # Publish the message to the peer via redis pub/sub or GCP Pub/Sub
                try:
                    # Translate if needed
                    final_content = content
                    if msg_type == "message" and GoogleTranslator:
                        target_lang = await redis_client.get(f"lang:{peer_id}") or "en"
                        source_lang = await redis_client.get(f"lang:{user_id}") or "en"
                        
                        if target_lang != source_lang:
                            try:
                                final_content = await asyncio.to_thread(
                                    lambda text, dest: GoogleTranslator(source='auto', target=dest).translate(text),
                                    content, target_lang
                                )
                            except Exception as e:
                                print(f"Translation error: {e}")
                                final_content = content

                    if publisher and topic_path:
                        payload = json.dumps({"target": peer_id, "content": final_content, "msg_type": msg_type}).encode("utf-8")
                        publisher.publish(topic_path, payload)
                    else:
                        await redis_client.publish(
                            "khantalk:messages", 
                            json.dumps({"target": peer_id, "content": final_content, "msg_type": msg_type})
                        )
                except Exception as e:
                    print(f"Publish error: {e}")
        else:
            ws = self.connections.get(user_id)
            if ws:
                try:
                    await ws.send_json({"type": "system", "content": "You are not connected to someone yet."})
                except Exception:
                    pass

manager = Matchmaker()

@app.post("/pubsub/push")
async def pubsub_push(request: Request):
    try:
        envelope = await request.json()
        if not envelope or "message" not in envelope:
            return Response(status_code=400, content="Bad Request: Missing message format")

        pubsub_message = envelope["message"]
        if "data" in pubsub_message:
            message_data = base64.b64decode(pubsub_message["data"]).decode("utf-8")
            data = json.loads(message_data)
            
            target_id = data.get("target")
            content = data.get("content")
            msg_type = data.get("msg_type", "message")
            
            if target_id:
                if target_id in manager.connections:
                    ws = manager.connections[target_id]
                    try:
                        await ws.send_json({"type": msg_type, "content": content})
                    except Exception:
                        await redis_client.rpush(f"offline_msgs:{target_id}", json.dumps({"type": msg_type, "content": content}))
                else:
                    await redis_client.rpush(f"offline_msgs:{target_id}", json.dumps({"type": msg_type, "content": content}))

        return Response(status_code=204)
    except Exception as e:
        print(f"PubSub Push Error: {e}")
        return Response(status_code=500, content="Internal Server Error")


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, username: str = "Anonymous", client_id: Optional[str] = None, lang: str = "en"):
    user_id = client_id if client_id else str(uuid.uuid4())
    await manager.connect(user_id, websocket, username, lang)
    try:
        while True:
            data = await websocket.receive_json()
            await manager.handle_message(user_id, data)
    except WebSocketDisconnect:
        await manager.disconnect(user_id)


if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 8080))
    uvicorn.run("server:app", host="0.0.0.0", port=port)
