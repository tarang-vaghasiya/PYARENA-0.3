import ast
import asyncio
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import ReturnDocument
from ..ai_detector import (
    AI_STRIKE_SCORE_MIN,
    AI_STRIKE_THRESHOLD,
    analyze_code_for_ai_signals,
)
from ..config import settings
from ..database import get_db, record_activity
from ..leetcode_harness import prepare_python_code
from ..schemas import SubmissionCreate
from ..security import get_current_user
from ..utils import now_iso

router = APIRouter(prefix="/submissions", tags=["Submissions"])

DIFFICULTY_POINTS = {
    "Easy": 60,
    "Medium": 100,
    "Hard": 150,
}

JUDGE0_LANGUAGE_IDS = {
    "Python": int(os.getenv("JUDGE0_PYTHON_LANGUAGE_ID", "71")),
    "JavaScript": int(os.getenv("JUDGE0_JAVASCRIPT_LANGUAGE_ID", "63")),
    "C": int(os.getenv("JUDGE0_C_LANGUAGE_ID", "50")),
    "C++": int(os.getenv("JUDGE0_CPP_LANGUAGE_ID", "54")),
}


def _is_hardcoded_python_print(code: str) -> bool:
    """Detect trivial hardcoded print(...) answers that never read any stdin input."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return False
    reads_stdin = False
    for node in ast.walk(tree):
        if isinstance(node, ast.Name) and node.id in ("input", "stdin", "open", "fileinput"):
            reads_stdin = True
            break
        if isinstance(node, ast.Attribute) and node.attr in ("stdin", "read", "readline", "readlines"):
            reads_stdin = True
            break
    return not reads_stdin
def _normalize_output(text: str | None) -> str:
    return " ".join((text or "").replace("\r\n", "\n").replace("\r", "\n").split())


def _judge0_headers() -> dict[str, str]:
    headers = {"Content-Type": "application/json"}
    if settings.JUDGE0_API_KEY:
        headers["X-RapidAPI-Key"] = settings.JUDGE0_API_KEY
    if settings.JUDGE0_API_HOST:
        headers["X-RapidAPI-Host"] = settings.JUDGE0_API_HOST
    return headers


def _map_judge0_status(result: dict[str, Any]) -> str:
    desc = ((result.get("status") or {}).get("description") or "").lower()
    status_id = (result.get("status") or {}).get("id")
    if status_id == 3 or desc == "accepted":
        return "Accepted"
    if status_id == 4 or desc == "wrong answer":
        return "Wrong Answer"
    if status_id == 5 or "time limit exceeded" in desc:
        return "Time Limit Exceeded"
    if status_id == 6 or "compilation error" in desc:
        return "Compilation Error"
    if status_id == 13 or "memory limit exceeded" in desc or "out of memory" in desc:
        return "Memory Limit Exceeded"
    if status_id in range(7, 13) or "runtime error" in desc:
        return "Runtime Error"
    return "Execution Error"


async def _submit_to_judge0(
    client: httpx.AsyncClient,
    code: str,
    language_id: int,
    stdin_data: str,
) -> dict[str, Any]:
    payload = {
        "source_code": code,
        "language_id": language_id,
        "stdin": stdin_data,
        "cpu_time_limit": settings.CPU_TIME_LIMIT,
        "wall_time_limit": settings.WALL_TIME_LIMIT,
        "memory_limit": settings.MEMORY_LIMIT_KB,
    }
    response = await client.post(
        f"{settings.JUDGE0_BASE_URL}/submissions",
        params={"base64_encoded": "false", "wait": "false"},
        headers=_judge0_headers(),
        json=payload,
    )
    response.raise_for_status()
    created = response.json()

    token = created.get("token")
    if not token:
        if isinstance(created, dict) and created.get("status"):
            return created
        raise RuntimeError("Judge0 did not return a submission token.")

    for _ in range(50):
        await asyncio.sleep(0.4)
        res_resp = await client.get(
            f"{settings.JUDGE0_BASE_URL}/submissions/{token}",
            params={"base64_encoded": "false"},
            headers=_judge0_headers(),
        )
        res_resp.raise_for_status()
        result = res_resp.json()
        status_id = (result.get("status") or {}).get("id")
        if status_id not in (1, 2):
            return result

    raise TimeoutError("Judge0 queue timed out.")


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


async def _run_local_fallback(language: str, code: str, stdin_data: str) -> dict[str, Any] | None:
    if language == "Python":
        return await asyncio.to_thread(_execute_python, code, stdin_data)
    if language == "JavaScript":
        return await asyncio.to_thread(_execute_javascript, code, stdin_data)
    return None


async def _evaluate_case(
    client: httpx.AsyncClient | None,
    language: str,
    code: str,
    stdin_data: str,
) -> dict[str, Any]:
    """Run one test case via Judge0 CE, falling back to local runner for Python/JS if offline."""
    if client is not None and language in JUDGE0_LANGUAGE_IDS:
        try:
            jr = await _submit_to_judge0(
                client, code, JUDGE0_LANGUAGE_IDS[language], stdin_data
            )
            return {
                "engine": "judge0",
                "status": _map_judge0_status(jr),
                "stdout": jr.get("stdout") or "",
                "stderr": jr.get("stderr") or "",
                "compileOutput": jr.get("compile_output") or "",
                "runtimeMs": max(1, int(round(float(jr.get("time") or 0) * 1000))),
                "memoryMb": round(int(jr.get("memory") or 0) / 1024, 1) or 14.8,
            }
        except Exception:
            pass

    if settings.ALLOW_LOCAL_FALLBACK:
        local_res = await _run_local_fallback(language, code, stdin_data)
        if local_res is not None:
            if local_res["timedOut"]:
                local_status = "Time Limit Exceeded"
            elif local_res["returncode"] != 0:
                local_status = "Runtime Error"
            else:
                local_status = "Accepted"
            return {
                "engine": "local",
                "status": local_status,
                "stdout": local_res["stdout"],
                "stderr": local_res["stderr"],
                "compileOutput": "",
                "runtimeMs": local_res["runtimeMs"],
                "memoryMb": 14.8,
            }

    return {
        "engine": "unavailable",
        "status": "Execution Error",
        "stdout": "",
        "stderr": f"Judge0 sandbox could not be reached for {language}.",
        "compileOutput": "",
        "runtimeMs": 0,
        "memoryMb": 0.0,
    }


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
    if not payload.code.strip():
        raise HTTPException(status_code=400, detail="Write some code before submitting.")

    db = get_db()
    question = await db.questions.find_one({"id": payload.questionId}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Coding question not found.")

    exam_session: dict[str, Any] | None = None
    if payload.examSessionId or payload.examId:
        if payload.examSessionId:
            exam_session = await db.exam_sessions.find_one(
                {"id": payload.examSessionId}, {"_id": 0}
            )
        elif payload.examId:
            exam_session = await db.exam_sessions.find_one(
                {"studentId": current_user["id"], "examId": payload.examId}, {"_id": 0}
            )
        if not exam_session:
            raise HTTPException(
                status_code=404, detail="Examination session not found."
            )
        if exam_session.get("studentId") != current_user["id"]:
            raise HTTPException(
                status_code=403, detail="Unauthorized examination session."
            )
        if exam_session.get("status") == "TERMINATED":
            raise HTTPException(
                status_code=403,
                detail="Examination has been terminated. Submissions are disabled.",
            )
        if exam_session.get("status") == "SUBMITTED":
            raise HTTPException(
                status_code=403,
                detail="Examination has already been submitted.",
            )
        if exam_session.get("status") != "IN_PROGRESS":
            raise HTTPException(
                status_code=403, detail="Examination session is not active."
            )

        from .exams import compute_remaining_seconds

        exam_doc = await db.exams.find_one({"id": exam_session["examId"]}, {"_id": 0})
        if exam_doc and compute_remaining_seconds(exam_session, exam_doc) <= 0:
            await db.exam_sessions.update_one(
                {"id": exam_session["id"]},
                {"$set": {"status": "SUBMITTED", "submittedAt": now_iso()}},
            )
            raise HTTPException(
                status_code=403,
                detail="Examination time has expired. No further submissions are accepted.",
            )

    test_cases = question.get("testCases", [])
    total_cases = max(1, len(test_cases))
    timeout = httpx.Timeout(20.0, connect=8.0)

    exec_code = payload.code
    used_leetcode = False
    if payload.language == "Python":
        exec_code, used_leetcode = prepare_python_code(question["id"], payload.code)

    # Run mode: execute against custom input OR all public sample test cases without saving submission
    if payload.mode == "run":
        if payload.customInput is not None:
            async with httpx.AsyncClient(timeout=timeout) as client:
                res = await _evaluate_case(
                    client, payload.language, exec_code, payload.customInput
                )
            if res["engine"] == "unavailable":
                return {
                    "mode": "run",
                    "executed": False,
                    "status": "Execution Error",
                    "title": f"Sandbox Unavailable ({payload.language})",
                    "message": res["stderr"],
                    "stdout": "",
                    "stderr": res["stderr"],
                    "runtimeMs": 0,
                }
            combined_err = "\n".join(
                part
                for part in (res["compileOutput"].strip(), res["stderr"].strip())
                if part
            )
            ok = res["status"] == "Accepted"
            return {
                "mode": "run",
                "executed": True,
                "status": "Executed" if ok else res["status"],
                "title": "Custom Input Output" if ok else f"{res['status']}",
                "message": (
                    f"Executed custom input in {res['runtimeMs']} ms."
                    if ok
                    else f"Finished with {res['status']}."
                ),
                "stdout": res["stdout"],
                "stderr": combined_err,
                "runtimeMs": res["runtimeMs"],
                "returncode": 0 if ok else 1,
            }

        # Evaluate all public sample test cases
        public_cases = [tc for tc in test_cases if not tc.get("isHidden")] or test_cases[:2]
        sample_passed = 0
        sample_failed = 0
        sample_runtime = 0
        sample_status = "Accepted"
        sample_results: list[dict[str, Any]] = []
        sample_err_msg = ""

        async with httpx.AsyncClient(timeout=timeout) as client:
            for idx, tc in enumerate(public_cases):
                res = await _evaluate_case(
                    client, payload.language, exec_code, tc.get("input", "")
                )
                if res["engine"] == "unavailable":
                    return {
                        "mode": "run",
                        "executed": False,
                        "status": "Execution Error",
                        "title": f"Sandbox Unavailable ({payload.language})",
                        "message": res["stderr"],
                        "stdout": "",
                        "stderr": res["stderr"],
                        "runtimeMs": 0,
                    }

                sample_runtime += res["runtimeMs"]
                if res["status"] in (
                    "Compilation Error",
                    "Time Limit Exceeded",
                    "Memory Limit Exceeded",
                    "Runtime Error",
                    "Execution Error",
                ):
                    sample_failed += 1
                    if sample_status == "Accepted":
                        sample_status = res["status"]
                        sample_err_msg = res["compileOutput"] or res["stderr"] or res["status"]
                    sample_results.append(
                        {
                            "caseNumber": idx + 1,
                            "isHidden": False,
                            "status": res["status"],
                            "runtimeMs": res["runtimeMs"],
                            "memoryMb": res["memoryMb"],
                            "input": tc.get("input", ""),
                            "error": res["compileOutput"] or res["stderr"] or res["status"],
                        }
                    )
                    if res["status"] == "Compilation Error":
                        break
                    continue

                actual = _normalize_output(res["stdout"])
                expected = _normalize_output(tc.get("expectedOutput", ""))
                if actual == expected:
                    sample_passed += 1
                    case_st = "Accepted"
                else:
                    sample_failed += 1
                    if sample_status == "Accepted":
                        sample_status = "Wrong Answer"
                    case_st = "Wrong Answer"
                sample_results.append(
                    {
                        "caseNumber": idx + 1,
                        "isHidden": False,
                        "status": case_st,
                        "runtimeMs": res["runtimeMs"],
                        "memoryMb": res["memoryMb"],
                        "input": tc.get("input", ""),
                        "expectedOutput": tc.get("expectedOutput", ""),
                        "actualOutput": res["stdout"],
                    }
                )

        avg_ms = max(1, int(sample_runtime / max(1, len(sample_results))))
        return {
            "mode": "run",
            "executed": True,
            "status": sample_status,
            "title": (
                "Sample Test Cases Passed"
                if sample_status == "Accepted"
                else sample_status
            ),
            "message": (
                f"Passed {sample_passed}/{len(public_cases)} sample test cases. Click Submit to evaluate all hidden cases."
                if sample_status == "Accepted"
                else sample_err_msg or f"Passed {sample_passed}/{len(public_cases)} sample test cases."
            ),
            "stdout": sample_results[0].get("actualOutput", "") if sample_results else "",
            "stderr": sample_err_msg,
            "runtimeMs": avg_ms,
            "passedTestCases": sample_passed,
            "failedTestCases": sample_failed,
            "totalTestCases": len(public_cases),
            "testResults": sample_results,
            "returncode": 0 if sample_status == "Accepted" else 1,
        }

    # Submit mode: evaluate ALL test cases via Judge0 (or optional local fallback) and persist in MongoDB
    passed_cases = 0
    failed_cases = 0
    total_runtime = 0
    max_memory = 0.0
    final_status = "Accepted"
    detail_message = "All test cases passed!"
    output_preview = ""
    any_unavailable = False
    is_student = current_user.get("role") == "student"
    test_results: list[dict[str, Any]] = []

    async with httpx.AsyncClient(timeout=timeout) as client:
        for idx, tc in enumerate(test_cases):
            is_hidden = bool(tc.get("isHidden"))
            res = await _evaluate_case(
                client, payload.language, exec_code, tc.get("input", "")
            )
            if res["engine"] == "unavailable":
                any_unavailable = True
                if final_status == "Accepted":
                    final_status = "Execution Error"
                    detail_message = res["stderr"]
                    output_preview = res["stderr"]
                failed_cases += 1
                test_results.append(
                    {
                        "caseNumber": idx + 1,
                        "isHidden": is_hidden,
                        "status": "Execution Error",
                        "runtimeMs": 0,
                        "memoryMb": 0.0,
                    }
                )
                break

            total_runtime += res["runtimeMs"]
            max_memory = max(max_memory, res["memoryMb"])

            if res["status"] in (
                "Compilation Error",
                "Time Limit Exceeded",
                "Memory Limit Exceeded",
                "Runtime Error",
                "Execution Error",
            ):
                failed_cases += 1
                if final_status == "Accepted":
                    final_status = res["status"]
                    detail_message = f"{res['status']} on test case #{idx + 1}."
                    if is_hidden and is_student:
                        output_preview = f"{res['status']} on hidden test case #{idx + 1}."
                    else:
                        output_preview = (
                            res["compileOutput"] or res["stderr"] or detail_message
                        )
                case_entry: dict[str, Any] = {
                    "caseNumber": idx + 1,
                    "isHidden": is_hidden,
                    "status": res["status"],
                    "runtimeMs": res["runtimeMs"],
                    "memoryMb": res["memoryMb"],
                }
                if not (is_hidden and is_student):
                    case_entry["input"] = tc.get("input", "")
                    case_entry["error"] = (
                        res["compileOutput"] or res["stderr"] or res["status"]
                    )
                test_results.append(case_entry)
                if res["status"] == "Compilation Error":
                    failed_cases += max(0, len(test_cases) - (idx + 1))
                    break
                continue

            actual = _normalize_output(res["stdout"])
            expected = _normalize_output(tc.get("expectedOutput", ""))
            if actual == expected:
                passed_cases += 1
                case_entry = {
                    "caseNumber": idx + 1,
                    "isHidden": is_hidden,
                    "status": "Accepted",
                    "runtimeMs": res["runtimeMs"],
                    "memoryMb": res["memoryMb"],
                }
                if not (is_hidden and is_student):
                    case_entry["input"] = tc.get("input", "")
                    case_entry["expectedOutput"] = tc.get("expectedOutput", "")
                    case_entry["actualOutput"] = res["stdout"]
                test_results.append(case_entry)
            else:
                failed_cases += 1
                if final_status == "Accepted":
                    final_status = "Wrong Answer"
                    if is_hidden and is_student:
                        detail_message = f"Wrong Answer on hidden test case #{idx + 1}."
                        output_preview = (
                            f"Hidden Test Case #{idx + 1} did not match the expected output. "
                            "Hidden inputs and expected outputs are kept confidential."
                        )
                    else:
                        detail_message = f"Output mismatch on test case #{idx + 1}."
                        output_preview = (
                            f"Test Case #{idx + 1}\n"
                            f"Input:\n{tc.get('input', '') or '(empty)'}\n\n"
                            f"Expected:\n{expected}\n\n"
                            f"Your Output:\n{actual or '(empty)'}"
                        )
                case_entry = {
                    "caseNumber": idx + 1,
                    "isHidden": is_hidden,
                    "status": "Wrong Answer",
                    "runtimeMs": res["runtimeMs"],
                    "memoryMb": res["memoryMb"],
                }
                if not (is_hidden and is_student):
                    case_entry["input"] = tc.get("input", "")
                    case_entry["expectedOutput"] = tc.get("expectedOutput", "")
                    case_entry["actualOutput"] = res["stdout"]
                test_results.append(case_entry)

    if final_status == "Accepted":
        has_stdin_inputs = any((tc.get("input") or "").strip() for tc in test_cases)
        unique_outputs = {
            _normalize_output(tc.get("expectedOutput", "")) for tc in test_cases
        }
        if (
            payload.language == "Python"
            and not used_leetcode
            and has_stdin_inputs
            and len(unique_outputs) <= 1
            and _is_hardcoded_python_print(payload.code)
        ):
            final_status = "Wrong Answer"
            passed_cases = 0
            failed_cases = total_cases
            detail_message = (
                "Hardcoded output detected. Your program must read input from stdin and compute the answer."
            )
            output_preview = detail_message
        else:
            output_preview = f"Passed {passed_cases}/{total_cases} test cases."

    evaluated_count = max(1, len(test_results))
    avg_runtime = max(1, int(total_runtime / evaluated_count)) if total_runtime > 0 else 0
    max_memory = round(max_memory, 1) if max_memory > 0 else 14.8

    ai_res = analyze_code_for_ai_signals(payload.code, payload.language)
    is_ai_strike = bool(is_student and ai_res["score"] >= AI_STRIKE_SCORE_MIN)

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
        "memoryMb": max_memory,
        "passedTestCases": passed_cases,
        "failedTestCases": failed_cases,
        "totalTestCases": total_cases,
        "submittedAt": now_iso(),
        "code": payload.code,
        "isDemoSimulated": any_unavailable,
        "examId": exam_session["examId"] if exam_session else payload.examId,
        "examSessionId": exam_session["id"] if exam_session else None,
        "aiCheck": {
            "score": ai_res["score"],
            "level": ai_res["level"],
            "signals": ai_res["signals"],
            "countedAsStrike": is_ai_strike,
        },
    }
    await db.submissions.insert_one({**submission_doc})

    ai_strike_count = int(current_user.get("aiStrikeCount", 0))
    account_blocked = False
    blocked_reason: str | None = None
    ai_warning: str | None = None

    if is_ai_strike:
        updated_stu = await db.users.find_one_and_update(
            {"id": current_user["id"]},
            {
                "$inc": {"aiStrikeCount": 1},
                "$set": {
                    "lastAiStrikeAt": now_iso(),
                    "lastAiSignalScore": ai_res["score"],
                    "lastAiSignals": ai_res["signals"],
                },
            },
            return_document=ReturnDocument.AFTER,
            projection={"_id": 0, "aiStrikeCount": 1},
        )
        ai_strike_count = int((updated_stu or {}).get("aiStrikeCount", ai_strike_count + 1))
        if ai_strike_count >= AI_STRIKE_THRESHOLD:
            account_blocked = True
            blocked_reason = (
                f"Automatically blocked after {ai_strike_count} AI-flagged submissions."
            )
            await db.users.update_one(
                {"id": current_user["id"]},
                {
                    "$set": {
                        "status": "Blocked",
                        "blockedReason": blocked_reason,
                        "blockedAt": now_iso(),
                    }
                },
            )
            ai_warning = (
                f"Account Blocked ({ai_strike_count}/{AI_STRIKE_THRESHOLD} AI strikes): "
                "Your account has been automatically blocked due to repeated AI-generated submissions. "
                "Contact Faculty or Admin to unblock."
            )
            await record_activity(
                current_user["name"],
                "student",
                f"Auto-blocked after {ai_strike_count}/{AI_STRIKE_THRESHOLD} AI strikes on",
                question["title"],
                "student",
            )
        else:
            remaining = AI_STRIKE_THRESHOLD - ai_strike_count
            ai_warning = (
                f"AI Usage Warning ({ai_strike_count}/{AI_STRIKE_THRESHOLD}): "
                f"AI-style code detected on this submission. {remaining} more flagged submission(s) "
                "will automatically block your account."
            )
            await record_activity(
                current_user["name"],
                "student",
                f"AI strike {ai_strike_count}/{AI_STRIKE_THRESHOLD} recorded on",
                question["title"],
                "submission",
            )

    if exam_session is not None:
        # Re-check session is still active right before updating exam session progress
        still_active = await db.exam_sessions.find_one(
            {"id": exam_session["id"], "status": "IN_PROGRESS"}, {"_id": 0, "id": 1}
        )
        if still_active:
            session_update: dict[str, Any] = {
                "$set": {
                    "latestSubmissionId": submission_doc["id"],
                    "lastActivityAt": now_iso(),
                }
            }
            if final_status == "Accepted":
                session_update["$addToSet"] = {"solvedQuestionIds": question["id"]}
            await db.exam_sessions.update_one({"id": exam_session["id"]}, session_update)

    newly_solved = False
    points_earned = 0
    current_score = int(current_user.get("totalScore", 0))
    if final_status == "Accepted" and current_user.get("role") == "student":
        solved_ids = set(current_user.get("solvedQuestionIds", []))
        if question["id"] not in solved_ids:
            newly_solved = True
            points_earned = DIFFICULTY_POINTS.get(question.get("difficulty", "Easy"), 60)
            await db.users.update_one(
                {"id": current_user["id"]},
                {
                    "$addToSet": {"solvedQuestionIds": question["id"]},
                    "$inc": {"solvedCount": 1, "totalScore": points_earned},
                },
            )
            current_score += points_earned
            detail_message = f"All test cases passed! You earned +{points_earned} Arena Points."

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
        "pointsEarned": points_earned,
        "totalScore": current_score,
        "detailMessage": detail_message,
        "outputPreview": output_preview,
        "failedTestCases": failed_cases,
        "testResults": test_results,
        "aiStrikeCount": ai_strike_count,
        "aiStrikeLimit": AI_STRIKE_THRESHOLD,
        "accountBlocked": account_blocked,
        "blockedReason": blocked_reason,
        "aiWarning": ai_warning,
    }
