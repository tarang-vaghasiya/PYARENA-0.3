import random
import re
import time
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from ..database import get_db, record_activity
from ..security import require_roles
from ..utils import now_iso, today_date

router = APIRouter(prefix="/faculty-portal", tags=["Faculty Portal"])


class SubmissionFeedbackPayload(BaseModel):
    score: Optional[int] = Field(default=None, ge=0, le=100)
    reviewStatus: Literal["Reviewed", "Needs Improvement", "Excellent"] = "Reviewed"
    comment: str = Field(..., min_length=1, max_length=2000)


class AnnouncementCreatePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    message: str = Field(..., min_length=2, max_length=2000)
    groupId: Optional[str] = Field(default=None, max_length=64)
    priority: Literal["Normal", "Important"] = "Normal"


class AssignmentCreatePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    questionId: str = Field(..., min_length=1, max_length=64)
    groupId: Optional[str] = Field(default=None, max_length=64)
    dueDate: Optional[str] = Field(default=None, max_length=32)
    notes: str = Field(default="", max_length=1000)


def _new_id(prefix: str) -> str:
    return f"{prefix}-{int(time.time() * 1000)}-{random.randint(100, 999)}"


async def _ensure_faculty_collections_indexed() -> None:
    db = get_db()
    await db.submission_feedback.create_index("submissionId", unique=True)
    await db.faculty_announcements.create_index("id", unique=True)
    await db.faculty_assignments.create_index("id", unique=True)


