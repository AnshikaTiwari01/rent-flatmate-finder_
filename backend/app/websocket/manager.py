from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, list[WebSocket]] = {}

    async def connect(self, interest_id: int, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.setdefault(interest_id, []).append(websocket)

    def disconnect(self, interest_id: int, websocket: WebSocket):
        connections = self.active_connections.get(interest_id, [])
        if websocket in connections:
            connections.remove(websocket)
        if not connections:
            self.active_connections.pop(interest_id, None)

    async def broadcast(self, interest_id: int, message: dict):
        for connection in self.active_connections.get(interest_id, []):
            await connection.send_json(message)


manager = ConnectionManager()
