from datetime import datetime, timedelta, timezone
import time
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError
from ..database import get_db, record_activity
from ..schemas import (
    ExamCreate,
    ExamSettingsUpdate,
    ExamUpdate,
    ResumeSessionRequest,
    SessionProtectionRequest,
    TerminateSessionRequest,
    ViolationReportRequest,
)
from ..security import get_current_user, rate_limit, require_roles
from ..utils import now_iso, today_date

router = APIRouter(tags=["Exams & Proctoring"])

VIOLATION_SETTING_MAP = {
    "TAB_SWITCH": "tabSwitchDetection",
    "WINDOW_BLUR": "windowFocusDetection",
    "COPY_ATTEMPT": "copyDetection",
    "PASTE_ATTEMPT": "pasteDetection",
    "CUT_ATTEMPT": "shortcutDetection",
    "RESTRICTED_SHORTCUT": "shortcutDetection",
}

VIOLATION_LABELS = {
    "TAB_SWITCH": "Switching tabs",
    "WINDOW_BLUR": "Leaving the examination window",
    "COPY_ATTEMPT": "Copying code",
    "PASTE_ATTEMPT": "Pasting code",
    "CUT_ATTEMPT": "Cutting code",
    "RESTRICTED_SHORTCUT": "Using restricted keyboard shortcuts",
}


def default_exam_settings(exam_id: str, actor_name: str = "Instructor") -> dict[str, Any]:
    return {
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
        "updatedBy": actor_name,
    }


async def get_or_create_settings(
    db: Any, exam_id: str, actor_name: str = "Instructor"
) -> dict[str, Any]:
    existing = await db.exam_settings.find_one({"examId": exam_id}, {"_id": 0})
    if existing:
        return existing
    doc = default_exam_settings(exam_id, actor_name)
    try:
        await db.exam_settings.insert_one({**doc})
    except DuplicateKeyError:
        existing = await db.exam_settings.find_one({"examId": exam_id}, {"_id": 0})
        if existing:
            return existing
    return doc


def verify_exam_ownership(exam: dict[str, Any], current_user: dict[str, Any]) -> None:
    if current_user.get("role") == "admin":
        return
    if current_user.get("role") == "faculty" and exam.get("createdById") == current_user.get("id"):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not own this examination.",
    )


def compute_remaining_seconds(session: dict[str, Any], exam: dict[str, Any]) -> int:
    started_raw = session.get("startedAt")
    duration_min = int(exam.get("durationMinutes", 60))
    if not started_raw:
        return duration_min * 60
    try:
        started_dt = datetime.fromisoformat(str(started_raw).replace("Z", "+00:00"))
        if started_dt.tzinfo is None:
            started_dt = started_dt.replace(tzinfo=timezone.utc)
        expires_at = started_dt + timedelta(minutes=duration_min)
        remaining = int((expires_at - datetime.now(timezone.utc)).total_seconds())
        return max(0, remaining)
    except ValueError:
        return duration_min * 60


