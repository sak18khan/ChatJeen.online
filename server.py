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
                        elif event_type == "stranger-disconnected":
                            try:
                                await ws.send_json({"type": "stranger-disconnected"})
                            except Exception:
                                pass
                        elif event_type == "game-start":
                            try:
                                await ws.send_json({
                                    "type": "game-start",
                                    "opponent": data.get("opponent"),
                                    "opponent_streak": data.get("opponent_streak", 0)
                                })
                            except Exception:
                                pass
                        elif event_type == "game-reaction":
                            try:
                                await ws.send_json({
                                    "type": "game-reaction",
                                    "reaction": data.get("reaction")
                                })
                            except Exception:
                                pass
            except Exception:
                pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    global redis_client, pubsub, publisher, topic_path
    redis_url = os.environ.get("REDIS_URL", "redis://localhost:6379")
    
    try:
        redis_client = redis.Redis.from_url(redis_url, decode_responses=True)
        # Attempt to ping to verify connection
        await asyncio.wait_for(redis_client.ping(), timeout=2.0)
    except Exception as e:
        print(f"DEBUG: Redis connection failed ({e}). Falling back to FakeRedis for local development.")
        try:
            from fakeredis.aioredis import FakeRedis
            redis_client = FakeRedis(decode_responses=True)
        except ImportError:
            # Fallback for very old fakeredis or other issues
            import fakeredis
            redis_client = fakeredis.FakeRedis(decode_responses=True)

    pubsub = redis_client.pubsub()
    
    project_id = os.environ.get("GOOGLE_CLOUD_PROJECT")
    if project_id:
        try:
            publisher = pubsub_v1.PublisherClient()
            topic_path = publisher.topic_path(project_id, "chatjeen-messages")
        except Exception as e:
            print(f"DEBUG: PubSub initialization failed ({e}).")
    
    # Start background listener for pub/sub
    asyncio.create_task(redis_listener())
    
    yield
    
    # Shutdown
    try:
        if pubsub:
            await pubsub.aclose()
        if redis_client:
            await redis_client.close()
    except Exception:
        pass

app = FastAPI(lifespan=lifespan)

