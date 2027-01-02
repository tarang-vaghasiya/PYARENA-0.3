const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'pyarena_token';

async function facultyRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/faculty-portal${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'Cannot reach the PyArena backend server. Make sure FastAPI is running on port 8000.'
    );
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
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

export interface FacultyOverview {
  facultyName: string;
  department: string;
  studentCount: number;
  publishedQuestions: number;
  archivedQuestions: number;
  groupCount: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  passRate: number;
  reviewedSubmissions: number;
  announcementCount: number;
  assignmentCount: number;
}

export interface FacultyStudentSummary {
  id: string;
  grNumber: string;
  name: string;
  email: string;
  department: string;
  semester: number;
  solvedCount: number;
  totalScore: number;
  streakDays: number;
  status: 'Active' | 'Inactive' | 'Blocked';
  aiStrikeCount?: number;
  blockedReason?: string;
  blockedAt?: string | null;
  joinedAt: string;
  groups: { id: string; name: string; code: string }[];
  totalSubmissions: number;
  acceptedSubmissions: number;
  passRate: number;
  lastSubmittedAt: string | null;
  preferredLanguage: string;
}

export interface FacultyAnalytics {
  totalSubmissions: number;
  totalQuestions: number;
  statusBreakdown: { status: string; count: number }[];
  byLanguage: { language: string; total: number; accepted: number; passRate: number }[];
  byDifficulty: {
    difficulty: string;
    questionCount: number;
    total: number;
    accepted: number;
    passRate: number;
  }[];
  byTopic: { topic: string; total: number; accepted: number; passRate: number }[];
  topStudents: {
    id: string;
    name: string;
    grNumber: string;
    department: string;
    solvedCount: number;
    totalScore: number;
    streakDays: number;
  }[];
}

export type ReviewStatus = 'Reviewed' | 'Needs Improvement' | 'Excellent';

export interface SubmissionFeedback {
  submissionId: string;
  studentId: string;
  studentName: string;
  questionId: string;
  questionTitle: string;
  score: number | null;
  reviewStatus: ReviewStatus;
  comment: string;
  reviewedBy: string;
  reviewedById: string;
  updatedAt: string;
}

export interface FacultyAnnouncement {
  id: string;
  title: string;
  message: string;
  groupId: string | null;
  groupName: string;
  priority: 'Normal' | 'Important';
  createdBy: string;
  createdById: string;
  createdAt: string;
}

export interface FacultyAssignment {
  id: string;
  title: string;
  questionId: string;
  questionTitle: string;
  questionDifficulty: string;
  groupId: string | null;
  groupName: string;
  dueDate: string | null;
  notes: string;
  createdBy: string;
  createdById: string;
  createdAt: string;
}

export type AiSignalLevel = 'Low' | 'Medium' | 'High' | 'No Data';

export interface AiFlaggedSample {
  submissionId: string;
  questionTitle: string;
  language: string;
  status: string;
  submittedAt: string;
  aiScore: number;
  aiLevel: AiSignalLevel;
  signals: string[];
}

export interface StudentProgressRow {
  id: string;
  grNumber: string;
  name: string;
  email: string;
  department: string;
  semester: number;
  status: 'Active' | 'Inactive' | 'Blocked';
  aiStrikeCount?: number;
  blockedReason?: string;
  blockedAt?: string | null;
  solvedCount: number;
  totalPublished: number;
  progressPct: number;
  totalScore: number;
  streakDays: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  passRate: number;
  lastSubmittedAt: string | null;
  groups: { id: string; name: string; code: string }[];
  difficultyBreakdown: {
    Easy: { solved: number; total: number };
    Medium: { solved: number; total: number };
    Hard: { solved: number; total: number };
  };
  aiCheck: {
    score: number;
    level: AiSignalLevel;
    flaggedSubmissions: number;
    signals: string[];
    flaggedSamples: AiFlaggedSample[];
  };
}

export interface AllStudentProgressResponse {
  totalPublishedQuestions: number;
  disclaimer: string;
  students: StudentProgressRow[];
}

export const facultyApi = {
  getOverview: () => facultyRequest<FacultyOverview>('/overview'),
  getStudents: () => facultyRequest<FacultyStudentSummary[]>('/students'),
  getAnalytics: () => facultyRequest<FacultyAnalytics>('/analytics'),

  listFeedback: () => facultyRequest<SubmissionFeedback[]>('/feedback'),
  getFeedback: (submissionId: string) =>
    facultyRequest<{ feedback: SubmissionFeedback | null }>(
      `/submissions/${submissionId}/feedback`
    ),
  saveFeedback: (
    submissionId: string,
    payload: { score: number | null; reviewStatus: ReviewStatus; comment: string }
  ) =>
    facultyRequest<{ feedback: SubmissionFeedback }>(
      `/submissions/${submissionId}/feedback`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  listAnnouncements: () => facultyRequest<FacultyAnnouncement[]>('/announcements'),
  createAnnouncement: (payload: {
    title: string;
    message: string;
    groupId?: string | null;
    priority: 'Normal' | 'Important';
  }) =>
    facultyRequest<FacultyAnnouncement>('/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAnnouncement: (id: string) =>
    facultyRequest<{ deleted: boolean; id: string }>(`/announcements/${id}`, {
      method: 'DELETE',
    }),

  listAssignments: () => facultyRequest<FacultyAssignment[]>('/assignments'),
  createAssignment: (payload: {
    title: string;
    questionId: string;
    groupId?: string | null;
    dueDate?: string | null;
    notes?: string;
  }) =>
    facultyRequest<FacultyAssignment>('/assignments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAssignment: (id: string) =>
    facultyRequest<{ deleted: boolean; id: string }>(`/assignments/${id}`, {
      method: 'DELETE',
    }),

  getStudentProgress: () =>
    facultyRequest<AllStudentProgressResponse>('/student-progress'),
};
