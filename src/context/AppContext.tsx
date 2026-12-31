import React, { createContext, useContext, useMemo, useState } from 'react';
import { DEMO_ADMINS, INITIAL_FACULTY } from '../data/faculty';
import { INITIAL_STUDENT_GROUPS } from '../data/groups';
import { INITIAL_QUESTIONS } from '../data/questions';
import { INITIAL_STUDENTS } from '../data/students';
import { INITIAL_ACTIVITY_LOGS, INITIAL_SUBMISSIONS } from '../data/submissions';
import type {
  ActivityLog,
  AdminProfile,
  CodingQuestion,
  EditorSettings,
  FacultyMember,
  Language,
  QuestionStatus,
  Role,
  Student,
  StudentGroup,
  Submission,
  SubmissionStatus,
} from '../types';
import { slugify } from '../utils/helpers';

interface AppContextValue {
  currentRole: Role | null;
  setCurrentRole: (role: Role | null) => void;
  admins: AdminProfile[];
  activeAdminIndex: number;
  setActiveAdminIndex: (index: number) => void;
  activeFaculty: FacultyMember;
  activeStudent: Student;

  students: Student[];
  addStudent: (student: Omit<Student, 'id' | 'role' | 'joinedAt'>) => void;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  studentGroups: StudentGroup[];
  addStudentGroup: (group: Omit<StudentGroup, 'id' | 'createdAt'>) => StudentGroup;
  updateStudentGroup: (
    id: string,
    updates: Partial<StudentGroup>,
    actorName?: string,
    actorRole?: Role
  ) => void;
  deleteStudentGroup: (id: string, actorName?: string, actorRole?: Role) => void;

  faculty: FacultyMember[];
  addFaculty: (member: Omit<FacultyMember, 'id' | 'role'>) => void;
  updateFaculty: (id: string, updates: Partial<FacultyMember>) => void;
  deleteFaculty: (id: string) => void;

  questions: CodingQuestion[];
  addQuestion: (
    question: Omit<CodingQuestion, 'id' | 'number' | 'slug' | 'createdAt' | 'acceptanceRate'>
  ) => CodingQuestion;
  updateQuestion: (id: string, updates: Partial<CodingQuestion>) => void;
  deleteQuestion: (id: string) => void;
  toggleQuestionStatus: (id: string) => void;

  submissions: Submission[];
  addDemoSubmission: (payload: {
    question: CodingQuestion;
    language: Language;
    code: string;
    status: SubmissionStatus;
    passedTestCases: number;
    totalTestCases: number;
  }) => Submission;

  solvedQuestionIds: Set<string>;
  activityLogs: ActivityLog[];
  addActivityLog: (
    actorName: string,
    actorRole: Role,
    action: string,
    target: string,
    category: ActivityLog['category']
  ) => void;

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
};