# CORS Configuration
allowed_origins = [
    "https://chatjeen.online", 
    "https://www.chatjeen.online",
    "http://localhost:5173",
    "http://localhost:4173"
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

    async def get_karma(self, user_id: str) -> int:
        karma = await redis_client.get(f"karma:{user_id}")
        return int(karma) if karma else 100

    async def update_karma(self, user_id: str, delta: int):
        current = await self.get_karma(user_id)
        new_karma = max(0, min(1000, current + delta))
        await redis_client.set(f"karma:{user_id}", new_karma)
        return new_karma

    async def connect(self, user_id: str, websocket: WebSocket, username: str, lang: str = "en", interests: List[str] = None):
        await websocket.accept()
        self.connections[user_id] = websocket
        
        # Save user language
        await redis_client.set(f"lang:{user_id}", lang)
        if interests:
            await redis_client.set(f"interests:{user_id}", json.dumps(interests))
        
        # Check for bans (moderation)
        strikes = await redis_client.get(f"strikes:{user_id}")
        if strikes and int(strikes) >= 3:
            try:
                await websocket.send_json({"type": "system", "content": "You are temporarily suspended due to multiple reports."})
                await websocket.close()
            except Exception:
                pass
            return

        # Check if reconnecting
        existing_state = await redis_client.get(f"user_state:{user_id}")
        if existing_state:
            await redis_client.set(f"username:{user_id}", username)
            
            if existing_state == "OFFLINE":
                await redis_client.set(f"user_state:{user_id}", UserState.CHATTING)
                peer_id = await redis_client.get(f"session:{user_id}")
                if peer_id:
                    user_name = await redis_client.get(f"username:{user_id}") or "Someone"
                    await redis_client.publish(
                        "khantalk:events", 
                        json.dumps({"type": "peer_status", "target": peer_id, "status": "online", "peer_username": user_name})
                    )
            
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
            return True
        
        # New connection
        await redis_client.set(f"username:{user_id}", username)
        await redis_client.set(f"user_state:{user_id}", UserState.IDLE)
        return False # New connection

    async def join_draw_survive_queue(self, user_id: str):
        await redis_client.set(f"user_state:{user_id}", UserState.WAITING)
        await redis_client.set(f"mode:{user_id}", "draw-survive")
        
        queue_key = "khantalk:queue:draw-survive"
        
        # Matchmaking logic for Draw & Survive
        matched_peer = await redis_client.eval("""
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
        """, 1, queue_key, user_id)
        
        if matched_peer:
            await self.create_game_session(user_id, matched_peer)

    async def create_game_session(self, user_id: str, peer_id: str):
        await redis_client.set(f"session:{user_id}", peer_id)
        await redis_client.set(f"session:{peer_id}", user_id)
        await redis_client.set(f"user_state:{user_id}", UserState.CHATTING)
        await redis_client.set(f"user_state:{peer_id}", UserState.CHATTING)
        
        user_name = await redis_client.get(f"username:{user_id}") or "Player"
        peer_name = await redis_client.get(f"username:{peer_id}") or "Player"
        
        user_streak = int(await redis_client.get(f"streak:{user_id}") or 0)
        peer_streak = int(await redis_client.get(f"streak:{peer_id}") or 0)
        
        # Notify both
        await redis_client.publish("khantalk:events", json.dumps({
            "type": "game-start",
            "target": user_id,
            "opponent": peer_name,
            "opponent_streak": peer_streak
        }))
        await redis_client.publish("khantalk:events", json.dumps({
            "type": "game-start",
            "target": peer_id,
            "opponent": user_name,
            "opponent_streak": user_streak
        }))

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
                await redis_client.publish(
                    "khantalk:events",
                    json.dumps({"type": "stranger-disconnected", "target": peer_id})
                )
            
            # Start grace period clock
            asyncio.create_task(self.check_disconnect_timeout(user_id))
        elif current_state == UserState.WAITING:
            # User left while waiting - penalize slightly for "instant disconnects" if they do it repeatedly
            await self.update_karma(user_id, -2)
            await self.cleanup_user(user_id)
        else:
            # Clean up immediately if they were just idle
            await self.cleanup_user(user_id)
            
    async def cleanup_user(self, user_id: str):
        await redis_client.delete(f"user_state:{user_id}")
        await redis_client.delete(f"username:{user_id}")
        await redis_client.lrem("khantalk:queue:text", 0, user_id)
        await redis_client.lrem("khantalk:queue:voice", 0, user_id)
        await redis_client.lrem("khantalk:queue:draw-survive", 0, user_id)
        
        # Clean up interest queues
        interests_json = await redis_client.get(f"interests:{user_id}")
        if interests_json:
            interests = json.loads(interests_json)
            for it in interests:
                await redis_client.lrem(f"khantalk:queue:text:{it}", 0, user_id)
                await redis_client.lrem(f"khantalk:queue:voice:{it}", 0, user_id)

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
        await asyncio.sleep(180) # 3 minutes for Karma reward
        session_peer = await redis_client.get(f"session:{user_id}")
        if session_peer == peer_id:
            # Reward both with karma
            await self.update_karma(user_id, 5)
            await self.update_karma(peer_id, 5)
            
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "milestone", "target": user_id, "karma": await self.get_karma(user_id)})
            )
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "milestone", "target": peer_id, "karma": await self.get_karma(peer_id)})
            )

    async def join_queue(self, user_id: str, lang: str = "en", mode: str = "text", interests: List[str] = None):
        # Clean up any existing session
        peer_id = await redis_client.get(f"session:{user_id}")
        if peer_id:
            await redis_client.delete(f"session:{user_id}")
            await redis_client.delete(f"session:{peer_id}")
            
            # Notify peer to rejoin queue via pubsub
            user_name = await redis_client.get(f"username:{user_id}") or "Someone"
            await redis_client.publish(
                "khantalk:events", 
                json.dumps({"type": "peer_rejoin", "target": peer_id, "peer_username": user_name, "mode": mode})
            )

        await redis_client.set(f"user_state:{user_id}", UserState.WAITING)
        await redis_client.set(f"mode:{user_id}", mode)
        
        ws = self.connections.get(user_id)
        if ws:
            try:
                karma = await self.get_karma(user_id)
                await ws.send_json({"type": "system", "content": "Searching for someone...", "karma": karma})
            except Exception:
                pass
            
        # Smart Interest Matching Logic
        matched_peer = None
        queue_prefix = f"khantalk:queue:{mode}"
        
        if interests:
            for interest in interests:
                matched_peer = await redis_client.eval("""
                    local queue_key = KEYS[1]
                    local peer_id = redis.call('LPOP', queue_key)
                    if peer_id and peer_id ~= ARGV[1] then
                        return peer_id
                    end
                    if peer_id == ARGV[1] then
                        redis.call('RPUSH', queue_key, ARGV[1])
                    end
                    return nil
                """, 1, f"{queue_prefix}:{interest}", user_id)
                if matched_peer:
                    break
            
            if not matched_peer:
                # Add to interest-specific queues
                for interest in interests:
                    await redis_client.rpush(f"{queue_prefix}:{interest}", user_id)
                # Start fallback timer
                asyncio.create_task(self.interest_fallback(user_id, mode))
                return # Wait for interest match or fallback

        if not matched_peer:
            # Try matching atomically with a Lua script (global queue)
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
            matched_peer = await redis_client.eval(lua_script, 1, queue_prefix, user_id)
        
        if matched_peer:
            await self.create_chat_session(user_id, matched_peer)

    async def interest_fallback(self, user_id: str, mode: str = "text"):
        await asyncio.sleep(5)
        state = await redis_client.get(f"user_state:{user_id}")
        if state == UserState.WAITING:
            # Remove from interest queues
            interests_json = await redis_client.get(f"interests:{user_id}")
            queue_prefix = f"khantalk:queue:{mode}"
            if interests_json:
                interests = json.loads(interests_json)
                for it in interests:
                    await redis_client.lrem(f"{queue_prefix}:{it}", 0, user_id)
            
            # Join global queue
            matched_peer = await redis_client.eval("""
                local queue_key = KEYS[1]
                local peer_id = redis.call('LPOP', queue_key)
                if peer_id and peer_id ~= ARGV[1] then
                    return peer_id
                end
                if peer_id == ARGV[1] then
                    redis.call('RPUSH', queue_key, ARGV[1])
                    return nil
                end
                redis.call('RPUSH', queue_key, ARGV[1])
                return nil
            """, 1, queue_prefix, user_id)
            
            if matched_peer:
                await self.create_chat_session(user_id, matched_peer)

    async def create_chat_session(self, user_id: str, peer_id: str):
        await redis_client.set(f"session:{user_id}", peer_id)
        await redis_client.set(f"session:{peer_id}", user_id)
        await redis_client.set(f"user_state:{user_id}", UserState.CHATTING)
        await redis_client.set(f"user_state:{peer_id}", UserState.CHATTING)
        
        user_name = await redis_client.get(f"username:{user_id}") or "Someone"
        peer_name = await redis_client.get(f"username:{peer_id}") or "Someone"
        
        # Notify both
        await redis_client.publish(
            "khantalk:events", 
            json.dumps({
                "type": "matched", 
                "target": user_id, 
                "peer_username": peer_name,
                "peer_karma": await self.get_karma(peer_id)
            })
        )
        await redis_client.publish(
            "khantalk:events", 
            json.dumps({
                "type": "matched", 
                "target": peer_id, 
                "peer_username": user_name,
                "peer_karma": await self.get_karma(user_id)
            })
        )
        
        # Start milestone timer
        asyncio.create_task(self.run_milestone_timer(user_id, peer_id))

    async def handle_message(self, user_id: str, message: dict):
        msg_type = message.get("type") or message.get("msg_type")
        
        if msg_type == "ping":
            ws = self.connections.get(user_id)
            if ws:
                try:
                    await ws.send_json({"type": "pong"})
                except Exception:
                    pass
            return

        if msg_type == "REPORT_USER":
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                await self.update_karma(peer_id, -20)
                strikes = await redis_client.incr(f"strikes:{peer_id}")
                if strikes >= 3:
                    await redis_client.publish("khantalk:events", json.dumps({"type": "session_end", "target": peer_id}))
                
                ws = self.connections.get(user_id)
                if ws:
                    try:
                        await ws.send_json({"type": "system", "content": "Thank you. The user has been reported and blocked."})
                    except Exception:
                        pass
            return

            return

        if msg_type == "GAME_RESULT":
            winner_id = message.get("winner_id") # This would be client-side reporting but let's trust for now or add verification
            peer_id = await redis_client.get(f"session:{user_id}")
            if not peer_id: return
            
            # Update streaks
            if winner_id == user_id:
                new_streak = await redis_client.incr(f"streak:{user_id}")
                await redis_client.set(f"streak:{peer_id}", 0)
                # Update leaderboard
                await redis_client.zadd("khantalk:leaderboard", {user_id: new_streak})
            elif winner_id == peer_id:
                new_streak = await redis_client.incr(f"streak:{peer_id}")
                await redis_client.set(f"streak:{user_id}", 0)
                await redis_client.zadd("khantalk:leaderboard", {peer_id: new_streak})
            return

        if msg_type == "GAME_REACTION":
            reaction = message.get("reaction")
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                await redis_client.publish("khantalk:events", json.dumps({
                    "type": "game-reaction",
                    "target": peer_id,
                    "reaction": reaction
                }))
            return

        if msg_type == "GET_LEADERBOARD":
            # Get top 10 from sorted set
            top_users = await redis_client.zrevrange("khantalk:leaderboard", 0, 9, withscores=True)
            leaderboard = []
            for uid, score in top_users:
                uname = await redis_client.get(f"username:{uid}") or f"Player_{uid[:4]}"
                leaderboard.append({"username": uname, "streak": int(score)})
            
            ws = self.connections.get(user_id)
            if ws:
                await ws.send_json({"type": "leaderboard", "data": leaderboard})
            return

        if msg_type == "RECONNECT_REQUEST":
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                await redis_client.set(f"reconnect_req:{user_id}:{peer_id}", "true", ex=60)
                # Check if peer already requested
                peer_req = await redis_client.get(f"reconnect_req:{peer_id}:{user_id}")
                if peer_req:
                    token = str(uuid.uuid4())
                    await redis_client.set(f"reconnect_token:{token}", json.dumps([user_id, peer_id]), ex=3600)
                    await redis_client.publish("khantalk:messages", json.dumps({"target": user_id, "content": token, "msg_type": "reconnect_ready"}))
                    await redis_client.publish("khantalk:messages", json.dumps({"target": peer_id, "content": token, "msg_type": "reconnect_ready"}))
                else:
                    await redis_client.publish("khantalk:messages", json.dumps({"target": peer_id, "content": "wants to connect", "msg_type": "peer_connect_request"}))
            return

        if msg_type == "user-skipped":
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                await redis_client.publish(
                    "khantalk:events",
                    json.dumps({"type": "stranger-disconnected", "target": peer_id})
                )
            return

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
            interests_json = await redis_client.get(f"interests:{user_id}")
            interests = json.loads(interests_json) if interests_json else None
            lang = await redis_client.get(f"lang:{user_id}") or "en"
            mode = await redis_client.get(f"mode:{user_id}") or "text"
            await self.join_queue(user_id, lang, mode, interests)
            return

        state = await redis_client.get(f"user_state:{user_id}")
        if state == UserState.CHATTING:
            peer_id = await redis_client.get(f"session:{user_id}")
            if peer_id:
                # --- WebRTC Signaling ---
                if msg_type in ["webrtc-offer", "webrtc-answer", "ice-candidate"]:
                    await redis_client.publish(
                        "khantalk:messages", 
                        json.dumps({"target": peer_id, "content": content, "msg_type": msg_type})
                    )
                    return
                # -----------------------

                # --- Safety Sentinel API Check ---
                if msg_type not in ["image/gif", "typing", "typing_stopped"]:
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
async def websocket_endpoint(websocket: WebSocket, username: str = "Anonymous", client_id: Optional[str] = None, lang: str = "en", interests: str = "", mode: str = "text"):
    user_id = client_id if client_id else str(uuid.uuid4())
    interest_list = [i.strip() for i in interests.split(",") if i.strip()] if interests else None
    
    # Check for bans (moved here for consistency)
    strikes = await redis_client.get(f"strikes:{user_id}")
    if strikes and int(strikes) >= 3:
        await websocket.accept()
        await websocket.send_json({"type": "system", "content": "You are temporarily suspended due to multiple reports."})
        await websocket.close()
        return

    is_reconnected = await manager.connect(user_id, websocket, username, lang, interest_list)
    
    # Set mode after connection
    await redis_client.set(f"mode:{user_id}", mode)
    
    # Only join queue if NOT a reconnected session
    if not is_reconnected:
        await manager.join_queue(user_id, lang, mode, interest_list)

    try:
        while True:
            try:
                data = await websocket.receive_json()
                await manager.handle_message(user_id, data)
            except json.JSONDecodeError:
                continue # Ignore malformed json
            except Exception as e:
                print(f"WS Loop Error: {e}")
                break
    except WebSocketDisconnect:
        await manager.disconnect(user_id)
    except Exception as e:
        print(f"WS Critical Error for {user_id}: {e}")
    finally:
        await manager.disconnect(user_id)


if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 8080))
    uvicorn.run("server:app", host="0.0.0.0", port=port)
