import time
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import FacultyCreate, FacultyUpdate
from ..security import get_current_user, hash_password, require_roles
from ..utils import today_date

router = APIRouter(prefix="/faculty", tags=["Faculty"])


def serialize_faculty(doc: dict[str, Any], include_email: bool = True) -> dict[str, Any]:
    data = {
        "id": doc["id"],
        "grNumber": doc.get("grNumber", ""),
        "name": doc["name"],
        "department": doc.get("department", "Computer Engineering"),
        "designation": doc.get("designation", "Assistant Professor"),
        "specialization": doc.get("specialization", "Data Structures & Algorithms"),
        "questionsCreated": doc.get("questionsCreated", 0),
        "status": doc.get("status", "Active"),
        "role": "Faculty",
    }
    if include_email:
        data["email"] = doc.get("email", "")
    return data


@router.get("")
async def list_faculty(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    include_email = current_user.get("role") in ("admin", "faculty")
    docs = await db.users.find({"role": "faculty"}, {"_id": 0, "passwordHash": 0}).to_list(
        length=500
    )
    return [serialize_faculty(d, include_email=include_email) for d in docs]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_faculty(
    payload: FacultyCreate,
    current_user: dict[str, Any] = Depends(require_roles("admin")),
):
    db = get_db()
    gr_number = (payload.grNumber or "").strip().upper()
    if not gr_number:
        count = await db.users.count_documents({"role": "faculty"})
        gr_number = f"FAC{101 + count}"
        while await db.users.find_one({"grNumber": gr_number}):
            count += 1
            gr_number = f"FAC{101 + count}"

    if await db.users.find_one({"grNumber": gr_number}):
        raise HTTPException(status_code=409, detail="Faculty ID already exists.")

    email_lower = (
        payload.email.strip().lower()
        if payload.email
        else f"{gr_number.lower()}@pyarena.edu"
    )
    if await db.users.find_one({"email": email_lower}):
        raise HTTPException(status_code=409, detail="Email is already registered.")

    doc = {
        "id": f"fac-{int(time.time() * 1000)}",
        "grNumber": gr_number,
        "name": payload.name.strip(),
        "email": email_lower,
        "passwordHash": hash_password(payload.password or "Faculty@123"),
        "role": "faculty",
        "department": payload.department,
        "designation": payload.designation,
        "specialization": payload.specialization,
        "questionsCreated": payload.questionsCreated,
        "status": payload.status,
        "joinedAt": today_date(),
    }
    await db.users.insert_one({**doc})

    await record_activity(
        current_user["name"],
        current_user["role"],
        "Added faculty member",
        f"{doc['name']} ({doc['grNumber']})",
        "faculty",
    )
    return serialize_faculty(doc, include_email=True)


@router.patch("/{faculty_id}")
async def update_faculty(
    faculty_id: str,
    payload: FacultyUpdate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    if current_user["role"] == "faculty" and current_user["id"] != faculty_id:
        raise HTTPException(
            status_code=403, detail="Faculty can only edit their own profile."
        )

    db = get_db()
    existing = await db.users.find_one({"id": faculty_id, "role": "faculty"})
    if not existing:
        raise HTTPException(status_code=404, detail="Faculty member not found.")

    data = payload.model_dump(exclude_none=True)
    updates: dict[str, Any] = {}

    if "email" in data:
        email_lower = data["email"].strip().lower()
        dup = await db.users.find_one({"email": email_lower, "id": {"$ne": faculty_id}})
        if dup:
            raise HTTPException(status_code=409, detail="Email is already in use.")
        updates["email"] = email_lower

    if "grNumber" in data:
        gr_upper = data["grNumber"].strip().upper()
        dup = await db.users.find_one({"grNumber": gr_upper, "id": {"$ne": faculty_id}})
        if dup:
            raise HTTPException(status_code=409, detail="Faculty ID is already in use.")
        updates["grNumber"] = gr_upper

    if "password" in data:
        updates["passwordHash"] = hash_password(data.pop("password"))

    for key in (
        "name",
        "department",
        "designation",
        "specialization",
        "questionsCreated",
        "status",
    ):
        if key in data:
            updates[key] = data[key]

    if updates:
        await db.users.update_one({"id": faculty_id}, {"$set": updates})

    updated = await db.users.find_one({"id": faculty_id}, {"_id": 0, "passwordHash": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Updated faculty profile",
        updated["name"],
        "faculty",
    )
    return serialize_faculty(updated, include_email=True)


@router.delete("/{faculty_id}")
async def delete_faculty(
    faculty_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin")),
):
    db = get_db()
    target = await db.users.find_one({"id": faculty_id, "role": "faculty"})
    if not target:
        raise HTTPException(status_code=404, detail="Faculty member not found.")

    await db.users.delete_one({"id": faculty_id})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Deleted faculty record",
        f"{target['name']} ({target['grNumber']})",
        "faculty",
    )
    return {"deleted": True, "id": faculty_id}
