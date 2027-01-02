import re
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

RoleType = Literal["admin", "faculty", "student"]
DifficultyType = Literal["Easy", "Medium", "Hard"]
QuestionStatusType = Literal["Published", "Archived"]
LanguageType = Literal["Python", "JavaScript", "C", "C++"]
RecordStatusType = Literal["Active", "Inactive", "Blocked"]
ExamStatusType = Literal["Draft", "Published", "Closed"]
ViolationType = Literal[
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "COPY_ATTEMPT",
    "PASTE_ATTEMPT",
    "CUT_ATTEMPT",
    "RESTRICTED_SHORTCUT",
]


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    grNumber: Optional[str] = Field(default=None, max_length=32)
    department: str = Field(default="Computer Engineering", max_length=100)
    semester: int = Field(default=1, ge=1, le=8)

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = " ".join(v.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_strong_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must include at least one uppercase letter (A-Z).")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must include at least one lowercase letter (a-z).")
        if not re.search(r"\d", v):
            raise ValueError("Password must include at least one number (0-9).")
        if not re.search(r"[^A-Za-z0-9]", v):
            raise ValueError("Password must include at least one special character (e.g. @, #, !, $).")
        return v


class UnlockHintRequest(BaseModel):
    hintIndex: int = Field(..., ge=0, le=2)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class StudentCreate(BaseModel):
    grNumber: Optional[str] = Field(default=None, max_length=32)
    name: str = Field(..., min_length=2, max_length=100)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    department: str = Field(default="Computer Engineering", max_length=100)
    semester: int = Field(default=1, ge=1, le=8)
    solvedCount: int = Field(default=0, ge=0)
    totalScore: int = Field(default=0, ge=0)
    streakDays: int = Field(default=0, ge=0)
    status: RecordStatusType = "Active"


class StudentUpdate(BaseModel):
    grNumber: Optional[str] = None
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    department: Optional[str] = None
    semester: Optional[int] = Field(default=None, ge=1, le=8)
    solvedCount: Optional[int] = Field(default=None, ge=0)
    totalScore: Optional[int] = Field(default=None, ge=0)
    streakDays: Optional[int] = Field(default=None, ge=0)
    status: Optional[RecordStatusType] = None


class FacultyCreate(BaseModel):
    grNumber: Optional[str] = Field(default=None, max_length=32)
    name: str = Field(..., min_length=2, max_length=100)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    department: str = Field(default="Computer Engineering", max_length=100)
    designation: str = Field(default="Assistant Professor", max_length=100)
    specialization: str = Field(default="Data Structures & Algorithms", max_length=150)
    questionsCreated: int = Field(default=0, ge=0)
    status: RecordStatusType = "Active"


class FacultyUpdate(BaseModel):
    grNumber: Optional[str] = None
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)
    department: Optional[str] = None
    designation: Optional[str] = None
    specialization: Optional[str] = None
    questionsCreated: Optional[int] = Field(default=None, ge=0)
    status: Optional[RecordStatusType] = None


class ExampleCaseModel(BaseModel):
    input: str
    output: str
    explanation: Optional[str] = None


class TestCaseModel(BaseModel):
    id: str
    input: str
    expectedOutput: str
    explanation: Optional[str] = None
    isHidden: Optional[bool] = False


class QuestionCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    difficulty: DifficultyType = "Easy"
    topic: str = "Arrays"
    topics: list[str] = Field(default_factory=lambda: ["Arrays"])
    description: str = Field(..., min_length=2)
    examples: list[ExampleCaseModel] = Field(default_factory=list)
    constraints: list[str] = Field(default_factory=list)
    sampleInput: str = ""
    sampleOutput: str = ""
    testCases: list[TestCaseModel] = Field(default_factory=list)
    starterCode: dict[str, str] = Field(default_factory=dict)
    hints: Optional[list[str]] = None
    status: QuestionStatusType = "Published"
    createdBy: Optional[str] = None


class QuestionUpdate(BaseModel):
    title: Optional[str] = None
    difficulty: Optional[DifficultyType] = None
    topic: Optional[str] = None
    topics: Optional[list[str]] = None
    description: Optional[str] = None
    examples: Optional[list[ExampleCaseModel]] = None
    constraints: Optional[list[str]] = None
    sampleInput: Optional[str] = None
    sampleOutput: Optional[str] = None
    testCases: Optional[list[TestCaseModel]] = None
    starterCode: Optional[dict[str, str]] = None
    hints: Optional[list[str]] = None
    status: Optional[QuestionStatusType] = None


class GroupCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    code: str = Field(..., min_length=2, max_length=32)
    description: str = ""
    department: str = "All Departments"
    semester: int | Literal["Mixed"] = "Mixed"
    studentIds: list[str] = Field(default_factory=list)
    accent: Literal["orange", "mint", "yellow", "lilac"] = "mint"


class GroupUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    department: Optional[str] = None
    semester: Optional[int | Literal["Mixed"]] = None
    studentIds: Optional[list[str]] = None
    accent: Optional[Literal["orange", "mint", "yellow", "lilac"]] = None


class SubmissionCreate(BaseModel):
    questionId: str
    language: LanguageType
    code: str
    mode: Literal["run", "submit"] = "submit"
    customInput: Optional[str] = None
    examId: Optional[str] = None
    examSessionId: Optional[str] = None


class ExamCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(default="", max_length=1000)
    questionIds: list[str] = Field(..., min_length=1, max_length=30)
    durationMinutes: int = Field(default=60, ge=5, le=300)
    status: ExamStatusType = "Published"


class ExamUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=160)
    description: Optional[str] = Field(default=None, max_length=1000)
    questionIds: Optional[list[str]] = Field(default=None, min_length=1, max_length=30)
    durationMinutes: Optional[int] = Field(default=None, ge=5, le=300)
    status: Optional[ExamStatusType] = None


class ExamSettingsUpdate(BaseModel):
    antiCheatingEnabled: Optional[bool] = None
    tabSwitchDetection: Optional[bool] = None
    windowFocusDetection: Optional[bool] = None
    copyDetection: Optional[bool] = None
    pasteDetection: Optional[bool] = None
    shortcutDetection: Optional[bool] = None
    maxViolations: Optional[int] = Field(default=None, ge=1, le=20)
    warningBeforeTermination: Optional[bool] = None
    autoTerminate: Optional[bool] = None
    allowResume: Optional[bool] = None


class ViolationReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    violationType: ViolationType
    questionId: Optional[str] = Field(default=None, max_length=80)
    eventId: str = Field(..., min_length=4, max_length=120)
    metadata: Optional[dict[str, str | int | bool]] = None


class TerminateSessionRequest(BaseModel):
    reason: str = Field(
        default="Terminated by instructor.",
        min_length=3,
        max_length=300,
    )


class ResumeSessionRequest(BaseModel):
    resetViolations: bool = True


class SessionProtectionRequest(BaseModel):
    enabled: bool
