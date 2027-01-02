import time
from datetime import datetime, timezone
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import StudentCreate, StudentUpdate
from ..security import get_current_user, hash_password, require_roles
from ..utils import now_iso, today_date

router = APIRouter(prefix="/students", tags=["Students"])


def serialize_student(doc: dict[str, Any], include_email: bool = True) -> dict[str, Any]:
    data = {
        "id": doc["id"],
        "grNumber": doc.get("grNumber", ""),
        "name": doc["name"],
        "department": doc.get("department", "Computer Engineering"),
        "semester": doc.get("semester", 1),
        "solvedCount": doc.get("solvedCount", 0),
        "totalScore": doc.get("totalScore", 0),
        "streakDays": doc.get("streakDays", 0),
        "status": doc.get("status", "Active"),
        "aiStrikeCount": doc.get("aiStrikeCount", 0),
        "blockedReason": doc.get("blockedReason", ""),
        "blockedAt": doc.get("blockedAt"),
        "joinedAt": doc.get("joinedAt", today_date()),
        "role": "Student",
    }
    if include_email:
        data["email"] = doc.get("email", "")
    return data


@router.get("")
async def list_students(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    include_email = current_user.get("role") in ("admin", "faculty")
    cursor = db.users.find({"role": "student"}, {"_id": 0, "passwordHash": 0}).sort(
        "joinedAt", -1
    )
    docs = await cursor.to_list(length=1000)
    return [serialize_student(d, include_email=include_email) for d in docs]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_student(
    payload: StudentCreate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()

    gr_number = (payload.grNumber or "").strip().upper()
    if not gr_number:
        count = await db.users.count_documents({"role": "student"})
        year = datetime.now(timezone.utc).year
        gr_number = f"GR{year}{count + 1:03d}"
        while await db.users.find_one({"grNumber": gr_number}):
            count += 1
            gr_number = f"GR{year}{count + 1:03d}"

    if await db.users.find_one({"grNumber": gr_number}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"GR Number '{gr_number}' already exists.",
        )

    email_lower = (
        payload.email.strip().lower()
        if payload.email
        else f"{gr_number.lower()}@pyarena.edu"
    )
    if await db.users.find_one({"email": email_lower}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Email '{email_lower}' is already registered.",
        )

    raw_password = payload.password or "Student@123"
    doc = {
        "id": f"stu-{int(time.time() * 1000)}",
        "grNumber": gr_number,
        "name": payload.name.strip(),
        "email": email_lower,
        "passwordHash": hash_password(raw_password),
        "role": "student",
        "department": payload.department,
        "semester": payload.semester,
        "solvedCount": payload.solvedCount,
        "totalScore": payload.totalScore,
        "streakDays": payload.streakDays,
        "solvedQuestionIds": [],
        "status": payload.status,
        "joinedAt": today_date(),
    }
    await db.users.insert_one({**doc})

    await record_activity(
        current_user["name"],
        current_user["role"],
        "Added student record",
        f"{doc['name']} ({doc['grNumber']})",
        "student",
    )

    return serialize_student(doc, include_email=True)


@router.patch("/{student_id}")
async def update_student(
    student_id: str,
    payload: StudentUpdate,
    current_user: dict[str, Any] = Depends(require_roles("admin")),
):
    db = get_db()
    existing = await db.users.find_one({"id": student_id, "role": "student"})
    if not existing:
        raise HTTPException(status_code=404, detail="Student not found.")

    updates: dict[str, Any] = {}
    data = payload.model_dump(exclude_none=True)

    if "email" in data:
        email_lower = data["email"].strip().lower()
        dup = await db.users.find_one({"email": email_lower, "id": {"$ne": student_id}})
        if dup:
            raise HTTPException(status_code=409, detail="Email is already in use.")
        updates["email"] = email_lower

    if "grNumber" in data:
        gr_upper = data["grNumber"].strip().upper()
        dup = await db.users.find_one({"grNumber": gr_upper, "id": {"$ne": student_id}})
        if dup:
            raise HTTPException(status_code=409, detail="GR Number is already in use.")
        updates["grNumber"] = gr_upper

    if "password" in data:
        updates["passwordHash"] = hash_password(data.pop("password"))

    for key in (
        "name",
        "department",
        "semester",
        "solvedCount",
        "totalScore",
        "streakDays",
        "status",
    ):
        if key in data:
            updates[key] = data[key]

    if data.get("status") == "Active" and existing.get("status") != "Active":
        updates["aiStrikeCount"] = 0
        updates["blockedReason"] = ""
        updates["blockedAt"] = None
        updates["unblockedAt"] = now_iso()
        updates["unblockedBy"] = current_user["name"]

    if updates:
        await db.users.update_one({"id": student_id}, {"$set": updates})

    updated = await db.users.find_one({"id": student_id}, {"_id": 0, "passwordHash": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Updated student record",
        f"{updated['name']} ({updated['grNumber']})",
        "student",
    )
    return serialize_student(updated, include_email=True)


@router.delete("/{student_id}")
async def delete_student(
    student_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin")),
):
    db = get_db()
    target = await db.users.find_one({"id": student_id, "role": "student"})
    if not target:
        raise HTTPException(status_code=404, detail="Student not found.")

    await db.users.delete_one({"id": student_id})
    await db.student_groups.update_many(
        {}, {"$pull": {"studentIds": student_id}}
    )
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Removed student record",
        f"{target['name']} ({target['grNumber']})",
        "student",
    )
    return {"deleted": True, "id": student_id}


@router.post("/{student_id}/unblock")
async def unblock_student(
    student_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    target = await db.users.find_one({"id": student_id, "role": "student"})
    if not target:
        raise HTTPException(status_code=404, detail="Student not found.")

    await db.users.update_one(
        {"id": student_id},
        {
            "$set": {
                "status": "Active",
                "aiStrikeCount": 0,
                "blockedReason": "",
                "blockedAt": None,
                "unblockedAt": now_iso(),
                "unblockedBy": current_user["name"],
            },
            "$inc": {"unblockCount": 1},
        },
    )
    updated = await db.users.find_one({"id": student_id}, {"_id": 0, "passwordHash": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Unblocked student account",
        f"{updated['name']} ({updated['grNumber']})",
        "student",
    )
    return serialize_student(updated, include_email=True)


@router.post("/{student_id}/block")
async def block_student(
    student_id: str,
    reason: str = "Blocked by faculty/admin after AI policy review.",
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    target = await db.users.find_one({"id": student_id, "role": "student"})
    if not target:
        raise HTTPException(status_code=404, detail="Student not found.")

    cleaned_reason = (reason or "").strip() or "Blocked by faculty/admin after AI policy review."
    await db.users.update_one(
        {"id": student_id},
        {
            "$set": {
                "status": "Blocked",
                "blockedReason": cleaned_reason,
                "blockedAt": now_iso(),
                "blockedBy": current_user["name"],
            }
        },
    )
    updated = await db.users.find_one({"id": student_id}, {"_id": 0, "passwordHash": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Blocked student account",
        f"{updated['name']} ({updated['grNumber']})",
        "student",
    )
    return serialize_student(updated, include_email=True)
