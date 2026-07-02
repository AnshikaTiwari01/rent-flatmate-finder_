from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import admin, auth, chat, compatibility, interests, listings, profile


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    db = SessionLocal()
    try:
        admin.seed_admin(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Rent & Flatmate Finder API",
    version="1.0.0",
    description="Backend API for AI-powered rent and flatmate matching",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

uploads_path = Path(settings.upload_dir)
uploads_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_path)), name="uploads")

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(listings.router)
app.include_router(compatibility.router)
app.include_router(interests.router)
app.include_router(chat.router)
app.include_router(admin.router)


@app.get("/")
def root():
    return {"message": "Rent & Flatmate Finder API", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "healthy"}
