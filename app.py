import asyncio
import random
from textual import work
from textual.app import App, ComposeResult
from textual.containers import ScrollableContainer, Horizontal, Container
from textual.widgets import Input, Label, Static, LoadingIndicator, Button
from textual.reactive import reactive

class ChatMessage(Static):
    """A chat message widget with dynamic styling."""
    def __init__(self, text: str, sender: str, **kwargs):
        super().__init__(text, **kwargs)
        self.sender = sender
        if sender == "You":
            self.add_class("message-you")
        elif sender == "Stranger":
            self.add_class("message-stranger")
        else:
            self.add_class("message-system")

class ChatHeader(Horizontal):
    """The generic header for the chat app displaying online count."""
    online_count = reactive(1337)

    def compose(self) -> ComposeResult:
        yield Label("🟢 KhanTalk-Alpha", id="app-title")
        yield Label(f"Users Online: {self.online_count}", id="users-online")

    def watch_online_count(self, online_count: int) -> None:
        try:
            self.query_one("#users-online", Label).update(f"Users Online: {online_count}")
        except Exception:
            pass

class KhanTalkApp(App):
    """Main KhanTalk-Alpha Application written in Textual."""
    
    CSS_PATH = "khan_talk.tcss"
    
    # Reactive state variables
    is_searching = reactive(False)
    has_stranger = reactive(False)

    def compose(self) -> ComposeResult:
        # 1. Header with App Name and Users Online
        yield ChatHeader(id="chat-header")

        # 2. Main Area (Chat Scroll or Match Queue)
        with Container(id="chat-main"):
            # The Chat Scroll (alternating colors for messaging)
            with ScrollableContainer(id="chat-scroll", classes="hidden"):
                pass
            
            # The Queue container with Loading Animation
            with Container(id="queue-container"):
                yield Label("Searching for a stranger...", id="searching-label")
                yield LoadingIndicator(id="loading-indicator")
        
        # 3. Footer with input bar
        with Horizontal(id="chat-footer"):
            yield Input(placeholder="Type your message...", id="message-input", disabled=True)
            yield Button("Cancel Search", id="queue-btn", variant="error")

    def on_mount(self) -> None:
        # Randomize users online every few seconds to simulate activity
        self.update_online_count()
        # Automatically enter queue mode on startup
        self.queue_search()

    @work(exclusive=True)
    async def update_online_count(self) -> None:
        while True:
            await asyncio.sleep(5)
            header = self.query_one(ChatHeader)
            header.online_count += random.randint(-15, 25)

    def add_message(self, text: str, sender: str) -> None:
        """Helper to add messages to the Chat Scroll pane."""
        chat = self.query_one("#chat-scroll")
        chat.mount(ChatMessage(text, sender))
        chat.scroll_end(animate=False)

    def watch_is_searching(self, is_searching: bool) -> None:
        """Reactivity hook that triggers whenever is_searching is changed."""
        try:
            chat_scroll = self.query_one("#chat-scroll")
            queue_container = self.query_one("#queue-container")
            queue_btn = self.query_one("#queue-btn", Button)
            message_input = self.query_one("#message-input", Input)

            if is_searching:
                self.has_stranger = False
                chat_scroll.add_class("hidden")
                queue_container.remove_class("hidden")
                
                queue_btn.label = "Cancel Search"
                queue_btn.variant = "error"
                message_input.disabled = True
            else:
                chat_scroll.remove_class("hidden")
                queue_container.add_class("hidden")
                
                queue_btn.label = "Find Stranger"
                queue_btn.variant = "primary"
                
                if not self.has_stranger:
                    # Cancelled the search without finding anyone
                    for child in chat_scroll.query(ChatMessage):
                        child.remove()
                    self.add_message("Search cancelled. Click 'Find Stranger' to join queue.", "System")
        except Exception:
            pass

    def queue_search(self) -> None:
        """Puts the user into the match queue and starts searching."""
        self.is_searching = True
        self.mock_matchmaker()

    @work(exclusive=True)
    async def mock_matchmaker(self) -> None:
        """Simulates finding a match after a realistic delay."""
        await asyncio.sleep(random.uniform(2.0, 5.0))
        
        # Determine if the user hasn't cancelled the queue
        if self.is_searching:
            self.is_searching = False
            self.has_stranger = True
            
            # Prepare chat UI
            chat_scroll = self.query_one("#chat-scroll")
            for child in chat_scroll.query(ChatMessage):
                child.remove()
            
            self.query_one("#message-input", Input).disabled = False
            self.query_one("#message-input", Input).focus()
            
            self.add_message("You're now chatting with a random stranger. Say hi!", "System")

    def on_button_pressed(self, event: Button.Pressed) -> None:
        """Handles Footer buttons."""
        if event.button.id == "queue-btn":
            if self.is_searching:
                self.is_searching = False
                self.query_one("#message-input", Input).disabled = True
            else:
                self.queue_search()

    def on_input_submitted(self, event: Input.Submitted) -> None:
        """Handles user submitting a message in the Footer Input."""
        text = event.value.strip()
        if not self.is_searching and self.has_stranger and text:
            # Add my message visually
            self.add_message(text, "You")
            event.input.value = ""
            
            # Mock the stranger's reply
            self.mock_reply()

    @work
    async def mock_reply(self) -> None:
        """Simulates a stranger typing a reply."""
        await asyncio.sleep(random.uniform(1.0, 3.0))
        
        # Verify they're still in chat
        if self.has_stranger and not self.is_searching:
            messages = [
                "Hello!", "Who is this?", "Cool app!", 
                "Terminal UI? That is retro af.", 
                "Where are you from?", "ASL?", 
                "I love this layout."
            ]
            self.add_message(random.choice(messages), "Stranger")

if __name__ == "__main__":
    app = KhanTalkApp()
    app.run()
