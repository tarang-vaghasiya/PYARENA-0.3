import time
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import QuestionCreate, QuestionUpdate, UnlockHintRequest
from ..security import get_current_user, require_roles
from ..utils import slugify, today_date

router = APIRouter(prefix="/questions", tags=["Questions"])


HINT_COSTS = [15, 25, 40]
HINT_TITLES = [
    "Hint 1 • Core Concept & Pattern",
    "Hint 2 • Algorithm & Optimization",
    "Hint 3 • Edge Cases & Input Tip",
]


def build_question_hints(doc: dict[str, Any]) -> list[str]:
    custom = doc.get("hints")
    if isinstance(custom, list) and len(custom) >= 3:
        return [str(h) for h in custom[:3]]

    title = doc.get("title", "this problem")
    topic = doc.get("topic", "Algorithms")
    topics = ", ".join(doc.get("topics") or [topic])
    constraints = "; ".join(doc.get("constraints") or [])
    sample_in = (doc.get("sampleInput") or "").strip().splitlines()
    first_line = sample_in[0] if sample_in else "standard input"

    return [
        f"Focus on the core pattern for '{title}': this problem centers around {topics}. Think about which data structure gives fast lookups or ordered traversal.",
        f"Break '{title}' into O(n) or O(n log n) steps using {topic}. Check constraints ({constraints or 'input bounds'}) to avoid nested O(n^2) loops when n is large.",
        f"Read input from stdin carefully (first line looks like '{first_line}'). Handle boundary cases such as minimum size, duplicates, negative values, or empty results, and print output matching Sample Output exactly.",
    ]


def serialize_question(
    doc: dict[str, Any],
    hide_hidden_cases: bool = False,
    unlocked_hints: set[str] | None = None,
) -> dict[str, Any]:
    test_cases = doc.get("testCases", [])
    if hide_hidden_cases:
        visible_cases = [tc for tc in test_cases if not tc.get("isHidden")]
        test_cases = visible_cases if visible_cases else test_cases[:2]

    raw_hints = build_question_hints(doc)
    hints_payload = []
    for idx, text in enumerate(raw_hints):
        key = f"{doc['id']}:{idx}"
        is_unlocked = (not hide_hidden_cases) or (
            unlocked_hints is not None and key in unlocked_hints
        )
        hints_payload.append(
            {
                "index": idx,
                "title": HINT_TITLES[idx] if idx < len(HINT_TITLES) else f"Hint {idx + 1}",
                "cost": HINT_COSTS[idx] if idx < len(HINT_COSTS) else 40,
                "unlocked": is_unlocked,
                "content": text if is_unlocked else None,
            }
        )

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
        "hints": hints_payload,
        "status": doc.get("status", "Published"),
        "createdBy": doc.get("createdBy", "Faculty"),
        "createdAt": doc.get("createdAt", today_date()),
        "acceptanceRate": doc.get("acceptanceRate", 70),
    }


@router.get("")
async def list_questions(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    is_student = current_user.get("role") == "student"
    unlocked_set = set(current_user.get("unlockedHints", []))
    query = {"status": "Published"} if is_student else {}
    docs = await db.questions.find(query, {"_id": 0}).sort("number", -1).to_list(
        length=1000
    )
    return [
        serialize_question(d, hide_hidden_cases=is_student, unlocked_hints=unlocked_set)
        for d in docs
    ]


@router.post("/{question_id}/unlock-hint")
async def unlock_question_hint(
    question_id: str,
    payload: UnlockHintRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    question = await db.questions.find_one({"id": question_id}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    raw_hints = build_question_hints(question)
    if payload.hintIndex >= len(raw_hints):
        raise HTTPException(status_code=400, detail="Invalid hint index.")

    hint_key = f"{question_id}:{payload.hintIndex}"
    unlocked = list(current_user.get("unlockedHints", []))
    current_score = int(current_user.get("totalScore", 0))
    cost = HINT_COSTS[payload.hintIndex] if payload.hintIndex < len(HINT_COSTS) else 40

    if hint_key in unlocked or current_user.get("role") in ("admin", "faculty"):
        return {
            "questionId": question_id,
            "hintIndex": payload.hintIndex,
            "content": raw_hints[payload.hintIndex],
            "cost": 0,
            "totalScore": current_score,
            "unlockedHints": unlocked,
        }

    if current_score < cost:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Not enough Arena Points! Need {cost} pts (you have {current_score} pts). Solve problems to earn more points.",
        )

    await db.users.update_one(
        {"id": current_user["id"]},
        {
            "$inc": {"totalScore": -cost},
            "$addToSet": {"unlockedHints": hint_key},
        },
    )
    updated_user = await db.users.find_one(
        {"id": current_user["id"]}, {"_id": 0, "totalScore": 1, "unlockedHints": 1}
    )

    return {
        "questionId": question_id,
        "hintIndex": payload.hintIndex,
        "content": raw_hints[payload.hintIndex],
        "cost": cost,
        "totalScore": updated_user.get("totalScore", current_score - cost),
        "unlockedHints": updated_user.get("unlockedHints", unlocked + [hint_key]),
    }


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
