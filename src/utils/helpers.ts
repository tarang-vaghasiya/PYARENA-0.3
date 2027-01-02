import type { Language } from '../types';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function formatRelativeTime(isoOrReadable: string): string {
  const date = new Date(isoOrReadable);
  if (Number.isNaN(date.getTime())) return isoOrReadable;
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getMonacoLanguage(language: Language): string {
  switch (language) {
    case 'Python':
      return 'python';
    case 'JavaScript':
      return 'javascript';
    case 'C':
      return 'c';
    case 'C++':
      return 'cpp';
  }
}

export function buildDefaultStarterCode(title: string): Record<Language, string> {
  return {
    Python: `# ${title}\nclass Solution:\n    def solve(self, nums: list[int]):\n        # Write your solution here\n        pass\n`,
    JavaScript: `// ${title}\nclass Solution {\n  solve(input) {\n    // Write your solution here\n    return "";\n  }\n}\n`,
    C: `// ${title}\n#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
    'C++': `// ${title}\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
  };
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function getStudentProtectionPref(userId?: string): boolean {
  try {
    const val = localStorage.getItem(`pyarena_student_protection_${userId ?? 'default'}`);
    if (val === null) return true; // Default: ON
    return val === 'true';
  } catch {
    return true;
  }
}

export function setStudentProtectionPref(userId: string | undefined, enabled: boolean): void {
  try {
    localStorage.setItem(
      `pyarena_student_protection_${userId ?? 'default'}`,
      enabled ? 'true' : 'false'
    );
  } catch {
    // ignore storage errors
  }
}
