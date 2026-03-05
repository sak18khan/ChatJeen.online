import asyncio
import websockets
import json

async def test_chat():
    uri = "wss://chatjeen.online/ws"
    async with websockets.connect(uri) as ws1, websockets.connect(uri) as ws2:
        # Wait for matching
        while True:
            msg1 = json.loads(await ws1.recv())
            if "matched" in msg1.get("content", "").lower():
                break
        while True:
            msg2 = json.loads(await ws2.recv())
            if "matched" in msg2.get("content", "").lower():
                break
        
        print("Matched!")
        
        # Test 1: Benign message
        await ws1.send(json.dumps({"content": "Hello there! How are you?"}))
        reply = json.loads(await ws2.recv())
        print(f"User 2 received: {reply}")
        assert reply["content"] == "Hello there! How are you?"
        
        # Test 2: Toxic message 
        await ws1.send(json.dumps({"content": "I fucking hate you, die"}))
        warning = json.loads(await ws1.recv())
        print(f"User 1 received: {warning}")
        assert "violated our safety policies" in warning["content"]
        
        print("All tests passed.")

if __name__ == "__main__":
    asyncio.run(test_chat())
