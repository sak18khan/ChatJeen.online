import asyncio
import websockets
import json

async def user_session_fixed(name, drop=False):
    uri = f"ws://localhost:8080/ws?username={name}"
    async with websockets.connect(uri) as websocket:
        print(f"[{name}] Connected")
        try:
            while True:
                message = await websocket.recv()
                data = json.loads(message)
                
                if data.get("type") == "system" and data.get("content") and "Connected to" in data.get("content"):
                    print(f"[{name}] Matched!")
                    if drop:
                        await asyncio.sleep(1)
                        print(f"[{name}] HARD DROPPING connection...")
                        return # This will close the connection abruptly
                
                if data.get("type") == "stranger-disconnected":
                    print(f"[{name}] SUCCESS: {name} received 'stranger-disconnected' via hard drop!")
                    return True

        except Exception as e:
            if not isinstance(e, websockets.exceptions.ConnectionClosedOK):
               print(f"[{name}] Error: {e}")

async def run_test():
    task_b = asyncio.create_task(user_session_fixed("UserB", drop=False))
    await asyncio.sleep(1)
    task_a = asyncio.create_task(user_session_fixed("UserA", drop=True))
    try:
        await asyncio.wait_for(asyncio.gather(task_b, task_a), timeout=10)
    except asyncio.TimeoutError:
        print("Test timed out")

if __name__ == "__main__":
    import json
    asyncio.run(run_test())
