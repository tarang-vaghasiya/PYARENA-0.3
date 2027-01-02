import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .database import close_mongo_connection, connect_to_mongo, get_db
from .routers import auth, bootstrap, exams, faculty, faculty_dashboard, groups, questions, students, submissions


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await connect_to_mongo()
    yield
    await close_mongo_connection()


app = FastAPI(
    title="PyArena API",
    description="Custom FastAPI + MongoDB backend for PyArena",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response

app.include_router(auth.router, prefix="/api")
app.include_router(bootstrap.router, prefix="/api")
app.include_router(students.router, prefix="/api")
app.include_router(faculty.router, prefix="/api")
app.include_router(faculty_dashboard.router, prefix="/api")
app.include_router(questions.router, prefix="/api")
app.include_router(groups.router, prefix="/api")
app.include_router(submissions.router, prefix="/api")
app.include_router(exams.router, prefix="/api")


@app.get("/api/health")
async def health_check():
    try:
        db = get_db()
        await asyncio.wait_for(db.command("ping"), timeout=1.5)
        return {
            "status": "ok",
            "database": "connected",
            "dbName": settings.MONGODB_DB_NAME,
        }
    except Exception as exc:
        return {
            "status": "degraded",
            "database": "disconnected",
            "error": str(exc) or "MongoDB ping timed out",
        }