const INITIAL_SOLVED_IDS = [
  'q-01',
  'q-02',
  'q-04',
  'q-05',
  'q-06',
  'q-09',
  'q-11',
  'q-13',
  'q-18',
];

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRole, setCurrentRole] = useState<Role | null>(null);
  const [activeAdminIndex, setActiveAdminIndex] = useState(0);
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [studentGroups, setStudentGroups] = useState<StudentGroup[]>(INITIAL_STUDENT_GROUPS);
  const [faculty, setFaculty] = useState<FacultyMember[]>(INITIAL_FACULTY);
  const [questions, setQuestions] = useState<CodingQuestion[]>(INITIAL_QUESTIONS);
  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(INITIAL_ACTIVITY_LOGS);
  const [solvedIds, setSolvedIds] = useState<string[]>(INITIAL_SOLVED_IDS);
  const [editorSettings, setEditorSettings] = useState<EditorSettings>(DEFAULT_EDITOR_SETTINGS);

  const activeFaculty = faculty[0] ?? INITIAL_FACULTY[0];
  const activeStudent = students[0] ?? INITIAL_STUDENTS[0];

  const addActivityLog = (
    actorName: string,
    actorRole: Role,
    action: string,
    target: string,
    category: ActivityLog['category']
  ) => {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorName,
      actorRole,
      action,
      target,
      timestamp: new Date().toISOString(),
      category,
    };
    setActivityLogs((prev) => [newLog, ...prev]);
  };

  const addStudent = (studentData: Omit<Student, 'id' | 'role' | 'joinedAt'>) => {
    const newStudent: Student = {
      ...studentData,
      id: `stu-${Date.now()}`,
      role: 'Student',
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    setStudents((prev) => [newStudent, ...prev]);
    addActivityLog(
      DEMO_ADMINS[activeAdminIndex]?.name ?? 'Admin',
      'admin',
      'Added demo student record',
      `${newStudent.name} (${newStudent.grNumber})`,
      'student'
    );
  };

  const updateStudent = (id: string, updates: Partial<Student>) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
    const target = students.find((s) => s.id === id);
    if (target) {
      addActivityLog(
        DEMO_ADMINS[activeAdminIndex]?.name ?? 'Admin',
        'admin',
        'Updated student record',
        `${updates.name ?? target.name} (${updates.grNumber ?? target.grNumber})`,
        'student'
      );
    }
  };

  const deleteStudent = (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setStudentGroups((prev) =>
      prev.map((g) => ({
        ...g,
        studentIds: g.studentIds.filter((sid) => sid !== id),
      }))
    );
    if (target) {
      addActivityLog(
        DEMO_ADMINS[activeAdminIndex]?.name ?? 'Admin',
        'admin',
        'Removed demo student record',
        `${target.name} (${target.grNumber})`,
        'student'
      );
    }
  };

  const addStudentGroup = (
    groupData: Omit<StudentGroup, 'id' | 'createdAt'>
  ): StudentGroup => {
    const created: StudentGroup = {
      ...groupData,
      id: `grp-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setStudentGroups((prev) => [created, ...prev]);
    addActivityLog(
      created.createdBy,
      created.createdByRole,
      'Created student group',
      `${created.name} (${created.studentIds.length} students)`,
      'group'
    );
    return created;
  };

  const updateStudentGroup = (
    id: string,
    updates: Partial<StudentGroup>,
    actorName?: string,
    actorRole?: Role
  ) => {
    const target = studentGroups.find((g) => g.id === id);
    setStudentGroups((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...updates } : g))
    );
    if (target) {
      const nextCount = updates.studentIds?.length ?? target.studentIds.length;
      addActivityLog(
        actorName ?? target.createdBy,
        actorRole ?? target.createdByRole,
        'Updated student group',
        `${updates.name ?? target.name} (${nextCount} students)`,
        'group'
      );
    }
  };

  const deleteStudentGroup = (id: string, actorName?: string, actorRole?: Role) => {
    const target = studentGroups.find((g) => g.id === id);
    setStudentGroups((prev) => prev.filter((g) => g.id !== id));
    if (target) {
      addActivityLog(
        actorName ?? target.createdBy,
        actorRole ?? target.createdByRole,
        'Deleted student group',
        `${target.name} (${target.code})`,
        'group'
      );
    }
  };

  const addFaculty = (memberData: Omit<FacultyMember, 'id' | 'role'>) => {
    const newMember: FacultyMember = {
      ...memberData,
      id: `fac-${Date.now()}`,
      role: 'Faculty',
    };
    setFaculty((prev) => [newMember, ...prev]);
    addActivityLog(
      DEMO_ADMINS[activeAdminIndex]?.name ?? 'Admin',
      'admin',
      'Added faculty member',
      `${newMember.name} (${newMember.grNumber})`,
      'faculty'
    );
  };

  const updateFaculty = (id: string, updates: Partial<FacultyMember>) => {
    setFaculty((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
    const target = faculty.find((f) => f.id === id);
    if (target) {
      addActivityLog(
        DEMO_ADMINS[activeAdminIndex]?.name ?? 'Admin',
        'admin',
        'Updated faculty profile',
        `${updates.name ?? target.name}`,
        'faculty'
      );
    }
  };

  const deleteFaculty = (id: string) => {
    const target = faculty.find((f) => f.id === id);
    setFaculty((prev) => prev.filter((f) => f.id !== id));
    if (target) {
      addActivityLog(
        DEMO_ADMINS[activeAdminIndex]?.name ?? 'Admin',
        'admin',
        'Deleted faculty record',
        `${target.name} (${target.grNumber})`,
        'faculty'
      );
    }
  };

  const addQuestion = (
    questionData: Omit<CodingQuestion, 'id' | 'number' | 'slug' | 'createdAt' | 'acceptanceRate'>
  ): CodingQuestion => {
    const nextNumber =
      questions.reduce((max, q) => Math.max(max, q.number), 0) + 1;
    const created: CodingQuestion = {
      ...questionData,
      id: `q-${Date.now()}`,
      number: nextNumber,
      slug: slugify(questionData.title) || `problem-${nextNumber}`,
      createdAt: new Date().toISOString().slice(0, 10),
      acceptanceRate: 70,
    };
    setQuestions((prev) => [created, ...prev]);
    addActivityLog(
      questionData.createdBy || activeFaculty.name,
      'faculty',
      'Created coding question',
      created.title,
      'question'
    );
    return created;
  };

  const updateQuestion = (id: string, updates: Partial<CodingQuestion>) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              ...updates,
              slug: updates.title ? slugify(updates.title) : q.slug,
            }
          : q
      )
    );
    const target = questions.find((q) => q.id === id);
    if (target) {
      addActivityLog(
        activeFaculty.name,
        'faculty',
        'Edited problem & test cases',
        updates.title ?? target.title,
        'question'
      );
    }
  };

  const deleteQuestion = (id: string) => {
    const target = questions.find((q) => q.id === id);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    if (target) {
      addActivityLog(
        activeFaculty.name,
        'faculty',
        'Deleted coding question',
        target.title,
        'question'
      );
    }
  };

  const toggleQuestionStatus = (id: string) => {
    const target = questions.find((q) => q.id === id);
    if (!target) return;
    const nextStatus: QuestionStatus =
      target.status === 'Published' ? 'Archived' : 'Published';
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: nextStatus } : q))
    );
    addActivityLog(
      activeFaculty.name,
      'faculty',
      `${nextStatus === 'Published' ? 'Published' : 'Archived'} question`,
      target.title,
      'question'
    );
  };

  const addDemoSubmission: AppContextValue['addDemoSubmission'] = ({
    question,
    language,
    code,
    status,
    passedTestCases,
    totalTestCases,
  }) => {
    const sub: Submission = {
      id: `sub-demo-${Date.now()}`,
      studentId: activeStudent.id,
      studentName: activeStudent.name,
      grNumber: activeStudent.grNumber,
      questionId: question.id,
      questionTitle: question.title,
      language,
      status,
      runtimeMs: status === 'Time Limit Exceeded' ? 2000 : 28 + Math.floor(Math.random() * 45),
      memoryMb: Number((14.2 + Math.random() * 6).toFixed(1)),
      passedTestCases,
      totalTestCases,
      submittedAt: new Date().toISOString(),
      code,
      isDemoSimulated: true,
    };
    setSubmissions((prev) => [sub, ...prev]);

    if (status === 'Accepted' && !solvedIds.includes(question.id)) {
      setSolvedIds((prev) => [...prev, question.id]);
      setStudents((prev) =>
        prev.map((s) =>
          s.id === activeStudent.id
            ? {
                ...s,
                solvedCount: s.solvedCount + 1,
                totalScore: s.totalScore + (question.difficulty === 'Hard' ? 150 : question.difficulty === 'Medium' ? 100 : 60),
              }
            : s
        )
      );
    }

    addActivityLog(
      activeStudent.name,
      'student',
      `Ran DEMO submission (${status}) on`,
      question.title,
      'submission'
    );

    return sub;
  };

  const updateEditorSettings = (updates: Partial<EditorSettings>) => {
    setEditorSettings((prev) => ({ ...prev, ...updates }));
  };

  const resetDemoData = () => {
    setStudents(INITIAL_STUDENTS);
    setStudentGroups(INITIAL_STUDENT_GROUPS);
    setFaculty(INITIAL_FACULTY);
    setQuestions(INITIAL_QUESTIONS);
    setSubmissions(INITIAL_SUBMISSIONS);
    setActivityLogs(INITIAL_ACTIVITY_LOGS);
    setSolvedIds(INITIAL_SOLVED_IDS);
    setEditorSettings(DEFAULT_EDITOR_SETTINGS);
  };

  const solvedQuestionIds = useMemo(() => new Set(solvedIds), [solvedIds]);

  const value: AppContextValue = {
    currentRole,
    setCurrentRole,
    admins: DEMO_ADMINS,
    activeAdminIndex,
    setActiveAdminIndex,
    activeFaculty,
    activeStudent,
    students,
    addStudent,
    updateStudent,
    deleteStudent,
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
    submissions,
    addDemoSubmission,
    solvedQuestionIds,
    activityLogs,
    addActivityLog,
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
