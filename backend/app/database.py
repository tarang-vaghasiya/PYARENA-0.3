import json
import logging
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus, unquote
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from .config import settings
from .utils import now_iso, today_date

logger = logging.getLogger("pyarena.db")

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


def get_db() -> AsyncIOMotorDatabase:
    if _db is None:
        raise RuntimeError("MongoDB client has not been initialized.")
    return _db


def _sanitize_mongo_uri(uri: str) -> str:
    """Ensure special characters (like '@') in username/password are RFC 3986 encoded."""
    if "://" not in uri:
        return uri
    scheme, rest = uri.split("://", 1)
    authority, sep, tail = rest.partition("/")
    if "@" not in authority:
        return uri
    userinfo, _, hostpart = authority.rpartition("@")
    if ":" in userinfo:
        username, password = userinfo.split(":", 1)
        safe_user = quote_plus(unquote(username))
        safe_pass = quote_plus(unquote(password))
        safe_userinfo = f"{safe_user}:{safe_pass}"
    else:
        safe_userinfo = quote_plus(unquote(userinfo))
    return f"{scheme}://{safe_userinfo}@{hostpart}{sep}{tail}"


async def connect_to_mongo() -> bool:
    global _client, _db
    safe_uri = _sanitize_mongo_uri(settings.MONGODB_URI)
    _client = AsyncIOMotorClient(
        safe_uri,
        serverSelectionTimeoutMS=5000,
    )
    _db = _client[settings.MONGODB_DB_NAME]
    try:
        await _client.admin.command("ping")
        await ensure_indexes()
        await seed_initial_data()
        logger.info("Connected to MongoDB database '%s'.", settings.MONGODB_DB_NAME)
        return True
    except Exception as exc:
        logger.warning(
            "Could not connect to MongoDB on startup (%s). "
            "Check MONGODB_URI in backend/.env.",
            exc,
        )
        return False


async def close_mongo_connection() -> None:
    global _client, _db
    if _client is not None:
        _client.close()
        _client = None
        _db = None


async def ensure_indexes() -> None:
    db = get_db()
    await db.users.create_index("id", unique=True)
    await db.users.create_index("email", unique=True)
    await db.users.create_index("grNumber", unique=True)
    await db.questions.create_index("id", unique=True)
    await db.student_groups.create_index("id", unique=True)
    await db.submissions.create_index("id", unique=True)
    await db.activity_logs.create_index("id", unique=True)
    await db.exams.create_index("id", unique=True)
    await db.exam_settings.create_index("examId", unique=True)
    await db.exam_sessions.create_index("id", unique=True)
    await db.exam_sessions.create_index(
        [("studentId", 1), ("examId", 1)], unique=True
    )
    await db.exam_violations.create_index("id", unique=True)
    await db.exam_violations.create_index(
        [("sessionId", 1), ("eventId", 1)], unique=True
    )
    await db.exam_violations.create_index([("examId", 1), ("timestamp", -1)])


async def record_activity(
    actor_name: str,
    actor_role: str,
    action: str,
    target: str,
    category: str,
) -> dict[str, Any]:
    db = get_db()
    import time
    import random

    doc = {
        "id": f"log-{int(time.time() * 1000)}-{random.randint(1000, 9999)}",
        "actorName": actor_name,
        "actorRole": actor_role,
        "action": action,
        "target": target,
        "timestamp": now_iso(),
        "category": category,
    }
    await db.activity_logs.insert_one({**doc})
    return doc


