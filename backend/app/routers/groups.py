import time
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import GroupCreate, GroupUpdate
from ..security import get_current_user, require_roles
from ..utils import today_date

router = APIRouter(prefix="/groups", tags=["Student Groups"])


@router.get("")
async def list_groups(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    docs = await db.student_groups.find({}, {"_id": 0}).sort("createdAt", -1).to_list(
        length=500
    )
    return docs


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_group(
    payload: GroupCreate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    doc = {
        "id": f"grp-{int(time.time() * 1000)}",
        "name": payload.name.strip(),
        "code": payload.code.strip().upper(),
        "description": payload.description.strip(),
        "department": payload.department,
        "semester": payload.semester,
        "studentIds": payload.studentIds,
        "createdBy": current_user["name"],
        "createdByRole": current_user["role"],
        "createdAt": today_date(),
        "accent": payload.accent,
    }
    await db.student_groups.insert_one({**doc})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Created student group",
        f"{doc['name']} ({len(doc['studentIds'])} students)",
        "group",
    )
    return doc


@router.patch("/{group_id}")
async def update_group(
    group_id: str,
    payload: GroupUpdate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    existing = await db.student_groups.find_one({"id": group_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Student group not found.")

    data = payload.model_dump(exclude_none=True)
    if data:
        await db.student_groups.update_one({"id": group_id}, {"$set": data})

    updated = await db.student_groups.find_one({"id": group_id}, {"_id": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Updated student group",
        f"{updated['name']} ({len(updated.get('studentIds', []))} students)",
        "group",
    )
    return updated


@router.delete("/{group_id}")
async def delete_group(
    group_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    target = await db.student_groups.find_one({"id": group_id})
    if not target:
        raise HTTPException(status_code=404, detail="Student group not found.")

    await db.student_groups.delete_one({"id": group_id})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Deleted student group",
        f"{target['name']} ({target['code']})",
        "group",
    )
    return {"deleted": True, "id": group_id}
