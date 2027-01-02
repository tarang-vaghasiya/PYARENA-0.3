import type {
  ActivityLog,
  AdminProfile,
  AuthUser,
  CodingQuestion,
  FacultyMember,
  Language,
  Student,
  StudentGroup,
  Submission,
  TestCaseResult,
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
    const detail =
      typeof data === 'object' && data !== null && 'detail' in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`;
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
  title: string;
  message: string;
  stdout: string;
  stderr: string;
  runtimeMs: number;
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
  }) =>
    request<RunCodeResponse>('/submissions', {
      method: 'POST',
      body: JSON.stringify({ ...payload, mode: 'run' }),
    }),

  submitCode: (payload: { questionId: string; language: Language; code: string }) =>
    request<SubmitCodeResponse>('/submissions', {
      method: 'POST',
      body: JSON.stringify({ ...payload, mode: 'submit' }),
    }),
};