async def seed_initial_data() -> None:
    """Seed starter Admin, Faculty, Student accounts and sample questions if DB is empty."""
    from .security import hash_password

    db = get_db()
    user_count = await db.users.count_documents({})
    if user_count == 0:
        starter_users = [
            {
                "id": "adm-01",
                "grNumber": "ADM001",
                "name": "Prof. Vikramaditya Rao",
                "email": "admin@pyarena.edu",
                "passwordHash": hash_password("Admin@123"),
                "role": "admin",
                "title": "Arena Director & Dean of Computing",
                "department": "Central Coding Cell",
                "status": "Active",
                "joinedAt": today_date(),
            },
            {
                "id": "fac-01",
                "grNumber": "FAC101",
                "name": "Dr. Kavita Deshpande",
                "email": "faculty@pyarena.edu",
                "passwordHash": hash_password("Faculty@123"),
                "role": "faculty",
                "department": "Computer Engineering",
                "designation": "Associate Professor",
                "specialization": "Algorithms & Dynamic Programming",
                "questionsCreated": 30,
                "status": "Active",
                "joinedAt": today_date(),
            },
            {
                "id": "stu-01",
                "grNumber": "GR2026001",
                "name": "Aarav Patel",
                "email": "student@pyarena.edu",
                "passwordHash": hash_password("Student@123"),
                "role": "student",
                "department": "Computer Engineering",
                "semester": 5,
                "solvedCount": 0,
                "totalScore": 0,
                "streakDays": 1,
                "solvedQuestionIds": [],
                "status": "Active",
                "joinedAt": today_date(),
            },
        ]
        await db.users.insert_many(starter_users)
        await record_activity(
            "System",
            "admin",
            "Initialized PyArena MongoDB database",
            "Default Admin, Faculty & Student accounts",
            "system",
        )

    seed_path = Path(__file__).resolve().parent / "seed_questions.json"
    if seed_path.exists():
        questions_data = json.loads(seed_path.read_text(encoding="utf-8"))
        if isinstance(questions_data, list) and questions_data:
            question_count = await db.questions.count_documents({})
            if question_count == 0:
                await db.questions.insert_many(questions_data)
            else:
                # Upgrade seeded starter questions if they have fewer test cases or non-LeetCode stubs
                for sq in questions_data:
                    existing_q = await db.questions.find_one(
                        {"id": sq["id"]}, {"_id": 0, "id": 1, "testCases": 1, "starterCode": 1}
                    )
                    if existing_q:
                        updates: dict[str, Any] = {}
                        existing_tcs = existing_q.get("testCases", [])
                        unique_outs = {
                            str(tc.get("expectedOutput", "")).strip()
                            for tc in existing_tcs
                        }
                        if len(existing_tcs) < len(sq.get("testCases", [])) or len(unique_outs) <= 1:
                            updates["testCases"] = sq["testCases"]
                        py_stub = (existing_q.get("starterCode") or {}).get("Python", "")
                        if "class Solution" not in py_stub and "class LRUCache" not in py_stub:
                            updates["starterCode"] = sq["starterCode"]
                        if updates:
                            await db.questions.update_one({"id": sq["id"]}, {"$set": updates})

    exam_count = await db.exams.count_documents({})
    if exam_count == 0:
        sample_qs = (
            await db.questions.find({"status": "Published"}, {"_id": 0, "id": 1})
            .sort("number", 1)
            .limit(3)
            .to_list(length=3)
        )
        question_ids = [q["id"] for q in sample_qs]
        if question_ids:
            exam_id = "exam-midterm-01"
            await db.exams.insert_one(
                {
                    "id": exam_id,
                    "title": "Python Fundamentals Assessment",
                    "description": "Proctored coding examination covering arrays, strings, and algorithmic problem solving.",
                    "questionIds": question_ids,
                    "durationMinutes": 45,
                    "status": "Published",
                    "createdById": "fac-01",
                    "createdByName": "Dr. Kavita Deshpande",
                    "createdAt": today_date(),
                    "updatedAt": now_iso(),
                }
            )
            await db.exam_settings.insert_one(
                {
                    "id": f"es-{exam_id}",
                    "examId": exam_id,
                    "antiCheatingEnabled": True,
                    "tabSwitchDetection": True,
                    "windowFocusDetection": True,
                    "copyDetection": True,
                    "pasteDetection": True,
                    "shortcutDetection": True,
                    "maxViolations": 3,
                    "warningBeforeTermination": True,
                    "autoTerminate": True,
                    "allowResume": False,
                    "updatedAt": now_iso(),
                    "updatedBy": "Dr. Kavita Deshpande",
                }
            )
