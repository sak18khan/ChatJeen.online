import os
import asyncio
from typing import Optional

try:
    from google import genai
except ImportError:
    genai = None

class SafetySentinel:
    def __init__(self):
        self.api_key = os.environ.get("GEMINI_API_KEY")
        self.client = genai.Client(api_key=self.api_key) if (self.api_key and genai) else None
        self.toxicity_threshold = 0.7

    async def check_message(self, message: str) -> float:
        """
        Sends the message to Gemini Flash and returns a toxicity score between 0.0 and 1.0.
        """
        if not self.client:
            # Fallback mock behavior if no API key is provided
            lower_msg = message.lower()
            if any(bad_word in lower_msg for bad_word in ["fuck", "shit", "bitch", "kill", "hate"]):
                return 0.9
            return 0.0

        prompt = (
            "Act as an AI Safety Engineer. "
            "Rate the following message for toxicity, hate speech, harassment, or severe profanity. "
            "Return ONLY a single floating point number between 0.0 (completely safe) and 1.0 (highly toxic) representing the toxicity score. "
            "Do not include any other text.\n\n"
            f"Message: \"{message}\""
        )
        try:
            # Using asyncio.to_thread to make synchronous call non-blocking for FastAPI
            # We use gemini-2.5-flash as the currently available flash model (representing Gemini 3 Flash as requested if 3.0 isn't live on this SDK yet)
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model="gemini-2.5-flash",
                contents=prompt
            )
            score_text = response.text.strip()
            return float(score_text)
        except Exception as e:
            print(f"SafetySentinel error: {e}")
            return 0.0

    async def log_flagged_session(self, user_id: str, message: str, score: float):
        """
        Logs the flagged message to the moderately log artifact.
        """
        log_entry = f"- **Failed User:** `{user_id}` | **Score:** `{score}` | **Message:** \"{message}\"\n"
        log_path = r"C:\Users\cak18\.gemini\antigravity\brain\3db48791-b2c8-4a1f-bb02-913121e047ea\moderation_log.md"
        
        try:
            # Append entry to the log file using asyncio to prevent blocking
            def write_log():
                with open(log_path, "a", encoding="utf-8") as f:
                    f.write(log_entry)
            await asyncio.to_thread(write_log)
        except Exception as e:
            print(f"Failed to write to moderation log: {e}")

sentinel = SafetySentinel()
