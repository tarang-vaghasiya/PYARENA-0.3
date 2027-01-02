import type {
  ActivityLog,
  AdminProfile,
  AuthUser,
  CodingQuestion,
  Exam,
  ExamMonitoringRow,
  ExamSession,
  ExamSettings,
  ExamViolation,
  FacultyMember,
  Language,
  Student,
  StudentGroup,
  Submission,
  TestCaseResult,
  ViolationType,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'pyarena_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'Cannot reach the PyArena backend server. Make sure FastAPI is running on port 8000.'
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (contentType.includes('text/html') || text.trimStart().startsWith('<')) {
        throw new Error(
          API_BASE
            ? `Backend at ${API_BASE} returned HTML instead of JSON (status ${response.status}). Check if your Render server is awake and healthy.`
            : 'Frontend API URL is not configured (received HTML instead of JSON). Set VITE_API_URL in Vercel to your Render backend URL and redeploy.'
        );
      }
      data = text;
    }
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    if (typeof data === 'object' && data !== null && 'detail' in data) {
      const rawDetail = (data as { detail: unknown }).detail;
      if (typeof rawDetail === 'string') {
        detail = rawDetail;
      } else if (
        typeof rawDetail === 'object' &&
        rawDetail !== null &&
        'message' in rawDetail
      ) {
        detail = String((rawDetail as { message: unknown }).message);
      }
    }
    throw new Error(detail);
  }

  return data as T;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface BootstrapResponse {
  students: Student[];
  faculty: FacultyMember[];
  admins: AdminProfile[];
  questions: CodingQuestion[];
  studentGroups: StudentGroup[];
  submissions: Submission[];
  activityLogs: ActivityLog[];
  solvedQuestionIds: string[];
  unlockedHints?: string[];
  exams?: Exam[];
}

export interface StartExamResponse {
  exam: Exam;
  session: ExamSession;
  settings: ExamSettings;
}

export interface ViolationReportResponse {
  recorded: boolean;
  ignored?: boolean;
  duplicate?: boolean;
  terminated: boolean;
  violationCount: number;
  maxViolations: number;
  warningLevel?: 'WARNING' | 'FINAL_WARNING' | 'TERMINATED';
  warningMessage?: string;
  violation?: ExamViolation;
  session?: ExamSession;
}

export interface ExamMonitoringResponse {
  exam: Exam;
  settings: ExamSettings;
  students: ExamMonitoringRow[];
  violations: ExamViolation[];
}

export interface UnlockHintResponse {
  questionId: string;
  hintIndex: number;
  content: string;
  cost: number;
  totalScore: number;
  unlockedHints: string[];
}

export interface RunCodeResponse {
  mode: 'run';
  executed: boolean;
  status?: Submission['status'] | 'Executed';
  title: string;
  message: string;
  stdout: string;
  stderr: string;
  runtimeMs: number;
  passedTestCases?: number;
  failedTestCases?: number;
  totalTestCases?: number;
  testResults?: TestCaseResult[];
  returncode?: number;
}

export interface SubmitCodeResponse {
  submission: Submission;
  newlySolved: boolean;
  pointsEarned?: number;
  totalScore?: number;
  detailMessage: string;
  outputPreview: string;
  failedTestCases?: number;
  testResults?: TestCaseResult[];
  aiStrikeCount?: number;
  aiStrikeLimit?: number;
  accountBlocked?: boolean;
  blockedReason?: string | null;
  aiWarning?: string | null;
}

