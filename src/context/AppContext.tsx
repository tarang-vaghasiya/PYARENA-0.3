import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  api,
  getStoredToken,
  setStoredToken,
  type RunCodeResponse,
  type SubmitCodeResponse,
  type UnlockHintResponse,
} from '../services/api';
import type {
  ActivityLog,
  AdminProfile,
  AuthUser,
  CodingQuestion,
  EditorSettings,
  Exam,
  ExamSettings,
  FacultyMember,
  Language,
  Role,
  Student,
  StudentGroup,
  Submission,
} from '../types';

export interface StudentPayload extends Omit<Student, 'id' | 'role' | 'joinedAt'> {
  email?: string;
  password?: string;
}

export interface FacultyPayload extends Omit<FacultyMember, 'id' | 'role'> {
  email?: string;
  password?: string;
}

interface AppContextValue {
  authUser: AuthUser | null;
  authLoading: boolean;
  dataLoading: boolean;
  apiError: string | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    grNumber?: string;
    department: string;
    semester: number;
  }) => Promise<AuthUser>;
  logout: () => void;
  refreshData: () => Promise<void>;

  currentRole: Role | null;
  setCurrentRole: (role: Role | null) => void;
  admins: AdminProfile[];
  activeAdminIndex: number;
  setActiveAdminIndex: (index: number) => void;
  activeFaculty: FacultyMember;
  activeStudent: Student;

  students: Student[];
  addStudent: (student: StudentPayload) => Promise<Student>;
  updateStudent: (id: string, updates: Partial<StudentPayload>) => Promise<Student>;
  deleteStudent: (id: string) => Promise<void>;
  unblockStudent: (id: string) => Promise<Student>;
  blockStudent: (id: string, reason?: string) => Promise<Student>;

  studentGroups: StudentGroup[];
  addStudentGroup: (group: Omit<StudentGroup, 'id' | 'createdAt'>) => Promise<StudentGroup>;
  updateStudentGroup: (
    id: string,
    updates: Partial<StudentGroup>,
    actorName?: string,
    actorRole?: Role
  ) => Promise<void>;
  deleteStudentGroup: (id: string, actorName?: string, actorRole?: Role) => Promise<void>;

  faculty: FacultyMember[];
  addFaculty: (member: FacultyPayload) => Promise<FacultyMember>;
  updateFaculty: (id: string, updates: Partial<FacultyPayload>) => Promise<FacultyMember>;
  deleteFaculty: (id: string) => Promise<void>;

  questions: CodingQuestion[];
  addQuestion: (
    question: Omit<CodingQuestion, 'id' | 'number' | 'slug' | 'createdAt' | 'acceptanceRate'>
  ) => Promise<CodingQuestion>;
  updateQuestion: (id: string, updates: Partial<CodingQuestion>) => Promise<CodingQuestion>;
  deleteQuestion: (id: string) => Promise<void>;
  toggleQuestionStatus: (id: string) => Promise<void>;
  unlockHint: (questionId: string, hintIndex: number) => Promise<UnlockHintResponse>;

  submissions: Submission[];
  runCode: (payload: {
    questionId: string;
    language: Language;
    code: string;
    customInput?: string;
    examId?: string;
    examSessionId?: string;
  }) => Promise<RunCodeResponse>;
  submitCode: (payload: {
    question: CodingQuestion;
    language: Language;
    code: string;
    examId?: string;
    examSessionId?: string;
  }) => Promise<SubmitCodeResponse>;

  exams: Exam[];
  createExam: (payload: {
    title: string;
    description: string;
    questionIds: string[];
    durationMinutes: number;
    status: Exam['status'];
  }) => Promise<Exam>;
  updateExam: (
    examId: string,
    payload: Partial<{
      title: string;
      description: string;
      questionIds: string[];
      durationMinutes: number;
      status: Exam['status'];
    }>
  ) => Promise<Exam>;
  deleteExam: (examId: string) => Promise<void>;
  updateExamSettings: (
    examId: string,
    payload: Partial<ExamSettings>
  ) => Promise<ExamSettings>;

  solvedQuestionIds: Set<string>;
  activityLogs: ActivityLog[];

  editorSettings: EditorSettings;
  updateEditorSettings: (updates: Partial<EditorSettings>) => void;
  resetDemoData: () => void;
}

