import asyncio
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from ..database import get_db, record_activity
from ..schemas import SubmissionCreate
from ..security import get_current_user
from ..utils import now_iso

router = APIRouter(prefix="/submissions", tags=["Submissions"])

DIFFICULTY_POINTS = {
    "Easy": 60,
    "Medium": 100,
    "Hard": 150,
}


def _normalize_output(text: str) -> str:
    return "\n".join(line.rstrip() for line in text.strip().splitlines()).strip()


def _execute_python(code: str, stdin_data: str, timeout_sec: float = 2.0) -> dict[str, Any]:
    start = time.perf_counter()
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".py", delete=False, encoding="utf-8"
    ) as tmp:
        tmp.write(code)
        tmp_path = Path(tmp.name)

    try:
        proc = subprocess.run(
            [sys.executable, str(tmp_path)],
            input=stdin_data,
            text=True,
            capture_output=True,
            timeout=timeout_sec,
        )
        elapsed_ms = max(1, int((time.perf_counter() - start) * 1000))
        return {
            "timedOut": False,
            "returncode": proc.returncode,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "runtimeMs": elapsed_ms,
        }
    except subprocess.TimeoutExpired:
        return {
            "timedOut": True,
            "returncode": -1,
            "stdout": "",
            "stderr": "Time Limit Exceeded (2.0s limit)",
            "runtimeMs": int(timeout_sec * 1000),
        }
    finally:
        tmp_path.unlink(missing_ok=True)


def _execute_javascript(code: str, stdin_data: str, timeout_sec: float = 2.0) -> dict[str, Any] | None:
    node_bin = shutil.which("node")
    if not node_bin:
        return None
    start = time.perf_counter()
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".js", delete=False, encoding="utf-8"
    ) as tmp:
        tmp.write(code)
        tmp_path = Path(tmp.name)
    try:
        proc = subprocess.run(
            [node_bin, str(tmp_path)],
            input=stdin_data,
            text=True,
            capture_output=True,
            timeout=timeout_sec,
        )
        elapsed_ms = max(1, int((time.perf_counter() - start) * 1000))
        return {
            "timedOut": False,
            "returncode": proc.returncode,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "runtimeMs": elapsed_ms,
        }
    except subprocess.TimeoutExpired:
        return {
            "timedOut": True,
            "returncode": -1,
            "stdout": "",
            "stderr": "Time Limit Exceeded (2.0s limit)",
            "runtimeMs": int(timeout_sec * 1000),
        }
    finally:
        tmp_path.unlink(missing_ok=True)


async def _run_code(language: str, code: str, stdin_data: str) -> dict[str, Any] | None:
    if language == "Python":
        return await asyncio.to_thread(_execute_python, code, stdin_data)
    if language == "JavaScript":
        return await asyncio.to_thread(_execute_javascript, code, stdin_data)
    return None


