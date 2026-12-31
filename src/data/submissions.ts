import type { ActivityLog, Language, Submission, SubmissionStatus } from '../types';
import { INITIAL_QUESTIONS } from './questions';
import { INITIAL_STUDENTS } from './students';

const LANGUAGES: Language[] = ['Python', 'JavaScript', 'C++', 'C'];
const STATUSES: SubmissionStatus[] = [
  'Accepted',
  'Accepted',
  'Accepted',
  'Wrong Answer',
  'Time Limit Exceeded',
  'Runtime Error',
];

export const INITIAL_SUBMISSIONS: Submission[] = Array.from({ length: 50 }, (_, idx) => {
  const student = INITIAL_STUDENTS[idx % INITIAL_STUDENTS.length];
  const question = INITIAL_QUESTIONS[(idx * 3) % 29]; // published questions 1..29
  const language = LANGUAGES[idx % LANGUAGES.length];
  const status = STATUSES[(idx + (idx % 5)) % STATUSES.length];
  const totalTC = Math.max(2, question.testCases.length);
  const passedTC =
    status === 'Accepted'
      ? totalTC
      : status === 'Wrong Answer'
      ? Math.max(1, totalTC - 1)
      : 0;

  const hoursAgo = (idx + 1) * 3;
  const date = new Date(Date.now() - hoursAgo * 3600 * 1000);

  return {
    id: `sub-${String(idx + 1).padStart(3, '0')}`,
    studentId: student.id,
    studentName: student.name,
    grNumber: student.grNumber,
    questionId: question.id,
    questionTitle: question.title,
    language,
    status,
    runtimeMs: status === 'Time Limit Exceeded' ? 2000 : 18 + ((idx * 7) % 94),
    memoryMb: Number((12.4 + ((idx * 1.3) % 18)).toFixed(1)),
    passedTestCases: passedTC,
    totalTestCases: totalTC,
    submittedAt: date.toISOString(),
    code: question.starterCode[language],
    isDemoSimulated: false,
  };
});

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'log-01',
    actorName: 'Dr. Kavita Deshpande',
    actorRole: 'faculty',
    action: 'Published problem',
    target: 'Longest Increasing Subsequence',
    timestamp: new Date(Date.now() - 25 * 60000).toISOString(),
    category: 'question',
  },
  {
    id: 'log-02',
    actorName: 'Aarav Patel',
    actorRole: 'student',
    action: 'Completed demo submission on',
    target: 'Two Sum Indices (Accepted)',
    timestamp: new Date(Date.now() - 62 * 60000).toISOString(),
    category: 'submission',
  },
  {
    id: 'log-03',
    actorName: 'Prof. Vikramaditya Rao',
    actorRole: 'admin',
    action: 'Verified semester batch roster',
    target: '20 Demo Student Records',
    timestamp: new Date(Date.now() - 180 * 60000).toISOString(),
    category: 'student',
  },
  {
    id: 'log-04',
    actorName: 'Prof. Rajeshwar Nair',
    actorRole: 'faculty',
    action: 'Updated sample test cases for',
    target: 'Next Greater Element',
    timestamp: new Date(Date.now() - 320 * 60000).toISOString(),
    category: 'question',
  },
  {
    id: 'log-05',
    actorName: 'Diya Sharma',
    actorRole: 'student',
    action: 'Reached 19-day practice streak in',
    target: 'Information Technology Track',
    timestamp: new Date(Date.now() - 540 * 60000).toISOString(),
    category: 'submission',
  },
  {
    id: 'log-06',
    actorName: 'Neha Parekh',
    actorRole: 'admin',
    action: 'Archived challenge',
    target: 'Median of Two Sorted Arrays',
    timestamp: new Date(Date.now() - 1440 * 60000).toISOString(),
    category: 'system',
  },
  {
    id: 'log-07',
    actorName: 'Prof. Sneha Trivedi',
    actorRole: 'faculty',
    action: 'Joined faculty panel for',
    target: 'AI & Data Science Lab',
    timestamp: new Date(Date.now() - 2880 * 60000).toISOString(),
    category: 'faculty',
  },
];