const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  defaultLanguage: 'Python',
  fontSize: 14,
  tabSize: 4,
  wordWrap: true,
  minimap: false,
  theme: 'vs',
};

const EDITOR_SETTINGS_KEY = 'pyarena_editor_settings';

function loadEditorSettings(): EditorSettings {
  try {
    const raw = localStorage.getItem(EDITOR_SETTINGS_KEY);
    if (!raw) return DEFAULT_EDITOR_SETTINGS;
    return { ...DEFAULT_EDITOR_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_EDITOR_SETTINGS;
  }
}

const FALLBACK_ADMIN: AdminProfile = {
  id: 'adm-01',
  grNumber: 'ADM001',
  name: 'PyArena Admin',
  title: 'Arena Administrator',
  department: 'Central Coding Cell',
  role: 'Admin',
};

const FALLBACK_FACULTY: FacultyMember = {
  id: 'fac-01',
  grNumber: 'FAC101',
  name: 'Faculty Member',
  department: 'Computer Engineering',
  designation: 'Professor',
  specialization: 'Algorithms & Python',
  questionsCreated: 0,
  status: 'Active',
  role: 'Faculty',
};

const FALLBACK_STUDENT: Student = {
  id: 'stu-01',
  grNumber: 'GR2026001',
  name: 'Student',
  department: 'Computer Engineering',
  semester: 1,
  solvedCount: 0,
  totalScore: 0,
  streakDays: 0,
  status: 'Active',
  joinedAt: new Date().toISOString().slice(0, 10),
  role: 'Student',
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [activeAdminIndex, setActiveAdminIndex] = useState(0);
  const [admins, setAdmins] = useState<AdminProfile[]>([FALLBACK_ADMIN]);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentGroups, setStudentGroups] = useState<StudentGroup[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [questions, setQuestions] = useState<CodingQuestion[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [editorSettings, setEditorSettings] = useState<EditorSettings>(loadEditorSettings);

  const clearSessionState = useCallback(() => {
    setStoredToken(null);
    setAuthUser(null);
    setStudents([]);
    setFaculty([]);
    setAdmins([FALLBACK_ADMIN]);
    setQuestions([]);
    setStudentGroups([]);
    setSubmissions([]);
    setExams([]);
    setActivityLogs([]);
    setSolvedIds([]);
    setApiError(null);
  }, []);

  const loadBootstrap = useCallback(async () => {
    setDataLoading(true);
    setApiError(null);
    try {
      const data = await api.bootstrap();
      setStudents(data.students);
      setFaculty(data.faculty);
      setAdmins(data.admins.length > 0 ? data.admins : [FALLBACK_ADMIN]);
      setQuestions(data.questions);
      setStudentGroups(data.studentGroups);
      setSubmissions(data.submissions);
      setExams(data.exams ?? []);
      setActivityLogs(data.activityLogs);
      setSolvedIds(data.solvedQuestionIds);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to load data from server.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        setAuthLoading(false);
        return;
      }
      try {
        const { user } = await api.me();
        if (cancelled) return;
        setAuthUser(user);
        await loadBootstrap();
      } catch {
        if (!cancelled) {
          clearSessionState();
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }
    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, [clearSessionState, loadBootstrap]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    setAuthUser(res.user);
    await loadBootstrap();
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    grNumber?: string;
    department: string;
    semester: number;
  }): Promise<AuthUser> => {
    const res = await api.register(payload);
    setStoredToken(res.token);
    setAuthUser(res.user);
    await loadBootstrap();
    return res.user;
  };

  const logout = () => {
    clearSessionState();
  };

  const setCurrentRole = (role: Role | null) => {
    if (role === null) {
      logout();
    }
  };

  const activeFaculty: FacultyMember = useMemo(() => {
    if (authUser?.role === 'faculty') {
      const match = faculty.find((f) => f.id === authUser.id);
      if (match) return match;
      return {
        id: authUser.id,
        grNumber: authUser.grNumber,
        name: authUser.name,
        email: authUser.email,
        department: authUser.department,
        designation: authUser.designation ?? 'Faculty',
        specialization: authUser.specialization ?? 'Computer Science',
        questionsCreated: authUser.questionsCreated,
        status: authUser.status,
        role: 'Faculty',
      };
    }
    return faculty[0] ?? FALLBACK_FACULTY;
  }, [authUser, faculty]);

  const activeStudent: Student = useMemo(() => {
    if (authUser?.role === 'student') {
      const match = students.find((s) => s.id === authUser.id);
      if (match) return match;
      return {
        id: authUser.id,
        grNumber: authUser.grNumber,
        name: authUser.name,
        email: authUser.email,
        department: authUser.department,
        semester: authUser.semester ?? 1,
        solvedCount: authUser.solvedCount,
        totalScore: authUser.totalScore,
        streakDays: authUser.streakDays,
        status: authUser.status,
        joinedAt: authUser.joinedAt,
        role: 'Student',
      };
    }
    return students[0] ?? FALLBACK_STUDENT;
  }, [authUser, students]);

  const addStudent = async (studentData: StudentPayload): Promise<Student> => {
    const created = await api.createStudent(studentData);
    setStudents((prev) => [created, ...prev]);
    void loadBootstrap();
    return created;
  };

  const updateStudent = async (
    id: string,
    updates: Partial<StudentPayload>
  ): Promise<Student> => {
    const updated = await api.updateStudent(id, updates);
    setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  const deleteStudent = async (id: string): Promise<void> => {
    await api.deleteStudent(id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setStudentGroups((prev) =>
      prev.map((g) => ({
        ...g,
        studentIds: g.studentIds.filter((sid) => sid !== id),
      }))
    );
  };

  const unblockStudent = async (id: string): Promise<Student> => {
    const updated = await api.unblockStudent(id);
    setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  const blockStudent = async (id: string, reason?: string): Promise<Student> => {
    const updated = await api.blockStudent(id, reason);
    setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  const addStudentGroup = async (
    groupData: Omit<StudentGroup, 'id' | 'createdAt'>
  ): Promise<StudentGroup> => {
    const created = await api.createGroup(groupData);
    setStudentGroups((prev) => [created, ...prev]);
    return created;
  };

  const updateStudentGroup = async (
    id: string,
    updates: Partial<StudentGroup>
  ): Promise<void> => {
    const updated = await api.updateGroup(id, updates);
    setStudentGroups((prev) => prev.map((g) => (g.id === id ? updated : g)));
  };

  const deleteStudentGroup = async (id: string): Promise<void> => {
    await api.deleteGroup(id);
    setStudentGroups((prev) => prev.filter((g) => g.id !== id));
  };

  const addFaculty = async (memberData: FacultyPayload): Promise<FacultyMember> => {
    const created = await api.createFaculty(memberData);
    setFaculty((prev) => [created, ...prev]);
    return created;
  };

  const updateFaculty = async (
    id: string,
    updates: Partial<FacultyPayload>
  ): Promise<FacultyMember> => {
    const updated = await api.updateFaculty(id, updates);
    setFaculty((prev) => prev.map((f) => (f.id === id ? updated : f)));
    if (authUser?.id === id) {
      setAuthUser((prev) =>
        prev
          ? {
              ...prev,
              name: updated.name,
              department: updated.department,
              specialization: updated.specialization,
            }
          : prev
      );
    }
    return updated;
  };

  const deleteFaculty = async (id: string): Promise<void> => {
    await api.deleteFaculty(id);
    setFaculty((prev) => prev.filter((f) => f.id !== id));
  };

  const addQuestion = async (
    questionData: Omit<CodingQuestion, 'id' | 'number' | 'slug' | 'createdAt' | 'acceptanceRate'>
  ): Promise<CodingQuestion> => {
    const created = await api.createQuestion(questionData);
    setQuestions((prev) => [created, ...prev]);
    return created;
  };

  const updateQuestion = async (
    id: string,
    updates: Partial<CodingQuestion>
  ): Promise<CodingQuestion> => {
    const updated = await api.updateQuestion(id, updates);
    setQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)));
    return updated;
  };

  const deleteQuestion = async (id: string): Promise<void> => {
    await api.deleteQuestion(id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const toggleQuestionStatus = async (id: string): Promise<void> => {
    const updated = await api.toggleQuestionStatus(id);
    setQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)));
  };

  const unlockHint = async (
    questionId: string,
    hintIndex: number
  ): Promise<UnlockHintResponse> => {
    const res = await api.unlockHint(questionId, hintIndex);
    setAuthUser((prev) =>
      prev
        ? {
            ...prev,
            totalScore: res.totalScore,
            unlockedHints: res.unlockedHints,
          }
        : prev
    );
    setStudents((prev) =>
      prev.map((s) =>
        s.id === authUser?.id ? { ...s, totalScore: res.totalScore } : s
      )
    );
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId || !q.hints) return q;
        return {
          ...q,
          hints: q.hints.map((h) =>
            h.index === hintIndex
              ? { ...h, unlocked: true, content: res.content }
              : h
          ),
        };
      })
    );
    return res;
  };

  const runCode: AppContextValue['runCode'] = async ({
    questionId,
    language,
    code,
    customInput,
    examId,
    examSessionId,
  }) => {
    return api.runCode({
      questionId,
      language,
      code,
      customInput,
      examId,
      examSessionId,
    });
  };

  const submitCode: AppContextValue['submitCode'] = async ({
    question,
    language,
    code,
    examId,
    examSessionId,
  }) => {
    const res = await api.submitCode({
      questionId: question.id,
      language,
      code,
      examId,
      examSessionId,
    });
    setSubmissions((prev) => [res.submission, ...prev]);
    if (res.accountBlocked) {
      setAuthUser((prev) =>
        prev
          ? {
              ...prev,
              status: 'Blocked',
              aiStrikeCount: res.aiStrikeCount ?? 3,
              blockedReason:
                res.blockedReason ??
                'Automatically blocked after 3 or more AI-flagged submissions.',
            }
          : prev
      );
    } else if (typeof res.aiStrikeCount === 'number') {
      setAuthUser((prev) =>
        prev ? { ...prev, aiStrikeCount: res.aiStrikeCount } : prev
      );
    }
    if (res.newlySolved) {
      setSolvedIds((prev) =>
        prev.includes(question.id) ? prev : [...prev, question.id]
      );
      if (!res.accountBlocked) {
        await loadBootstrap();
      }
    }
    return res;
  };

  const createExam: AppContextValue['createExam'] = async (payload) => {
    const created = await api.createExam(payload);
    setExams((prev) => [created, ...prev]);
    return created;
  };

  const updateExam: AppContextValue['updateExam'] = async (examId, payload) => {
    const updated = await api.updateExam(examId, payload);
    setExams((prev) => prev.map((e) => (e.id === examId ? updated : e)));
    return updated;
  };

  const deleteExam: AppContextValue['deleteExam'] = async (examId) => {
    await api.deleteExam(examId);
    setExams((prev) => prev.filter((e) => e.id !== examId));
  };

  const updateExamSettings: AppContextValue['updateExamSettings'] = async (
    examId,
    payload
  ) => {
    const updated = await api.updateExamSettings(examId, payload);
    setExams((prev) =>
      prev.map((e) => (e.id === examId ? { ...e, settings: updated } : e))
    );
    return updated;
  };

  const updateEditorSettings = (updates: Partial<EditorSettings>) => {
    setEditorSettings((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(EDITOR_SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const resetDemoData = () => {
    void loadBootstrap();
  };

  const solvedQuestionIds = useMemo(() => new Set(solvedIds), [solvedIds]);

  const value: AppContextValue = {
    authUser,
    authLoading,
    dataLoading,
    apiError,
    login,
    register,
    logout,
    refreshData: loadBootstrap,

    currentRole: authUser?.role ?? null,
    setCurrentRole,
    admins,
    activeAdminIndex,
    setActiveAdminIndex,
    activeFaculty,
    activeStudent,

    students,
    addStudent,
    updateStudent,
    deleteStudent,
    unblockStudent,
    blockStudent,
    studentGroups,
    addStudentGroup,
    updateStudentGroup,
    deleteStudentGroup,
    faculty,
    addFaculty,
    updateFaculty,
    deleteFaculty,
    questions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    toggleQuestionStatus,
    unlockHint,
    submissions,
    runCode,
    submitCode,
    exams,
    createExam,
    updateExam,
    deleteExam,
    updateExamSettings,
    solvedQuestionIds,
    activityLogs,
    editorSettings,
    updateEditorSettings,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
