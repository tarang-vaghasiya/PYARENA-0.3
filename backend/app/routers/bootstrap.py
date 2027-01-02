from typing import Any
from fastapi import APIRouter, Depends
from ..database import get_db
from ..security import get_current_user, require_roles
from .faculty import serialize_faculty
from .exams import list_exams
from .questions import serialize_question
from .students import serialize_student

router = APIRouter(tags=["Bootstrap & Logs"])


@router.get("/bootstrap")
async def get_bootstrap_data(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    role = current_user.get("role")
    is_staff = role in ("admin", "faculty")
    is_student = role == "student"

    students_docs = (
        await db.users.find({"role": "student"}, {"_id": 0, "passwordHash": 0})
        .sort("joinedAt", -1)
        .to_list(length=1000)
    )
    faculty_docs = await db.users.find(
        {"role": "faculty"}, {"_id": 0, "passwordHash": 0}
    ).to_list(length=500)
    admin_docs = await db.users.find(
        {"role": "admin"}, {"_id": 0, "passwordHash": 0}
    ).to_list(length=100)

    q_query = {"status": "Published"} if is_student else {}
    question_docs = (
        await db.questions.find(q_query, {"_id": 0})
        .sort("number", -1)
        .to_list(length=1000)
    )

    groups_docs = (
        await db.student_groups.find({}, {"_id": 0})
        .sort("createdAt", -1)
        .to_list(length=500)
    )

    sub_query = {"studentId": current_user["id"]} if is_student else {}
    submission_docs = (
        await db.submissions.find(sub_query, {"_id": 0})
        .sort("submittedAt", -1)
        .to_list(length=500)
    )

    logs_docs = []
    if is_staff:
        logs_docs = (
            await db.activity_logs.find({}, {"_id": 0})
            .sort("timestamp", -1)
            .to_list(length=300)
        )

    admins = [
        {
            "id": a["id"],
            "grNumber": a.get("grNumber", "ADM001"),
            "name": a["name"],
            "email": a.get("email", ""),
            "title": a.get("title", "Platform Administrator"),
            "department": a.get("department", "Central Coding Cell"),
            "role": "Admin",
        }
        for a in admin_docs
    ]

    exams_list = await list_exams(current_user)

    unlocked_set = set(current_user.get("unlockedHints", []))
    return {
        "students": [serialize_student(s, include_email=is_staff) for s in students_docs],
        "faculty": [serialize_faculty(f, include_email=is_staff) for f in faculty_docs],
        "admins": admins,
        "questions": [
            serialize_question(q, hide_hidden_cases=is_student, unlocked_hints=unlocked_set)
            for q in question_docs
        ],
        "studentGroups": groups_docs,
        "submissions": submission_docs,
        "activityLogs": logs_docs,
        "solvedQuestionIds": current_user.get("solvedQuestionIds", []),
        "unlockedHints": current_user.get("unlockedHints", []),
        "exams": exams_list,
    }


@router.get("/activity-logs")
async def list_activity_logs(
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    docs = (
        await db.activity_logs.find({}, {"_id": 0})
        .sort("timestamp", -1)
        .to_list(length=300)
    )
    return docs
