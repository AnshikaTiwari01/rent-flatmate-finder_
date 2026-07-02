from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "sqlite:///./rent_flatmate.db"
    secret_key: str = "dev-secret-change-me"
    access_token_expire_minutes: int = 1440
    algorithm: str = "HS256"

    gemini_api_key: str = ""

    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "noreply@rentflatmate.local"

    frontend_url: str = "http://localhost:5173"
    backend_url: str = "http://localhost:8080"
    high_score_threshold: int = 80

    upload_dir: Path = Path(__file__).resolve().parent.parent / "uploads"


settings = Settings()
