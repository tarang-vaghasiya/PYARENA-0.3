import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "pyarena")
    JWT_SECRET: str = os.getenv(
        "JWT_SECRET", "pyarena-dev-secret-key-change-in-production"
    )
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]
    JUDGE0_BASE_URL: str = os.getenv("JUDGE0_BASE_URL", "https://ce.judge0.com").rstrip("/")
    JUDGE0_API_KEY: str = os.getenv("JUDGE0_API_KEY", "").strip()
    JUDGE0_API_HOST: str = os.getenv("JUDGE0_API_HOST", "").strip()
    CPU_TIME_LIMIT: float = float(os.getenv("CPU_TIME_LIMIT", "2"))
    WALL_TIME_LIMIT: float = float(os.getenv("WALL_TIME_LIMIT", "5"))
    MEMORY_LIMIT_KB: int = int(os.getenv("MEMORY_LIMIT_KB", "128000"))
    ALLOW_LOCAL_FALLBACK: bool = (
        os.getenv("ALLOW_LOCAL_FALLBACK", "true").strip().lower() in ("1", "true", "yes")
    )


settings = Settings()
