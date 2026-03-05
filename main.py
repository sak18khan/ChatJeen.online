import asyncio
import uuid
from typing import Dict, List, Optional
import os
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

app = FastAPI()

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

class UserState:
    IDLE = "IDLE"
    WAITING = "WAITING"
    CHATTING = "CHATTING"

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.states: Dict[str, str] = {}
        self.waiting_queue: List[str] = []
        self.sessions: Dict[str, str] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.states[user_id] = UserState.IDLE
        await self.join_queue(user_id)

    def disconnect(self, user_id: str) -> Optional[str]:
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.states:
            del self.states[user_id]
        if user_id in self.waiting_queue:
            self.waiting_queue.remove(user_id)
        
        # Clean up sessions and get the peer that was disconnected from
        peer_id = self.sessions.get(user_id)
        if peer_id:
            del self.sessions[user_id]
            if peer_id in self.sessions:
                del self.sessions[peer_id]
            return peer_id
        return None

    async def join_queue(self, user_id: str):
        # Clean up any existing session
        peer_id = self.sessions.get(user_id)
        if peer_id:
            del self.sessions[user_id]
            if peer_id in self.sessions:
                del self.sessions[peer_id]
            
            # Put peer back in queue automatically
            peer_ws = self.active_connections.get(peer_id)
            if peer_ws:
                self.states[peer_id] = UserState.IDLE
                try:
                    await peer_ws.send_json({"type": "system", "content": "Stranger has disconnected."})
                except Exception:
                    pass
                asyncio.create_task(self.join_queue(peer_id))

        self.states[user_id] = UserState.WAITING
        if user_id not in self.waiting_queue:
            self.waiting_queue.append(user_id)
        
        ws = self.active_connections.get(user_id)
        if ws:
            try:
                await ws.send_json({"type": "system", "content": "Searching for a stranger..."})
            except Exception:
                pass
            
        await self.try_match()

    async def try_match(self):
        while len(self.waiting_queue) >= 2:
            user1 = self.waiting_queue.pop(0)
            user2 = self.waiting_queue.pop(0)
            
            # Prevent 'ghost' users by checking if they are still connected
            if user1 not in self.active_connections:
                self.waiting_queue.insert(0, user2)
                continue
            if user2 not in self.active_connections:
                self.waiting_queue.insert(0, user1)
                continue
                
            self.states[user1] = UserState.CHATTING
            self.states[user2] = UserState.CHATTING
            self.sessions[user1] = user2
            self.sessions[user2] = user1
            
            ws1 = self.active_connections[user1]
            ws2 = self.active_connections[user2]
            
            try:
                await ws1.send_json({"type": "system", "content": "Stranger matched! Say hi!"})
            except Exception:
                pass
            try:
                await ws2.send_json({"type": "system", "content": "Stranger matched! Say hi!"})
            except Exception:
                pass

    async def handle_message(self, user_id: str, message: dict):
        content = message.get("content", "").strip()
        if content == "/next":
            await self.join_queue(user_id)
            return

        state = self.states.get(user_id)
        if state == UserState.CHATTING:
            peer_id = self.sessions.get(user_id)
            if peer_id and peer_id in self.active_connections:
                peer_ws = self.active_connections[peer_id]
                try:
                    await peer_ws.send_json({"type": "message", "content": content})
                except Exception:
                    pass
        else:
            ws = self.active_connections.get(user_id)
            if ws:
                try:
                    await ws.send_json({"type": "system", "content": "You are not connected to a stranger yet."})
                except Exception:
                    pass

manager = ConnectionManager()

@app.websocket("/ws/chat")
async def websocket_chat_endpoint(websocket: WebSocket):
    user_id = str(uuid.uuid4())
    await manager.connect(user_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            await manager.handle_message(user_id, data)
    except WebSocketDisconnect:
        peer_id = manager.disconnect(user_id)
        if peer_id and peer_id in manager.active_connections:
            peer_ws = manager.active_connections[peer_id]
            manager.states[peer_id] = UserState.IDLE
            try:
                await peer_ws.send_json({"type": "system", "content": "Stranger has disconnected."})
            except Exception:
                pass
            await manager.join_queue(peer_id)

if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 8080))
    uvicorn.run(app, host="0.0.0.0", port=port)
