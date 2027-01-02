export type Role = 'admin' | 'faculty' | 'student';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type QuestionStatus = 'Published' | 'Archived';

export type Language = 'Python' | 'JavaScript' | 'C' | 'C++';

export type SubmissionStatus =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Time Limit Exceeded'
  | 'Memory Limit Exceeded'
  | 'Runtime Error'
  | 'Compilation Error'
  | 'Execution Error';

export interface TestCaseResult {
  caseNumber: number;
  isHidden: boolean;
  status: SubmissionStatus;
  runtimeMs: number;
  memoryMb: number;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  error?: string;
}

export type RecordStatus = 'Active' | 'Inactive';

export interface Student {
  id: string;
  grNumber: string;
  name: string;
  email?: string;
  department: string;
  semester: number;
  solvedCount: number;
  totalScore: number;
  streakDays: number;
  status: RecordStatus;
  joinedAt: string;
  role: 'Student';
}

export interface FacultyMember {
  id: string;
  grNumber: string;
  name: string;
  email?: string;
  department: string;
  designation: string;
  specialization: string;
  questionsCreated: number;
  status: RecordStatus;
  role: 'Faculty';
}

export interface AdminProfile {
  id: string;
  grNumber: string;
  name: string;
  email?: string;
  title: string;
  department: string;
  role: 'Admin';
}

export interface AuthUser {
  id: string;
  grNumber: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  semester?: number;
  designation?: string;
  specialization?: string;
  title?: string;
  solvedCount: number;
  totalScore: number;
  streakDays: number;
  solvedQuestionIds: string[];
  unlockedHints?: string[];
  questionsCreated: number;
  status: RecordStatus;
  joinedAt: string;
}

export interface ExampleCase {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  explanation?: string;
  isHidden?: boolean;
}

export interface QuestionHint {
  index: number;
  title: string;
  cost: number;
  unlocked: boolean;
  content: string | null;
}

export interface CodingQuestion {
  id: string;
  number: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  topic: string;
  topics: string[];
  description: string;
  examples: ExampleCase[];
  constraints: string[];
  sampleInput: string;
  sampleOutput: string;
  testCases: TestCase[];
  starterCode: Record<Language, string>;
  hints?: QuestionHint[];
  status: QuestionStatus;
  createdBy: string;
  createdAt: string;
  acceptanceRate: number;
}

export interface Submission {
  id: string;
  studentId: string;
  studentName: string;
  grNumber: string;
  questionId: string;
  questionTitle: string;
  language: Language;
  status: SubmissionStatus;
  runtimeMs: number;
  memoryMb: number;
  passedTestCases: number;
  failedTestCases?: number;
  totalTestCases: number;
  submittedAt: string;
  code: string;
  isDemoSimulated?: boolean;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: Role;
  action: string;
  target: string;
  timestamp: string;
  category: 'student' | 'faculty' | 'question' | 'submission' | 'group' | 'system';
}

export interface StudentGroup {
  id: string;
  name: string;
  code: string;
  description: string;
  department: string;
  semester: number | 'Mixed';
  studentIds: string[];
  createdBy: string;
  createdByRole: Role;
  createdAt: string;
  accent: 'orange' | 'mint' | 'yellow' | 'lilac';
}

export interface EditorSettings {
  defaultLanguage: Language;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  minimap: boolean;
  theme?: 'vs' | 'vs-dark';
}
