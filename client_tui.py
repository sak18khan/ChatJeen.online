import asyncio
import json
import websockets
from textual.app import App, ComposeResult
from textual.containers import VerticalScroll, Horizontal
from textual.widgets import Input, Static, Label, Button, Footer
from textual.reactive import reactive

class ChatMessage(Static):
    """A single chat message widget."""
    def __init__(self, text: str, sender: str, **kwargs):
        super().__init__(text, **kwargs)
        self.sender = sender
        if sender == "You":
            self.add_class("message-you")
        elif sender == "Stranger":
            self.add_class("message-stranger")
        else:
            self.add_class("message-system")

class AirTalkClone(App):
    TITLE = "KhanTalk Alpha"
    CSS = """
    #chat-scroll {
        height: 1fr;
        border: solid #0ea5e9;
        padding: 0 1;
        overflow-y: auto;
        background: #0f172a;
    }
    
    #status-bar {
        dock: top;
        width: 100%;
        text-align: center;
        text-style: bold;
        padding: 1;
        background: #1e293b;
        color: white;
    }

    #input-container {
        dock: bottom;
        height: 3;
        background: #1e293b;
    }

    #message-input {
        width: 1fr;
        border: none;
    }

    #skip-btn {
        dock: right;
        margin-left: 1;
    }

    ChatMessage {
        width: auto;
        margin-bottom: 1;
        padding: 1 2;
    }

    .message-you {
        background: #0284c7;
        color: #ffffff;
        content-align: right middle;
        margin-left: 20;
    }

    .message-stranger {
        background: #475569;
        color: #f8fafc;
        content-align: left middle;
        margin-right: 20;
    }

    .message-system {
        color: #94a3b8;
        background: transparent;
        text-align: center;
    }
    """
    
    BINDINGS = [
        ("s", "skip_stranger", "Skip Stranger")
    ]
    
    # Status can be "Disconnected", "Searching", or "Connected"
    connection_status = reactive("Disconnected")

    def compose(self) -> ComposeResult:
        yield Label("Status: Disconnected", id="status-bar")
        yield VerticalScroll(id="chat-scroll")
        with Horizontal(id="input-container"):
            yield Input(placeholder="Type a message or /next to skip...", id="message-input")
            yield Button("Skip (S)", id="skip-btn", variant="warning")
        yield Footer()

    async def on_mount(self) -> None:
        self.chat_scroll = self.query_one("#chat-scroll", VerticalScroll)
        self.message_input = self.query_one("#message-input", Input)
        self.add_message("Welcome to KhanTalk Alpha Text UI!", "System")
        
        self.websocket = None
        # Connect to the server asynchronously
        asyncio.create_task(self.connect_to_server())

    def add_message(self, text: str, sender: str) -> None:
        """Helper to append messages and auto-scroll to the bottom."""
        self.chat_scroll.mount(ChatMessage(text, sender))
        self.chat_scroll.scroll_end(animate=False)

    def watch_connection_status(self, status: str) -> None:
        """Reactive hook that visually updates the Status Bar based on the state."""
        status_bar = self.query_one("#status-bar", Label)
        status_bar.update(f"Status: {status}")
        
        if status == "Searching":
            status_bar.styles.background = "#ca8a04" # Yellow (warning)
            status_bar.styles.color = "black"
        elif status == "Connected":
            status_bar.styles.background = "#16a34a" # Green (success)
            status_bar.styles.color = "white"
        else:
            status_bar.styles.background = "#dc2626" # Red (error)
            status_bar.styles.color = "white"

    async def connect_to_server(self):
        uri = "wss://chatjeen.online/ws"
        try:
            async with websockets.connect(uri) as websocket:
                self.websocket = websocket
                self.connection_status = "Searching"
                while True:
                    try:
                        data = await websocket.recv()
                        message = json.loads(data)
                        msg_type = message.get("type")
                        content = message.get("content")
                        
                        if msg_type == "system":
                            self.add_message(content, "System")
                            # Infer status from the system messages
                            if "Searching" in content:
                                self.connection_status = "Searching"
                            elif "matched" in content.lower():
                                self.connection_status = "Connected"
                                self.chat_scroll.mount(ChatMessage("--- Chat Started ---", "System"))
                            elif "disconnected" in content.lower():
                                self.connection_status = "Searching"
                        elif msg_type == "message":
                            self.add_message(content, "Stranger")
                    except websockets.exceptions.ConnectionClosed:
                        self.add_message("Connection to server closed.", "System")
                        self.connection_status = "Disconnected"
                        break
                    except Exception as e:
                        self.add_message(f"Error parsing message: {e}", "System")
        except Exception as e:
            self.add_message(f"Connection failed: {e}. Is the server running?", "System")
            self.connection_status = "Disconnected"

    async def on_button_pressed(self, event: Button.Pressed) -> None:
        """Handles skipping a stranger via the Button."""
        if event.button.id == "skip-btn":
            await self.action_skip_stranger()

    async def action_skip_stranger(self) -> None:
        """Action hook for 'S' keybinding or Skip button click."""
        if not self.websocket:
            self.add_message("Not connected to server!", "System")
            return
            
        message = {"type": "message", "content": "/next"}
        try:
            await self.websocket.send(json.dumps(message))
            self.add_message("--- You skipped the stranger ---", "System")
        except Exception as e:
            self.add_message(f"Failed to send skip command: {e}", "System")

    async def on_input_submitted(self, event: Input.Submitted) -> None:
        """Handles sending messages."""
        if not self.websocket:
            self.add_message("Not connected to server!", "System")
            return
            
        text = event.value.strip()
        if text:
            if text == "/next":
                await self.action_skip_stranger()
            else:
                self.add_message(text, "You")
                message = {"type": "message", "content": text}
                try:
                    await self.websocket.send(json.dumps(message))
                except Exception as e:
                    self.add_message(f"Failed to send message: {e}", "System")
                
        self.message_input.value = ""

if __name__ == "__main__":
    app = AirTalkClone()
    app.run()
