from typing import Any
from datetime import datetime, timezone
import time
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import LoginRequest, RegisterRequest
from ..security import (
    create_access_token,
    get_current_user,
    hash_password,
    rate_limit,
    verify_password,
)
from ..utils import today_date

router = APIRouter(prefix="/auth", tags=["Authentication"])


def serialize_auth_user(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": doc["id"],
        "grNumber": doc.get("grNumber", ""),
        "name": doc["name"],
        "email": doc["email"],
        "role": doc["role"],
        "department": doc.get("department", "Computer Engineering"),
        "semester": doc.get("semester", 1),
        "designation": doc.get("designation", ""),
        "specialization": doc.get("specialization", ""),
        "title": doc.get("title", ""),
        "solvedCount": doc.get("solvedCount", 0),
        "totalScore": doc.get("totalScore", 0),
        "streakDays": doc.get("streakDays", 0),
        "solvedQuestionIds": doc.get("solvedQuestionIds", []),
        "unlockedHints": doc.get("unlockedHints", []),
        "questionsCreated": doc.get("questionsCreated", 0),
        "status": doc.get("status", "Active"),
        "aiStrikeCount": doc.get("aiStrikeCount", 0),
        "blockedReason": doc.get("blockedReason", ""),
        "blockedAt": doc.get("blockedAt"),
        "joinedAt": doc.get("joinedAt", today_date()),
    }


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))],
)
async def register_student(payload: RegisterRequest):
    db = get_db()
    email_lower = payload.email.strip().lower()

    existing_email = await db.users.find_one({"email": email_lower})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    gr_number = (payload.grNumber or "").strip().upper()
    if gr_number:
        existing_gr = await db.users.find_one({"grNumber": gr_number})
        if existing_gr:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This GR Number is already registered.",
            )
    else:
        student_total = await db.users.count_documents({"role": "student"})
        year = datetime.now(timezone.utc).year
        candidate = f"GR{year}{student_total + 1:03d}"
        while await db.users.find_one({"grNumber": candidate}):
            student_total += 1
            candidate = f"GR{year}{student_total + 1:03d}"
        gr_number = candidate

    user_doc = {
        "id": f"stu-{int(time.time() * 1000)}",
        "grNumber": gr_number,
        "name": payload.name.strip(),
        "email": email_lower,
        "passwordHash": hash_password(payload.password),
        "role": "student",
        "department": payload.department.strip() or "Computer Engineering",
        "semester": payload.semester,
        "solvedCount": 0,
        "totalScore": 30,
        "streakDays": 1,
        "solvedQuestionIds": [],
        "unlockedHints": [],
        "status": "Active",
        "joinedAt": today_date(),
    }
    await db.users.insert_one({**user_doc})

    await record_activity(
        user_doc["name"],
        "student",
        "Registered new student account",
        f"{user_doc['name']} ({user_doc['grNumber']})",
        "student",
    )

    token = create_access_token(user_doc["id"], user_doc["role"], user_doc["email"])
    return {
        "token": token,
        "user": serialize_auth_user(user_doc),
    }


@router.post(
    "/login",
    dependencies=[Depends(rate_limit(max_requests=15, window_seconds=60))],
)
async def login_user(payload: LoginRequest):
    db = get_db()
    email_lower = payload.email.strip().lower()
    user_doc = await db.users.find_one({"email": email_lower})
    if not user_doc or not verify_password(
        payload.password, user_doc.get("passwordHash", "")
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    account_status = user_doc.get("status", "Active")
    if account_status == "Blocked":
        reason = (
            user_doc.get("blockedReason")
            or "Your account has been blocked after 3 or more AI-flagged submissions."
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"{reason} Please contact Faculty or Admin to unblock your account.",
        )
    if account_status != "Active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is marked Inactive. Please contact an Admin.",
        )

    token = create_access_token(user_doc["id"], user_doc["role"], user_doc["email"])
    return {
        "token": token,
        "user": serialize_auth_user(user_doc),
    }


@router.get("/me")
async def get_me(current_user: dict[str, Any] = Depends(get_current_user)):
    return {"user": serialize_auth_user(current_user)}
