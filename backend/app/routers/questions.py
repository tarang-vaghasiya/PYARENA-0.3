import time
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import QuestionCreate, QuestionUpdate
from ..security import get_current_user, require_roles
from ..utils import slugify, today_date

router = APIRouter(prefix="/questions", tags=["Questions"])


def serialize_question(doc: dict[str, Any], hide_hidden_cases: bool = False) -> dict[str, Any]:
    test_cases = doc.get("testCases", [])
    if hide_hidden_cases:
        visible_cases = [tc for tc in test_cases if not tc.get("isHidden")]
        test_cases = visible_cases if visible_cases else test_cases[:2]
    return {
        "id": doc["id"],
        "number": doc["number"],
        "title": doc["title"],
        "slug": doc["slug"],
        "difficulty": doc["difficulty"],
        "topic": doc["topic"],
        "topics": doc.get("topics", [doc["topic"]]),
        "description": doc["description"],
        "examples": doc.get("examples", []),
        "constraints": doc.get("constraints", []),
        "sampleInput": doc.get("sampleInput", ""),
        "sampleOutput": doc.get("sampleOutput", ""),
        "testCases": test_cases,
        "starterCode": doc.get("starterCode", {}),
        "status": doc.get("status", "Published"),
        "createdBy": doc.get("createdBy", "Faculty"),
        "createdAt": doc.get("createdAt", today_date()),
        "acceptanceRate": doc.get("acceptanceRate", 70),
    }


@router.get("")
async def list_questions(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    is_student = current_user.get("role") == "student"
    query = {"status": "Published"} if is_student else {}
    docs = await db.questions.find(query, {"_id": 0}).sort("number", -1).to_list(
        length=1000
    )
    return [serialize_question(d, hide_hidden_cases=is_student) for d in docs]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_question(
    payload: QuestionCreate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    latest = await db.questions.find({}, {"number": 1}).sort("number", -1).limit(1).to_list(1)
    next_number = (latest[0]["number"] + 1) if latest else 1

    doc = {
        "id": f"q-{int(time.time() * 1000)}",
        "number": next_number,
        "title": payload.title.strip(),
        "slug": slugify(payload.title) or f"problem-{next_number}",
        "difficulty": payload.difficulty,
        "topic": payload.topic,
        "topics": payload.topics or [payload.topic],
        "description": payload.description,
        "examples": [ex.model_dump() for ex in payload.examples],
        "constraints": payload.constraints,
        "sampleInput": payload.sampleInput,
        "sampleOutput": payload.sampleOutput,
        "testCases": [tc.model_dump() for tc in payload.testCases],
        "starterCode": payload.starterCode,
        "status": payload.status,
        "createdBy": payload.createdBy or current_user["name"],
        "createdAt": today_date(),
        "acceptanceRate": 70,
    }
    await db.questions.insert_one({**doc})

    await record_activity(
        current_user["name"],
        current_user["role"],
        "Created coding question",
        doc["title"],
        "question",
    )
    return serialize_question(doc)


@router.patch("/{question_id}")
async def update_question(
    question_id: str,
    payload: QuestionUpdate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    existing = await db.questions.find_one({"id": question_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Question not found.")

    data = payload.model_dump(exclude_none=True)
    if "title" in data:
        data["slug"] = slugify(data["title"]) or existing["slug"]

    if data:
        await db.questions.update_one({"id": question_id}, {"$set": data})

    updated = await db.questions.find_one({"id": question_id}, {"_id": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Edited problem & test cases",
        updated["title"],
        "question",
    )
    return serialize_question(updated)


@router.patch("/{question_id}/status")
async def toggle_question_status(
    question_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    existing = await db.questions.find_one({"id": question_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Question not found.")

    next_status = "Archived" if existing.get("status") == "Published" else "Published"
    await db.questions.update_one(
        {"id": question_id}, {"$set": {"status": next_status}}
    )
    updated = await db.questions.find_one({"id": question_id}, {"_id": 0})
    await record_activity(
        current_user["name"],
        current_user["role"],
        f"{'Published' if next_status == 'Published' else 'Archived'} question",
        updated["title"],
        "question",
    )
    return serialize_question(updated)


@router.delete("/{question_id}")
async def delete_question(
    question_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    target = await db.questions.find_one({"id": question_id})
    if not target:
        raise HTTPException(status_code=404, detail="Question not found.")

    await db.questions.delete_one({"id": question_id})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Deleted coding question",
        target["title"],
        "question",
    )
    return {"deleted": True, "id": question_id}