@router.get("/overview")
async def get_faculty_overview(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()

    student_count = await db.users.count_documents({"role": "student"})
    published_questions = await db.questions.count_documents({"status": "Published"})
    archived_questions = await db.questions.count_documents({"status": "Archived"})
    group_count = await db.student_groups.count_documents({})
    submissions = await db.submissions.find({}, {"_id": 0, "status": 1, "language": 1}).to_list(
        length=5000
    )
    accepted_count = sum(1 for s in submissions if s.get("status") == "Accepted")
    total_submissions = len(submissions)
    pass_rate = round((accepted_count / max(1, total_submissions)) * 100)
    feedback_count = await db.submission_feedback.count_documents({})
    announcement_count = await db.faculty_announcements.count_documents({})
    assignment_count = await db.faculty_assignments.count_documents({})

    return {
        "facultyName": current_user.get("name", "Faculty"),
        "department": current_user.get("department", ""),
        "studentCount": student_count,
        "publishedQuestions": published_questions,
        "archivedQuestions": archived_questions,
        "groupCount": group_count,
        "totalSubmissions": total_submissions,
        "acceptedSubmissions": accepted_count,
        "passRate": pass_rate,
        "reviewedSubmissions": feedback_count,
        "announcementCount": announcement_count,
        "assignmentCount": assignment_count,
    }


@router.get("/students")
async def get_faculty_students(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    students = (
        await db.users.find({"role": "student"}, {"_id": 0, "passwordHash": 0})
        .sort("totalScore", -1)
        .to_list(length=1000)
    )
    groups = await db.student_groups.find({}, {"_id": 0}).to_list(length=500)
    submissions = await db.submissions.find(
        {},
        {"_id": 0, "studentId": 1, "status": 1, "submittedAt": 1, "language": 1},
    ).to_list(length=5000)

    groups_by_student: dict[str, list[dict[str, str]]] = {}
    for g in groups:
        for sid in g.get("studentIds", []):
            groups_by_student.setdefault(sid, []).append(
                {"id": g["id"], "name": g["name"], "code": g.get("code", "")}
            )

    sub_stats: dict[str, dict[str, Any]] = {}
    for s in submissions:
        sid = s.get("studentId")
        if not sid:
            continue
        entry = sub_stats.setdefault(
            sid,
            {"total": 0, "accepted": 0, "lastSubmittedAt": None, "languages": {}},
        )
        entry["total"] += 1
        if s.get("status") == "Accepted":
            entry["accepted"] += 1
        ts = s.get("submittedAt")
        if ts and (entry["lastSubmittedAt"] is None or ts > entry["lastSubmittedAt"]):
            entry["lastSubmittedAt"] = ts
        lang = s.get("language") or "Python"
        entry["languages"][lang] = entry["languages"].get(lang, 0) + 1

    result = []
    for stu in students:
        sid = stu["id"]
        st = sub_stats.get(
            sid, {"total": 0, "accepted": 0, "lastSubmittedAt": None, "languages": {}}
        )
        total = st["total"]
        accepted = st["accepted"]
        preferred_lang = (
            max(st["languages"].items(), key=lambda item: item[1])[0]
            if st["languages"]
            else "—"
        )
        result.append(
            {
                "id": sid,
                "grNumber": stu.get("grNumber", ""),
                "name": stu.get("name", "Student"),
                "email": stu.get("email", ""),
                "department": stu.get("department", "Computer Engineering"),
                "semester": stu.get("semester", 1),
                "solvedCount": stu.get("solvedCount", 0),
                "totalScore": stu.get("totalScore", 0),
                "streakDays": stu.get("streakDays", 0),
                "status": stu.get("status", "Active"),
                "joinedAt": stu.get("joinedAt", today_date()),
                "groups": groups_by_student.get(sid, []),
                "totalSubmissions": total,
                "acceptedSubmissions": accepted,
                "passRate": round((accepted / total) * 100) if total > 0 else 0,
                "lastSubmittedAt": st["lastSubmittedAt"],
                "preferredLanguage": preferred_lang,
            }
        )

    return result


@router.get("/analytics")
async def get_faculty_analytics(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    questions = await db.questions.find(
        {}, {"_id": 0, "id": 1, "title": 1, "difficulty": 1, "topic": 1, "status": 1}
    ).to_list(length=1000)
    submissions = await db.submissions.find(
        {},
        {"_id": 0, "questionId": 1, "status": 1, "language": 1, "studentId": 1},
    ).to_list(length=5000)
    students = (
        await db.users.find({"role": "student"}, {"_id": 0, "passwordHash": 0})
        .sort("totalScore", -1)
        .limit(10)
        .to_list(length=10)
    )

    q_map = {q["id"]: q for q in questions}

    # Language breakdown
    lang_map: dict[str, dict[str, int]] = {}
    diff_map: dict[str, dict[str, int]] = {
        "Easy": {"total": 0, "accepted": 0},
        "Medium": {"total": 0, "accepted": 0},
        "Hard": {"total": 0, "accepted": 0},
    }
    topic_map: dict[str, dict[str, int]] = {}
    status_counts: dict[str, int] = {}

    for sub in submissions:
        lang = sub.get("language", "Python")
        st = sub.get("status", "Unknown")
        is_ok = st == "Accepted"

        status_counts[st] = status_counts.get(st, 0) + 1

        l_entry = lang_map.setdefault(lang, {"total": 0, "accepted": 0})
        l_entry["total"] += 1
        if is_ok:
            l_entry["accepted"] += 1

        q = q_map.get(sub.get("questionId", ""))
        if q:
            diff = q.get("difficulty", "Easy")
            d_entry = diff_map.setdefault(diff, {"total": 0, "accepted": 0})
            d_entry["total"] += 1
            if is_ok:
                d_entry["accepted"] += 1

            topic = q.get("topic", "General")
            t_entry = topic_map.setdefault(topic, {"total": 0, "accepted": 0})
            t_entry["total"] += 1
            if is_ok:
                t_entry["accepted"] += 1

    by_language = [
        {
            "language": lang,
            "total": vals["total"],
            "accepted": vals["accepted"],
            "passRate": round((vals["accepted"] / vals["total"]) * 100)
            if vals["total"]
            else 0,
        }
        for lang, vals in sorted(lang_map.items(), key=lambda x: -x[1]["total"])
    ]

    by_difficulty = [
        {
            "difficulty": diff,
            "questionCount": sum(1 for q in questions if q.get("difficulty") == diff),
            "total": vals["total"],
            "accepted": vals["accepted"],
            "passRate": round((vals["accepted"] / vals["total"]) * 100)
            if vals["total"]
            else 0,
        }
        for diff, vals in diff_map.items()
    ]

    by_topic = [
        {
            "topic": topic,
            "total": vals["total"],
            "accepted": vals["accepted"],
            "passRate": round((vals["accepted"] / vals["total"]) * 100)
            if vals["total"]
            else 0,
        }
        for topic, vals in sorted(topic_map.items(), key=lambda x: -x[1]["total"])
    ][:10]

    top_students = [
        {
            "id": s["id"],
            "name": s.get("name", "Student"),
            "grNumber": s.get("grNumber", ""),
            "department": s.get("department", ""),
            "solvedCount": s.get("solvedCount", 0),
            "totalScore": s.get("totalScore", 0),
            "streakDays": s.get("streakDays", 0),
        }
        for s in students
    ]

    return {
        "totalSubmissions": len(submissions),
        "totalQuestions": len(questions),
        "statusBreakdown": [
            {"status": k, "count": v}
            for k, v in sorted(status_counts.items(), key=lambda x: -x[1])
        ],
        "byLanguage": by_language,
        "byDifficulty": by_difficulty,
        "byTopic": by_topic,
        "topStudents": top_students,
    }


@router.get("/feedback")
async def list_all_feedback(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()
    docs = await db.submission_feedback.find({}, {"_id": 0}).to_list(length=2000)
    return docs


@router.get("/submissions/{submission_id}/feedback")
async def get_submission_feedback(
    submission_id: str,
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()
    doc = await db.submission_feedback.find_one(
        {"submissionId": submission_id}, {"_id": 0}
    )
    return {"feedback": doc}


@router.post("/submissions/{submission_id}/feedback")
async def save_submission_feedback(
    submission_id: str,
    payload: SubmissionFeedbackPayload,
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()

    submission = await db.submissions.find_one({"id": submission_id}, {"_id": 0})
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found.")

    doc = {
        "submissionId": submission_id,
        "studentId": submission.get("studentId", ""),
        "studentName": submission.get("studentName", ""),
        "questionId": submission.get("questionId", ""),
        "questionTitle": submission.get("questionTitle", ""),
        "score": payload.score,
        "reviewStatus": payload.reviewStatus,
        "comment": payload.comment.strip(),
        "reviewedBy": current_user.get("name", "Faculty"),
        "reviewedById": current_user.get("id", ""),
        "updatedAt": now_iso(),
    }

    await db.submission_feedback.update_one(
        {"submissionId": submission_id},
        {"$set": doc},
        upsert=True,
    )

    await record_activity(
        current_user["name"],
        current_user["role"],
        f"Reviewed submission ({payload.reviewStatus}) for",
        f"{submission.get('studentName', 'Student')} — {submission.get('questionTitle', '')}",
        "submission",
    )
    return {"feedback": doc}


@router.get("/announcements")
async def list_announcements(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()
    docs = (
        await db.faculty_announcements.find({}, {"_id": 0})
        .sort("createdAt", -1)
        .to_list(length=200)
    )
    return docs


@router.post("/announcements", status_code=status.HTTP_201_CREATED)
async def create_announcement(
    payload: AnnouncementCreatePayload,
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()

    group_name = "All Students"
    if payload.groupId:
        grp = await db.student_groups.find_one({"id": payload.groupId}, {"_id": 0})
        if not grp:
            raise HTTPException(status_code=404, detail="Target group not found.")
        group_name = grp.get("name", "Selected Group")

    doc = {
        "id": _new_id("ann"),
        "title": payload.title.strip(),
        "message": payload.message.strip(),
        "groupId": payload.groupId or None,
        "groupName": group_name,
        "priority": payload.priority,
        "createdBy": current_user.get("name", "Faculty"),
        "createdById": current_user.get("id", ""),
        "createdAt": now_iso(),
    }
    await db.faculty_announcements.insert_one({**doc})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Posted announcement",
        f"{doc['title']} ({group_name})",
        "system",
    )
    return doc


@router.delete("/announcements/{announcement_id}")
async def delete_announcement(
    announcement_id: str,
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    target = await db.faculty_announcements.find_one({"id": announcement_id})
    if not target:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    await db.faculty_announcements.delete_one({"id": announcement_id})
    return {"deleted": True, "id": announcement_id}


@router.get("/assignments")
async def list_assignments(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()
    docs = (
        await db.faculty_assignments.find({}, {"_id": 0})
        .sort("createdAt", -1)
        .to_list(length=200)
    )
    return docs


@router.post("/assignments", status_code=status.HTTP_201_CREATED)
async def create_assignment(
    payload: AssignmentCreatePayload,
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    await _ensure_faculty_collections_indexed()

    question = await db.questions.find_one({"id": payload.questionId}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Selected question not found.")

    group_name = "All Students"
    if payload.groupId:
        grp = await db.student_groups.find_one({"id": payload.groupId}, {"_id": 0})
        if not grp:
            raise HTTPException(status_code=404, detail="Selected group not found.")
        group_name = grp.get("name", "Selected Group")

    doc = {
        "id": _new_id("asg"),
        "title": payload.title.strip(),
        "questionId": question["id"],
        "questionTitle": question.get("title", "Coding Problem"),
        "questionDifficulty": question.get("difficulty", "Easy"),
        "groupId": payload.groupId or None,
        "groupName": group_name,
        "dueDate": payload.dueDate or None,
        "notes": payload.notes.strip(),
        "createdBy": current_user.get("name", "Faculty"),
        "createdById": current_user.get("id", ""),
        "createdAt": now_iso(),
    }
    await db.faculty_assignments.insert_one({**doc})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Created problem assignment",
        f"{doc['title']} → {group_name}",
        "question",
    )
    return doc


@router.delete("/assignments/{assignment_id}")
async def delete_assignment(
    assignment_id: str,
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    target = await db.faculty_assignments.find_one({"id": assignment_id})
    if not target:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    await db.faculty_assignments.delete_one({"id": assignment_id})
    return {"deleted": True, "id": assignment_id}


_AI_PHRASE_PATTERNS = [
    re.compile(r"#\s*(step\s*\d+|time\s*complexity|space\s*complexity|edge\s*case|helper\s*function|explanation)", re.I),
    re.compile(r"//\s*(step\s*\d+|time\s*complexity|space\s*complexity|edge\s*case|helper\s*function)", re.I),
    re.compile(r"O\(\s*n\s*(\log\s*n|\^2)?\s*\)", re.I),
    re.compile(r'"""[\s\S]{40,}"""'),
    re.compile(r"/\*\*[\s\S]{40,}\*/"),
]

_TYPE_HINT_PATTERN = re.compile(r"def\s+\w+\([^)]*:\s*[A-Za-z\[\], ]+\)\s*->\s*[A-Za-z\[\], ]+:")
_MAIN_GUARD_PATTERN = re.compile(r'if\s+__name__\s*==\s*[\'"]__main__[\'"]\s*:')


def _analyze_code_for_ai_signals(code: str, language: str) -> dict[str, Any]:
    """Compute a transparent, heuristic AI-likelihood signal from code style patterns.

    NOTE: This is an estimate only and cannot prove whether AI was used.
    """
    text = code or ""
    lines = [ln for ln in text.splitlines() if ln.strip()]
    line_count = len(lines)
    if line_count == 0:
        return {"score": 0, "level": "Low", "signals": []}

    score = 0
    signals: list[str] = []

    comment_lines = sum(
        1
        for ln in lines
        if ln.lstrip().startswith(("#", "//", "/*", "*"))
    )
    comment_ratio = comment_lines / max(1, line_count)
    if comment_lines >= 4 and comment_ratio >= 0.25:
        score += 28
        signals.append(f"High comment density ({round(comment_ratio * 100)}% of non-empty lines)")
    elif comment_lines >= 3 and comment_ratio >= 0.15:
        score += 14
        signals.append("Multiple structured explanatory comments")

    phrase_hits = sum(1 for pat in _AI_PHRASE_PATTERNS if pat.search(text))
    if phrase_hits >= 2:
        score += 32
        signals.append("Contains typical AI-style docstring or complexity/step comments")
    elif phrase_hits == 1:
        score += 16
        signals.append("Contains structured comment/docstring phrasing")

    if language == "Python":
        if _TYPE_HINT_PATTERN.search(text):
            score += 18
            signals.append("Uses full Python function type annotations (param & return hints)")
        if _MAIN_GUARD_PATTERN.search(text) and line_count >= 12:
            score += 10
            signals.append("Uses formal `if __name__ == '__main__':` entry guard")

    # Long, polished single-submission style indicator
    long_identifier_lines = sum(1 for ln in lines if len(ln.strip()) >= 65)
    if line_count >= 20 and long_identifier_lines >= 4:
        score += 12
        signals.append("Verbose, highly polished multi-line implementation")

    score = min(100, score)
    if score >= 60:
        level = "High"
    elif score >= 30:
        level = "Medium"
    else:
        level = "Low"

    return {"score": score, "level": level, "signals": signals}


@router.get("/student-progress")
async def get_all_student_progress(
    current_user: dict[str, Any] = Depends(require_roles("faculty", "admin")),
):
    db = get_db()
    students = (
        await db.users.find({"role": "student"}, {"_id": 0, "passwordHash": 0})
        .sort("totalScore", -1)
        .to_list(length=1000)
    )
    published_questions = await db.questions.find(
        {"status": "Published"},
        {"_id": 0, "id": 1, "difficulty": 1, "topic": 1, "title": 1},
    ).to_list(length=1000)
    groups = await db.student_groups.find({}, {"_id": 0}).to_list(length=500)
    submissions = (
        await db.submissions.find(
            {},
            {
                "_id": 0,
                "id": 1,
                "studentId": 1,
                "questionId": 1,
                "questionTitle": 1,
                "language": 1,
                "status": 1,
                "submittedAt": 1,
                "code": 1,
            },
        )
        .sort("submittedAt", -1)
        .to_list(length=5000)
    )

    total_published = len(published_questions)
    diff_totals = {"Easy": 0, "Medium": 0, "Hard": 0}
    q_diff_map: dict[str, str] = {}
    for q in published_questions:
        d = q.get("difficulty", "Easy")
        diff_totals[d] = diff_totals.get(d, 0) + 1
        q_diff_map[q["id"]] = d

    groups_by_student: dict[str, list[dict[str, str]]] = {}
    for g in groups:
        for sid in g.get("studentIds", []):
            groups_by_student.setdefault(sid, []).append(
                {"id": g["id"], "name": g["name"], "code": g.get("code", "")}
            )

    subs_by_student: dict[str, list[dict[str, Any]]] = {}
    for s in submissions:
        sid = s.get("studentId")
        if sid:
            subs_by_student.setdefault(sid, []).append(s)

    rows = []
    for stu in students:
        sid = stu["id"]
        solved_ids = set(stu.get("solvedQuestionIds", []))
        stu_subs = subs_by_student.get(sid, [])
        total_subs = len(stu_subs)
        accepted_subs = sum(1 for s in stu_subs if s.get("status") == "Accepted")
        pass_rate = round((accepted_subs / total_subs) * 100) if total_subs > 0 else 0

        solved_by_diff = {"Easy": 0, "Medium": 0, "Hard": 0}
        for qid in solved_ids:
            d = q_diff_map.get(qid)
            if d:
                solved_by_diff[d] = solved_by_diff.get(d, 0) + 1

        solved_count = stu.get("solvedCount", len(solved_ids))
        progress_pct = (
            min(100, round((solved_count / max(1, total_published)) * 100))
            if total_published > 0
            else 0
        )

        # Heuristic AI signal analysis across student's submissions
        if total_subs == 0:
            ai_check = {
                "score": 0,
                "level": "No Data",
                "flaggedSubmissions": 0,
                "signals": [],
                "flaggedSamples": [],
            }
        else:
            analyzed = []
            max_score = 0
            flagged_count = 0
            signal_set: list[str] = []
            for s in stu_subs[:30]:
                res = _analyze_code_for_ai_signals(
                    s.get("code", ""), s.get("language", "Python")
                )
                if res["score"] > max_score:
                    max_score = res["score"]
                if res["level"] in ("Medium", "High"):
                    flagged_count += 1
                    analyzed.append(
                        {
                            "submissionId": s.get("id", ""),
                            "questionTitle": s.get("questionTitle", "Problem"),
                            "language": s.get("language", "Python"),
                            "status": s.get("status", ""),
                            "submittedAt": s.get("submittedAt", ""),
                            "aiScore": res["score"],
                            "aiLevel": res["level"],
                            "signals": res["signals"],
                        }
                    )
                for sig in res["signals"]:
                    if sig not in signal_set:
                        signal_set.append(sig)

            # Check for sudden high acceptance burst (all accepted on 1st try across >=3 problems)
            if accepted_subs >= 3 and pass_rate == 100 and max_score >= 30:
                max_score = min(100, max_score + 10)
                if "100% pass rate across multiple solved runs alongside polished code" not in signal_set:
                    signal_set.append(
                        "100% pass rate across multiple solved runs alongside polished code"
                    )

            overall_level = (
                "High" if max_score >= 60 else "Medium" if max_score >= 30 else "Low"
            )
            analyzed.sort(key=lambda item: -item["aiScore"])
            ai_check = {
                "score": max_score,
                "level": overall_level,
                "flaggedSubmissions": flagged_count,
                "signals": signal_set[:5],
                "flaggedSamples": analyzed[:5],
            }

        rows.append(
            {
                "id": sid,
                "grNumber": stu.get("grNumber", ""),
                "name": stu.get("name", "Student"),
                "email": stu.get("email", ""),
                "department": stu.get("department", "Computer Engineering"),
                "semester": stu.get("semester", 1),
                "status": stu.get("status", "Active"),
                "solvedCount": solved_count,
                "totalPublished": total_published,
                "progressPct": progress_pct,
                "totalScore": stu.get("totalScore", 0),
                "streakDays": stu.get("streakDays", 0),
                "totalSubmissions": total_subs,
                "acceptedSubmissions": accepted_subs,
                "passRate": pass_rate,
                "lastSubmittedAt": stu_subs[0].get("submittedAt") if stu_subs else None,
                "groups": groups_by_student.get(sid, []),
                "difficultyBreakdown": {
                    "Easy": {"solved": solved_by_diff["Easy"], "total": diff_totals["Easy"]},
                    "Medium": {"solved": solved_by_diff["Medium"], "total": diff_totals["Medium"]},
                    "Hard": {"solved": solved_by_diff["Hard"], "total": diff_totals["Hard"]},
                },
                "aiCheck": ai_check,
            }
        )

    return {
        "totalPublishedQuestions": total_published,
        "disclaimer": (
            "AI-usage indicators are automated heuristic estimates based on code style patterns "
            "(comments, docstrings, type hints, structure). They are NOT definitive proof of AI use "
            "and should always be reviewed by faculty alongside student viva/code walkthrough."
        ),
        "students": rows,
    }