export const api = {
  health: () =>
    request<{ status: string; database: string; dbName?: string; error?: string }>('/health'),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    grNumber?: string;
    department: string;
    semester: number;
  }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: AuthUser }>('/auth/me'),

  bootstrap: () => request<BootstrapResponse>('/bootstrap'),

  createStudent: (payload: Partial<Student> & { email?: string; password?: string }) =>
    request<Student>('/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStudent: (
    id: string,
    payload: Partial<Student> & { email?: string; password?: string }
  ) =>
    request<Student>(`/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteStudent: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/students/${id}`, {
      method: 'DELETE',
    }),

  unblockStudent: (id: string) =>
    request<Student>(`/students/${id}/unblock`, {
      method: 'POST',
    }),

  blockStudent: (id: string, reason?: string) =>
    request<Student>(
      `/students/${id}/block${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`,
      {
        method: 'POST',
      }
    ),

  createFaculty: (
    payload: Partial<FacultyMember> & { email?: string; password?: string }
  ) =>
    request<FacultyMember>('/faculty', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFaculty: (
    id: string,
    payload: Partial<FacultyMember> & { email?: string; password?: string }
  ) =>
    request<FacultyMember>(`/faculty/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteFaculty: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/faculty/${id}`, {
      method: 'DELETE',
    }),

  createQuestion: (payload: Partial<CodingQuestion>) =>
    request<CodingQuestion>('/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateQuestion: (id: string, payload: Partial<CodingQuestion>) =>
    request<CodingQuestion>(`/questions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  toggleQuestionStatus: (id: string) =>
    request<CodingQuestion>(`/questions/${id}/status`, {
      method: 'PATCH',
    }),

  deleteQuestion: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/questions/${id}`, {
      method: 'DELETE',
    }),

  unlockHint: (questionId: string, hintIndex: number) =>
    request<UnlockHintResponse>(`/questions/${questionId}/unlock-hint`, {
      method: 'POST',
      body: JSON.stringify({ hintIndex }),
    }),

  createGroup: (payload: Partial<StudentGroup>) =>
    request<StudentGroup>('/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGroup: (id: string, payload: Partial<StudentGroup>) =>
    request<StudentGroup>(`/groups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteGroup: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/groups/${id}`, {
      method: 'DELETE',
    }),

  runCode: (payload: {
    questionId: string;
    language: Language;
    code: string;
    customInput?: string;
    examId?: string;
    examSessionId?: string;
  }) =>
    request<RunCodeResponse>('/submissions', {
      method: 'POST',
      body: JSON.stringify({ ...payload, mode: 'run' }),
    }),

  submitCode: (payload: {
    questionId: string;
    language: Language;
    code: string;
    examId?: string;
    examSessionId?: string;
  }) =>
    request<SubmitCodeResponse>('/submissions', {
      method: 'POST',
      body: JSON.stringify({ ...payload, mode: 'submit' }),
    }),

  listExams: () => request<Exam[]>('/exams'),

  createExam: (payload: {
    title: string;
    description: string;
    questionIds: string[];
    durationMinutes: number;
    status: Exam['status'];
  }) =>
    request<Exam>('/exams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateExam: (
    examId: string,
    payload: Partial<{
      title: string;
      description: string;
      questionIds: string[];
      durationMinutes: number;
      status: Exam['status'];
    }>
  ) =>
    request<Exam>(`/exams/${examId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteExam: (examId: string) =>
    request<{ deleted: boolean; id: string }>(`/exams/${examId}`, {
      method: 'DELETE',
    }),

  updateExamSettings: (examId: string, payload: Partial<ExamSettings>) =>
    request<ExamSettings>(`/teacher/exams/${examId}/settings`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getExamMonitoring: (
    examId: string,
    filters?: { studentSearch?: string; violationType?: string }
  ) => {
    const params = new URLSearchParams();
    if (filters?.studentSearch) params.set('studentSearch', filters.studentSearch);
    if (filters?.violationType && filters.violationType !== 'All') {
      params.set('violationType', filters.violationType);
    }
    const qs = params.toString();
    return request<ExamMonitoringResponse>(
      `/teacher/exams/${examId}/monitoring${qs ? `?${qs}` : ''}`
    );
  },

  getExamViolations: (examId: string) =>
    request<ExamViolation[]>(`/teacher/exams/${examId}/violations`),

  startExam: (examId: string) =>
    request<StartExamResponse>(`/exams/${examId}/start`, {
      method: 'POST',
    }),

  finishExam: (examId: string) =>
    request<{ session: ExamSession }>(`/exams/${examId}/finish`, {
      method: 'POST',
    }),

  reportViolation: (
    sessionId: string,
    payload: {
      violationType: ViolationType;
      questionId?: string;
      eventId: string;
      metadata?: Record<string, string | number | boolean>;
    }
  ) =>
    request<ViolationReportResponse>(`/exam-sessions/${sessionId}/violations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSessionViolations: (sessionId: string) =>
    request<{ session: ExamSession; violations: ExamViolation[] }>(
      `/exam-sessions/${sessionId}/violations`
    ),

  terminateExamSession: (sessionId: string, reason: string) =>
    request<{ session: ExamSession }>(`/exam-sessions/${sessionId}/terminate`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  resumeExamSession: (sessionId: string, resetViolations = true) =>
    request<{ session: ExamSession }>(`/exam-sessions/${sessionId}/resume`, {
      method: 'POST',
      body: JSON.stringify({ resetViolations }),
    }),

  toggleSessionProtection: (sessionId: string, enabled: boolean) =>
    request<{ session: ExamSession }>(`/exam-sessions/${sessionId}/protection`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
};