@router.get("/exams")
async def list_exams(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    role = current_user.get("role")
    if role == "student":
        query: dict[str, Any] = {"status": "Published"}
    elif role == "faculty":
        query = {"createdById": current_user["id"]}
    else:
        query = {}

    exams = await db.exams.find(query, {"_id": 0}).sort("createdAt", -1).to_list(length=200)
    exam_ids = [e["id"] for e in exams]

    settings_docs = await db.exam_settings.find(
        {"examId": {"$in": exam_ids}}, {"_id": 0}
    ).to_list(length=200)
    settings_by_exam = {s["examId"]: s for s in settings_docs}

    sessions_by_exam: dict[str, dict[str, Any]] = {}
    if role == "student" and exam_ids:
        sess_docs = await db.exam_sessions.find(
            {"studentId": current_user["id"], "examId": {"$in": exam_ids}},
            {"_id": 0},
        ).to_list(length=200)
        sessions_by_exam = {s["examId"]: s for s in sess_docs}

    result = []
    for exam in exams:
        eid = exam["id"]
        st = settings_by_exam.get(eid) or default_exam_settings(eid, exam.get("createdByName", "Instructor"))
        item = {**exam, "settings": st}
        if role == "student":
            sess = sessions_by_exam.get(eid)
            if sess:
                sess = {
                    **sess,
                    "remainingSeconds": compute_remaining_seconds(sess, exam),
                }
            item["mySession"] = sess
        result.append(item)
    return result


@router.post("/exams", status_code=status.HTTP_201_CREATED)
async def create_exam(
    payload: ExamCreate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    valid_qs = await db.questions.find(
        {"id": {"$in": payload.questionIds}}, {"_id": 0, "id": 1}
    ).to_list(length=50)
    valid_ids = [q["id"] for q in valid_qs]
    if not valid_ids:
        raise HTTPException(
            status_code=400, detail="Select at least one valid coding question."
        )

    exam_id = f"exam-{int(time.time() * 1000)}"
    exam_doc = {
        "id": exam_id,
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "questionIds": valid_ids,
        "durationMinutes": payload.durationMinutes,
        "status": payload.status,
        "createdById": current_user["id"],
        "createdByName": current_user["name"],
        "createdAt": today_date(),
        "updatedAt": now_iso(),
    }
    await db.exams.insert_one({**exam_doc})
    settings_doc = await get_or_create_settings(db, exam_id, current_user["name"])

    await record_activity(
        current_user["name"],
        current_user["role"],
        "Created proctored examination",
        exam_doc["title"],
        "question",
    )
    return {**exam_doc, "settings": settings_doc}


@router.patch("/exams/{exam_id}")
async def update_exam(
    exam_id: str,
    payload: ExamUpdate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    updates = payload.model_dump(exclude_none=True)
    if "title" in updates:
        updates["title"] = updates["title"].strip()
    if "description" in updates:
        updates["description"] = updates["description"].strip()
    updates["updatedAt"] = now_iso()

    await db.exams.update_one({"id": exam_id}, {"$set": updates})
    updated = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    settings_doc = await get_or_create_settings(db, exam_id, current_user["name"])
    return {**updated, "settings": settings_doc}


@router.delete("/exams/{exam_id}")
async def delete_exam(
    exam_id: str,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    await db.exams.delete_one({"id": exam_id})
    await db.exam_settings.delete_one({"examId": exam_id})
    await db.exam_sessions.delete_many({"examId": exam_id})
    await db.exam_violations.delete_many({"examId": exam_id})
    await record_activity(
        current_user["name"],
        current_user["role"],
        "Deleted examination",
        exam["title"],
        "question",
    )
    return {"deleted": True, "id": exam_id}


@router.put("/teacher/exams/{exam_id}/settings")
async def update_exam_settings(
    exam_id: str,
    payload: ExamSettingsUpdate,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    await get_or_create_settings(db, exam_id, current_user["name"])
    updates = payload.model_dump(exclude_none=True)
    updates["updatedAt"] = now_iso()
    updates["updatedBy"] = current_user["name"]

    await db.exam_settings.update_one({"examId": exam_id}, {"$set": updates})
    if "antiCheatingEnabled" in updates:
        await db.exam_sessions.update_many(
            {"examId": exam_id},
            {"$set": {"proctoringEnabled": bool(updates["antiCheatingEnabled"])}},
        )
    updated = await db.exam_settings.find_one({"examId": exam_id}, {"_id": 0})

    await record_activity(
        current_user["name"],
        current_user["role"],
        "Updated anti-cheating settings",
        exam["title"],
        "system",
    )
    return updated


@router.post("/exams/{exam_id}/start")
async def start_or_resume_exam_session(
    exam_id: str,
    current_user: dict[str, Any] = Depends(require_roles("student")),
):
    db = get_db()
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    if exam.get("status") != "Published":
        raise HTTPException(
            status_code=403, detail="This examination is not currently open."
        )

    settings_doc = await get_or_create_settings(db, exam_id)
    existing = await db.exam_sessions.find_one(
        {"studentId": current_user["id"], "examId": exam_id}, {"_id": 0}
    )

    now = now_iso()
    if existing:
        if existing.get("status") == "TERMINATED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": "Examination Terminated. Please contact your teacher for assistance.",
                    "session": existing,
                },
            )
        if existing.get("status") == "SUBMITTED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": "You have already completed and submitted this examination.",
                    "session": existing,
                },
            )
        if existing.get("status") == "INTERRUPTED" and not settings_doc.get("allowResume", False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": "Resuming interrupted sessions is disabled for this examination.",
                    "session": existing,
                },
            )

        remaining = compute_remaining_seconds(existing, exam)
        if remaining <= 0:
            await db.exam_sessions.update_one(
                {"id": existing["id"]},
                {"$set": {"status": "SUBMITTED", "submittedAt": now, "lastActivityAt": now}},
            )
            finished = await db.exam_sessions.find_one({"id": existing["id"]}, {"_id": 0})
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": "Examination time has expired.",
                    "session": finished,
                },
            )

        await db.exam_sessions.update_one(
            {"id": existing["id"]}, {"$set": {"lastActivityAt": now}}
        )
        return {
            "exam": {**exam, "settings": settings_doc},
            "session": {**existing, "lastActivityAt": now, "remainingSeconds": remaining},
            "settings": settings_doc,
        }

    session_doc = {
        "id": f"esess-{int(time.time() * 1000)}-{current_user['id'][-4:]}",
        "studentId": current_user["id"],
        "studentName": current_user["name"],
        "studentEmail": current_user.get("email", ""),
        "studentGrNumber": current_user.get("grNumber", ""),
        "examId": exam_id,
        "status": "IN_PROGRESS",
        "violationCount": 0,
        "startedAt": now,
        "terminatedAt": None,
        "submittedAt": None,
        "terminationReason": None,
        "lastActivityAt": now,
        "resumeAuthorizedBy": None,
        "resumeAuthorizedAt": None,
        "solvedQuestionIds": [],
        "latestSubmissionId": None,
        "proctoringEnabled": settings_doc.get("antiCheatingEnabled", True),
    }
    try:
        await db.exam_sessions.insert_one({**session_doc})
    except DuplicateKeyError:
        existing = await db.exam_sessions.find_one(
            {"studentId": current_user["id"], "examId": exam_id}, {"_id": 0}
        )
        if existing:
            session_doc = existing

    await record_activity(
        current_user["name"],
        "student",
        "Started examination session",
        exam["title"],
        "system",
    )

    return {
        "exam": {**exam, "settings": settings_doc},
        "session": {
            **session_doc,
            "remainingSeconds": compute_remaining_seconds(session_doc, exam),
        },
        "settings": settings_doc,
    }