@router.get("")
async def list_submissions(current_user: dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    query = (
        {"studentId": current_user["id"]}
        if current_user.get("role") == "student"
        else {}
    )
    docs = (
        await db.submissions.find(query, {"_id": 0})
        .sort("submittedAt", -1)
        .to_list(length=500)
    )
    return docs


@router.post("", status_code=status.HTTP_201_CREATED)
async def submit_or_run_code(
    payload: SubmissionCreate,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    question = await db.questions.find_one({"id": payload.questionId}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Coding question not found.")

    test_cases = question.get("testCases", [])
    total_cases = max(1, len(test_cases))

    # Run mode: execute against custom input or first sample case without saving submission
    if payload.mode == "run":
        stdin_input = (
            payload.customInput
            if payload.customInput is not None
            else (test_cases[0]["input"] if test_cases else question.get("sampleInput", ""))
        )
        exec_res = await _run_code(payload.language, payload.code, stdin_input)
        if exec_res is None:
            return {
                "mode": "run",
                "executed": False,
                "title": f"Preview ({payload.language})",
                "message": f"{payload.language} compiler/runtime is not available on this server. Python runs live!",
                "stdout": "",
                "stderr": "",
                "runtimeMs": 0,
            }
        return {
            "mode": "run",
            "executed": True,
            "title": (
                "Execution Timed Out"
                if exec_res["timedOut"]
                else "Runtime Error"
                if exec_res["returncode"] != 0
                else f"Live Execution ({payload.language})"
            ),
            "message": (
                "Your code was executed on the FastAPI backend."
                if exec_res["returncode"] == 0 and not exec_res["timedOut"]
                else "Your code finished with errors or timed out."
            ),
            "stdout": exec_res["stdout"],
            "stderr": exec_res["stderr"],
            "runtimeMs": exec_res["runtimeMs"],
            "returncode": exec_res["returncode"],
        }

    # Submit mode: evaluate test cases and persist submission in MongoDB
    passed_cases = 0
    total_runtime = 0
    final_status = "Accepted"
    detail_message = "All test cases passed!"
    output_preview = ""
    is_simulated = False

    if payload.language in ("Python", "JavaScript") and test_cases:
        probe = await _run_code(payload.language, payload.code, test_cases[0].get("input", ""))
        if probe is None:
            is_simulated = True
        else:
            for idx, tc in enumerate(test_cases):
                res = (
                    probe
                    if idx == 0
                    else await _run_code(payload.language, payload.code, tc.get("input", ""))
                )
                total_runtime += res["runtimeMs"]
                if res["timedOut"]:
                    final_status = "Time Limit Exceeded"
                    detail_message = f"Timed out on test case #{idx + 1}."
                    output_preview = res["stderr"]
                    break
                if res["returncode"] != 0:
                    final_status = "Runtime Error"
                    detail_message = f"Runtime error on test case #{idx + 1}."
                    output_preview = res["stderr"] or "Non-zero exit code"
                    break

                actual = _normalize_output(res["stdout"])
                expected = _normalize_output(tc.get("expectedOutput", ""))
                if actual == expected:
                    passed_cases += 1
                else:
                    final_status = "Wrong Answer"
                    detail_message = f"Output mismatch on test case #{idx + 1}."
                    output_preview = (
                        f"Test Case #{idx + 1}\n"
                        f"Expected:\n{expected}\n\n"
                        f"Your Output:\n{actual or '(empty)'}"
                    )
                    break

            if final_status == "Accepted":
                output_preview = f"Passed {passed_cases}/{total_cases} test cases."
    else:
        is_simulated = True

    if is_simulated:
        trimmed = payload.code.strip()
        passed_cases = total_cases if len(trimmed) >= 25 else 0
        final_status = "Accepted" if len(trimmed) >= 25 else "Wrong Answer"
        total_runtime = 35
        detail_message = (
            f"Recorded submission ({payload.language} sandbox not installed; length check applied)."
        )
        output_preview = detail_message

    avg_runtime = max(1, int(total_runtime / max(1, min(total_cases, passed_cases + 1))))

    submission_doc = {
        "id": f"sub-{int(time.time() * 1000)}",
        "studentId": current_user["id"],
        "studentName": current_user["name"],
        "grNumber": current_user.get("grNumber", ""),
        "questionId": question["id"],
        "questionTitle": question["title"],
        "language": payload.language,
        "status": final_status,
        "runtimeMs": avg_runtime,
        "memoryMb": 14.8,
        "passedTestCases": passed_cases,
        "totalTestCases": total_cases,
        "submittedAt": now_iso(),
        "code": payload.code,
        "isDemoSimulated": is_simulated,
    }
    await db.submissions.insert_one({**submission_doc})

    newly_solved = False
    if final_status == "Accepted" and current_user.get("role") == "student":
        solved_ids = set(current_user.get("solvedQuestionIds", []))
        if question["id"] not in solved_ids:
            newly_solved = True
            points = DIFFICULTY_POINTS.get(question.get("difficulty", "Easy"), 60)
            await db.users.update_one(
                {"id": current_user["id"]},
                {
                    "$addToSet": {"solvedQuestionIds": question["id"]},
                    "$inc": {"solvedCount": 1, "totalScore": points},
                },
            )

    await record_activity(
        current_user["name"],
        current_user["role"],
        f"Submitted {payload.language} solution ({final_status}) on",
        question["title"],
        "submission",
    )

    return {
        "submission": submission_doc,
        "newlySolved": newly_solved,
        "detailMessage": detail_message,
        "outputPreview": output_preview,
    }
