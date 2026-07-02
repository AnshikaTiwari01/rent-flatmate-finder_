from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_roles
from app.config import settings
from app.database import SessionLocal, get_db
from app.models import InterestRequest, InterestStatus, Listing, Message, User, UserRole
from app.schemas import MessageCreate, MessageOut
from app.websocket.manager import manager

router = APIRouter(prefix="/api/chat", tags=["chat"])


def _can_access_chat(db: Session, interest: InterestRequest, user: User) -> bool:
    listing = db.get(Listing, interest.listing_id)
    if not listing:
        return False
    if user.role == UserRole.admin:
        return True
    if user.role == UserRole.tenant and interest.tenant_id == user.id:
        return True
    if user.role == UserRole.owner and listing.owner_id == user.id:
        return True
    return False


def _message_to_out(message: Message, sender_name: str | None = None) -> MessageOut:
    return MessageOut(
        id=message.id,
        interest_request_id=message.interest_request_id,
        sender_id=message.sender_id,
        sender_name=sender_name,
        content=message.content,
        created_at=message.created_at,
    )


@router.get("/threads", response_model=list[dict])
def list_chat_threads(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant, UserRole.owner)),
):
    if current_user.role == UserRole.tenant:
        interests = (
            db.query(InterestRequest)
            .filter(
                InterestRequest.tenant_id == current_user.id,
                InterestRequest.status == InterestStatus.accepted,
            )
            .all()
        )
    else:
        interests = (
            db.query(InterestRequest)
            .join(Listing, InterestRequest.listing_id == Listing.id)
            .filter(
                Listing.owner_id == current_user.id,
                InterestRequest.status == InterestStatus.accepted,
            )
            .all()
        )

    threads = []
    for interest in interests:
        listing = db.get(Listing, interest.listing_id)
        tenant = db.get(User, interest.tenant_id)
        owner = db.get(User, listing.owner_id) if listing else None
        threads.append(
            {
                "interest_id": interest.id,
                "listing_title": listing.title if listing else "",
                "tenant_name": tenant.full_name if tenant else "",
                "owner_name": owner.full_name if owner else "",
            }
        )
    return threads


@router.get("/{interest_id}/messages", response_model=list[MessageOut])
def get_messages(
    interest_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant, UserRole.owner, UserRole.admin)),
):
    interest = db.get(InterestRequest, interest_id)
    if not interest:
        raise HTTPException(status_code=404, detail="Chat thread not found")
    if interest.status != InterestStatus.accepted:
        raise HTTPException(status_code=403, detail="Chat available only after acceptance")
    if not _can_access_chat(db, interest, current_user):
        raise HTTPException(status_code=403, detail="Not allowed")

    messages = (
        db.query(Message)
        .filter(Message.interest_request_id == interest_id)
        .order_by(Message.created_at.asc())
        .all()
    )
    return [
        _message_to_out(msg, sender_name=db.get(User, msg.sender_id).full_name if db.get(User, msg.sender_id) else None)
        for msg in messages
    ]


@router.post("/{interest_id}/messages", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
async def post_message(
    interest_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.tenant, UserRole.owner)),
):
    interest = db.get(InterestRequest, interest_id)
    if not interest:
        raise HTTPException(status_code=404, detail="Chat thread not found")
    if interest.status != InterestStatus.accepted:
        raise HTTPException(status_code=403, detail="Chat available only after acceptance")
    if not _can_access_chat(db, interest, current_user):
        raise HTTPException(status_code=403, detail="Not allowed")

    message = Message(
        interest_request_id=interest_id,
        sender_id=current_user.id,
        content=payload.content.strip(),
    )
    db.add(message)
    db.commit()
    db.refresh(message)

    payload_out = _message_to_out(message, sender_name=current_user.full_name)
    await manager.broadcast(
        interest_id,
        {
            "type": "message",
            "data": payload_out.model_dump(mode="json"),
        },
    )
    return payload_out


@router.websocket("/ws/{interest_id}")
async def websocket_chat(websocket: WebSocket, interest_id: int, token: str):
    db = SessionLocal()
    try:
        try:
            payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
            user = db.get(User, int(payload.get("sub")))
        except (JWTError, TypeError, ValueError):
            await websocket.close(code=1008)
            return

        if not user:
            await websocket.close(code=1008)
            return

        interest = db.get(InterestRequest, interest_id)
        if not interest or interest.status != InterestStatus.accepted:
            await websocket.close(code=1008)
            return
        if not _can_access_chat(db, interest, user):
            await websocket.close(code=1008)
            return

        await manager.connect(interest_id, websocket)
        try:
            await websocket.send_json({"type": "connected", "interest_id": interest_id})

            while True:
                data = await websocket.receive_json()
                content = str(data.get("content", "")).strip()
                if not content:
                    continue

                message = Message(
                    interest_request_id=interest_id,
                    sender_id=user.id,
                    content=content[:2000],
                )
                db.add(message)
                db.commit()
                db.refresh(message)

                outgoing = _message_to_out(message, sender_name=user.full_name)
                await manager.broadcast(
                    interest_id,
                    {"type": "message", "data": outgoing.model_dump(mode="json")},
                )
        finally:
            manager.disconnect(interest_id, websocket)
    except WebSocketDisconnect:
        pass
    finally:
        db.close()