@router.post("/exams/{exam_id}/finish")
async def finish_exam_session(
    exam_id: str,
    current_user: dict[str, Any] = Depends(require_roles("student")),
):
    db = get_db()
    session = await db.exam_sessions.find_one(
        {"studentId": current_user["id"], "examId": exam_id}, {"_id": 0}
    )
    if not session:
        raise HTTPException(status_code=404, detail="Examination session not found.")
    if session.get("status") == "TERMINATED":
        raise HTTPException(
            status_code=403,
            detail="Cannot finish a terminated examination session.",
        )

    now = now_iso()
    if session.get("status") != "SUBMITTED":
        await db.exam_sessions.update_one(
            {"id": session["id"]},
            {"$set": {"status": "SUBMITTED", "submittedAt": now, "lastActivityAt": now}},
        )
        exam = await db.exams.find_one({"id": exam_id}, {"_id": 0, "title": 1})
        await record_activity(
            current_user["name"],
            "student",
            "Submitted completed examination",
            exam["title"] if exam else exam_id,
            "submission",
        )

    updated = await db.exam_sessions.find_one({"id": session["id"]}, {"_id": 0})
    return {"session": updated}


@router.post(
    "/exam-sessions/{session_id}/violations",
    dependencies=[Depends(rate_limit(max_requests=60, window_seconds=60))],
)
async def record_exam_violation(
    session_id: str,
    payload: ViolationReportRequest,
    current_user: dict[str, Any] = Depends(require_roles("student")),
):
    db = get_db()
    session = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Examination session not found.")
    if session.get("studentId") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Unauthorized session access.")

    if session.get("status") == "TERMINATED":
        return {
            "recorded": False,
            "terminated": True,
            "violationCount": session.get("violationCount", 0),
            "maxViolations": session.get("maxViolationsSnapshot", 3),
            "warningMessage": "Examination Terminated. No further actions are permitted.",
            "session": session,
        }

    if session.get("status") == "SUBMITTED":
        raise HTTPException(
            status_code=400, detail="Examination has already been submitted."
        )

    exam = await db.exams.find_one({"id": session["examId"]}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")

    settings_doc = await get_or_create_settings(db, exam["id"])
    student_self_opted = bool(session.get("selfProctoringOptIn", False))
    session_proctoring_override = session.get("proctoringEnabled")
    if session_proctoring_override is False:
        proctoring_active = False
    elif settings_doc.get("antiCheatingEnabled", True):
        proctoring_active = True
    else:
        proctoring_active = student_self_opted

    if not proctoring_active:
        return {
            "recorded": False,
            "ignored": True,
            "terminated": False,
            "violationCount": session.get("violationCount", 0),
            "maxViolations": int(settings_doc.get("maxViolations", 3)),
            "session": session,
        }

    setting_key = VIOLATION_SETTING_MAP.get(payload.violationType)
    if setting_key and not settings_doc.get(setting_key, True):
        return {
            "recorded": False,
            "ignored": True,
            "terminated": False,
            "violationCount": session.get("violationCount", 0),
            "maxViolations": int(settings_doc.get("maxViolations", 3)),
            "session": session,
        }

    server_now = now_iso()
    max_violations = max(1, int(settings_doc.get("maxViolations", 3)))
    auto_terminate = bool(settings_doc.get("autoTerminate", True))
    warn_before = bool(settings_doc.get("warningBeforeTermination", True))

    # Idempotency gate: insert violation event first with unique (sessionId, eventId).
    # Concurrent/replayed identical eventId fails DuplicateKeyError and avoids double-counting.
    violation_doc = {
        "id": f"viol-{int(time.time() * 1000)}-{payload.eventId[-6:]}",
        "sessionId": session_id,
        "studentId": current_user["id"],
        "studentName": current_user["name"],
        "examId": exam["id"],
        "questionId": payload.questionId,
        "violationType": payload.violationType,
        "timestamp": server_now,
        "violationCount": session.get("violationCount", 0) + 1,
        "status": "LOGGED",
        "eventId": payload.eventId,
        "metadata": payload.metadata or {},
    }
    try:
        await db.exam_violations.insert_one({**violation_doc})
    except DuplicateKeyError:
        existing_viol = await db.exam_violations.find_one(
            {"sessionId": session_id, "eventId": payload.eventId}, {"_id": 0}
        )
        latest_sess = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
        return {
            "recorded": False,
            "duplicate": True,
            "terminated": (latest_sess or {}).get("status") == "TERMINATED",
            "violationCount": (latest_sess or {}).get("violationCount", 0),
            "maxViolations": max_violations,
            "violation": existing_viol,
            "session": latest_sess,
        }

    # Atomic increment of violationCount ONLY while session is IN_PROGRESS.
    updated_session = await db.exam_sessions.find_one_and_update(
        {"id": session_id, "status": "IN_PROGRESS"},
        {
            "$inc": {"violationCount": 1},
            "$set": {"lastActivityAt": server_now},
        },
        projection={"_id": 0},
        return_document=ReturnDocument.AFTER,
    )

    if updated_session is None:
        latest_sess = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
        await db.exam_violations.delete_one({"id": violation_doc["id"]})
        return {
            "recorded": False,
            "terminated": (latest_sess or {}).get("status") == "TERMINATED",
            "violationCount": (latest_sess or {}).get("violationCount", 0),
            "maxViolations": max_violations,
            "session": latest_sess,
        }

    new_count = int(updated_session.get("violationCount", 1))
    should_terminate = auto_terminate and new_count >= max_violations

    if should_terminate:
        reason = "Maximum allowed violations exceeded."
        terminated_session = await db.exam_sessions.find_one_and_update(
            {"id": session_id, "status": "IN_PROGRESS"},
            {
                "$set": {
                    "status": "TERMINATED",
                    "terminatedAt": server_now,
                    "terminationReason": reason,
                    "lastActivityAt": server_now,
                }
            },
            projection={"_id": 0},
            return_document=ReturnDocument.AFTER,
        )
        if terminated_session:
            updated_session = terminated_session
        viol_status = "TERMINATED"
        warning_msg = (
            f"Violation {new_count}/{max_violations}: Examination automatically terminated. {reason}"
        )
        await record_activity(
            current_user["name"],
            "student",
            f"Examination terminated ({new_count}/{max_violations} violations)",
            exam["title"],
            "system",
        )
    else:
        is_final_warning = warn_before and auto_terminate and new_count == max_violations - 1
        viol_status = "FINAL_WARNING" if is_final_warning else "WARNING"
        label = VIOLATION_LABELS.get(payload.violationType, "Rule violation")
        if is_final_warning:
            warning_msg = (
                f"Final Warning {new_count}/{max_violations}: {label} is not permitted during this examination. Next violation will terminate your examination."
            )
        else:
            warning_msg = (
                f"Warning {new_count}/{max_violations}: {label} is not permitted during this examination. Further violations may terminate your examination."
            )

    await db.exam_violations.update_one(
        {"id": violation_doc["id"]},
        {"$set": {"violationCount": new_count, "status": viol_status}},
    )
    violation_doc["violationCount"] = new_count
    violation_doc["status"] = viol_status

    return {
        "recorded": True,
        "terminated": updated_session.get("status") == "TERMINATED",
        "violationCount": new_count,
        "maxViolations": max_violations,
        "warningLevel": viol_status,
        "warningMessage": warning_msg,
        "violation": violation_doc,
        "session": {
            **updated_session,
            "remainingSeconds": compute_remaining_seconds(updated_session, exam),
        },
    }


@router.get("/exam-sessions/{session_id}/violations")
async def get_session_violations(
    session_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    session = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Examination session not found.")

    role = current_user.get("role")
    if role == "student" and session.get("studentId") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Unauthorized session access.")
    if role == "faculty":
        exam = await db.exams.find_one({"id": session["examId"]}, {"_id": 0})
        if not exam:
            raise HTTPException(status_code=404, detail="Examination not found.")
        verify_exam_ownership(exam, current_user)

    violations = (
        await db.exam_violations.find({"sessionId": session_id}, {"_id": 0})
        .sort("timestamp", -1)
        .to_list(length=500)
    )
    return {"session": session, "violations": violations}


@router.get("/teacher/exams/{exam_id}/violations")
async def get_exam_violations(
    exam_id: str,
    studentId: str | None = Query(default=None),
    violationType: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    query: dict[str, Any] = {"examId": exam_id}
    if studentId:
        query["studentId"] = studentId
    if violationType:
        query["violationType"] = violationType

    docs = (
        await db.exam_violations.find(query, {"_id": 0})
        .sort("timestamp", -1)
        .to_list(length=1000)
    )
    return docs


@router.get("/teacher/exams/{exam_id}/monitoring")
async def get_exam_monitoring(
    exam_id: str,
    studentSearch: str | None = Query(default=None),
    violationType: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    settings_doc = await get_or_create_settings(db, exam_id, current_user["name"])
    sessions = (
        await db.exam_sessions.find({"examId": exam_id}, {"_id": 0})
        .sort("lastActivityAt", -1)
        .to_list(length=1000)
    )
    violations = (
        await db.exam_violations.find({"examId": exam_id}, {"_id": 0})
        .sort("timestamp", -1)
        .to_list(length=2000)
    )
    submissions = (
        await db.submissions.find({"examId": exam_id}, {"_id": 0})
        .sort("submittedAt", -1)
        .to_list(length=1000)
    )

    viols_by_session: dict[str, list[dict[str, Any]]] = {}
    for v in violations:
        viols_by_session.setdefault(v["sessionId"], []).append(v)

    subs_by_student: dict[str, list[dict[str, Any]]] = {}
    for s in submissions:
        subs_by_student.setdefault(s["studentId"], []).append(s)

    rows = []
    search_q = (studentSearch or "").strip().lower()
    for sess in sessions:
        sid = sess["id"]
        st_id = sess["studentId"]
        sess_viols = viols_by_session.get(sid, [])
        types = sorted({v["violationType"] for v in sess_viols})
        last_viol_time = sess_viols[0]["timestamp"] if sess_viols else None

        if search_q and (
            search_q not in sess.get("studentName", "").lower()
            and search_q not in sess.get("studentGrNumber", "").lower()
            and search_q not in sess.get("studentEmail", "").lower()
        ):
            continue

        if violationType and violationType != "All" and violationType not in types:
            continue

        student_subs = subs_by_student.get(st_id, [])
        latest_sub = student_subs[0] if student_subs else None
        submission_status = (
            latest_sub["status"]
            if latest_sub
            else ("Submitted" if sess.get("status") == "SUBMITTED" else "No Submissions")
        )

        rows.append(
            {
                "sessionId": sid,
                "studentId": st_id,
                "studentName": sess.get("studentName", "Student"),
                "studentEmail": sess.get("studentEmail", ""),
                "studentGrNumber": sess.get("studentGrNumber", ""),
                "examId": exam_id,
                "examName": exam["title"],
                "sessionStatus": sess.get("status", "IN_PROGRESS"),
                "totalViolations": sess.get("violationCount", 0),
                "violationTypes": types,
                "lastViolationTime": last_viol_time,
                "submissionStatus": submission_status,
                "submissionsCount": len(student_subs),
                "terminationReason": sess.get("terminationReason"),
                "proctoringEnabled": sess.get("proctoringEnabled", settings_doc.get("antiCheatingEnabled", True)),
                "startedAt": sess.get("startedAt"),
                "terminatedAt": sess.get("terminatedAt"),
            }
        )

    return {
        "exam": exam,
        "settings": settings_doc,
        "students": rows,
        "violations": violations,
    }


@router.post("/exam-sessions/{session_id}/terminate")
async def terminate_exam_session(
    session_id: str,
    payload: TerminateSessionRequest,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    session = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Examination session not found.")

    exam = await db.exams.find_one({"id": session["examId"]}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    now = now_iso()
    updated = await db.exam_sessions.find_one_and_update(
        {"id": session_id},
        {
            "$set": {
                "status": "TERMINATED",
                "terminatedAt": now,
                "terminationReason": payload.reason.strip(),
                "lastActivityAt": now,
            }
        },
        projection={"_id": 0},
        return_document=ReturnDocument.AFTER,
    )

    await record_activity(
        current_user["name"],
        current_user["role"],
        f"Terminated exam session for {session.get('studentName')}",
        f"{exam['title']} ({payload.reason.strip()})",
        "system",
    )
    return {"session": updated}


@router.post("/exam-sessions/{session_id}/resume")
async def resume_exam_session(
    session_id: str,
    payload: ResumeSessionRequest,
    current_user: dict[str, Any] = Depends(require_roles("admin", "faculty")),
):
    db = get_db()
    session = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Examination session not found.")

    exam = await db.exams.find_one({"id": session["examId"]}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")
    verify_exam_ownership(exam, current_user)

    now = now_iso()
    set_fields: dict[str, Any] = {
        "status": "IN_PROGRESS",
        "terminatedAt": None,
        "terminationReason": None,
        "resumeAuthorizedBy": current_user["name"],
        "resumeAuthorizedAt": now,
        "lastActivityAt": now,
    }
    if payload.resetViolations:
        set_fields["violationCount"] = 0

    updated = await db.exam_sessions.find_one_and_update(
        {"id": session_id},
        {"$set": set_fields},
        projection={"_id": 0},
        return_document=ReturnDocument.AFTER,
    )

    await record_activity(
        current_user["name"],
        current_user["role"],
        f"Authorized exam resume for {session.get('studentName')}",
        exam["title"],
        "system",
    )
    return {"session": updated}


@router.post("/exam-sessions/{session_id}/protection")
async def toggle_session_protection(
    session_id: str,
    payload: SessionProtectionRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    session = await db.exam_sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Examination session not found.")

    exam = await db.exams.find_one({"id": session["examId"]}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found.")

    role = current_user.get("role")
    if role == "student":
        if session.get("studentId") != current_user["id"]:
            raise HTTPException(status_code=403, detail="Unauthorized session access.")
        settings_doc = await get_or_create_settings(db, exam["id"])
        if settings_doc.get("antiCheatingEnabled", True) and not payload.enabled:
            raise HTTPException(
                status_code=403,
                detail="Mandatory exam protection is enabled by your teacher and cannot be turned off.",
            )
        update_fields = {
            "proctoringEnabled": payload.enabled,
            "selfProctoringOptIn": payload.enabled,
            "lastActivityAt": now_iso(),
        }
    else:
        verify_exam_ownership(exam, current_user)
        update_fields = {
            "proctoringEnabled": payload.enabled,
            "lastActivityAt": now_iso(),
        }

    updated = await db.exam_sessions.find_one_and_update(
        {"id": session_id},
        {"$set": update_fields},
        projection={"_id": 0},
        return_document=ReturnDocument.AFTER,
    )
    return {"session": updated}
