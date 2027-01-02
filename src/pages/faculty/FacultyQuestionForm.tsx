import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { FormInput } from '../../components/common/FormInput';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import type { Difficulty, Language, QuestionStatus, TestCase } from '../../types';
import { buildDefaultStarterCode } from '../../utils/helpers';

export const FacultyQuestionForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { questions, addQuestion, updateQuestion, activeFaculty } = useApp();

  const existing = isEditing ? questions.find((q) => q.id === id) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? 'Easy');
  const [topic, setTopic] = useState(existing?.topic ?? 'Arrays');
  const [status, setStatus] = useState<QuestionStatus>(existing?.status ?? 'Published');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [constraintsText, setConstraintsText] = useState(
    existing?.constraints.join('\n') ?? '1 <= n <= 10^5'
  );
  const [sampleInput, setSampleInput] = useState(existing?.sampleInput ?? '');
  const [sampleOutput, setSampleOutput] = useState(existing?.sampleOutput ?? '');
  const [testCases, setTestCases] = useState<TestCase[]>(
    existing?.testCases ?? [
      { id: `tc-${Date.now()}`, input: '', expectedOutput: '', explanation: '' },
    ]
  );
  const [starterLang, setStarterLang] = useState<Language>('Python');
  const [starterCode, setStarterCode] = useState<Record<Language, string>>(
    existing?.starterCode ?? buildDefaultStarterCode('New Problem')
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setDifficulty(existing.difficulty);
      setTopic(existing.topic);
      setStatus(existing.status);
      setDescription(existing.description);
      setConstraintsText(existing.constraints.join('\n'));
      setSampleInput(existing.sampleInput);
      setSampleOutput(existing.sampleOutput);
      setTestCases(existing.testCases);
      setStarterCode(existing.starterCode);
    }
  }, [existing]);

  const addTestCaseRow = () => {
    setTestCases((prev) => [
      ...prev,
      { id: `tc-${Date.now()}-${prev.length}`, input: '', expectedOutput: '', explanation: '' },
    ]);
  };

  const updateTestCaseRow = (tcId: string, patch: Partial<TestCase>) => {
    setTestCases((prev) =>
      prev.map((tc) => (tc.id === tcId ? { ...tc, ...patch } : tc))
    );
  };

  const removeTestCaseRow = (tcId: string) => {
    if (testCases.length <= 1) return;
    setTestCases((prev) => prev.filter((tc) => tc.id !== tcId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please enter both a problem title and description.');
      return;
    }

    setError('');
    setSaving(true);

    const cleanConstraints = constraintsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      difficulty,
      topic: topic.trim() || 'Arrays',
      topics: [topic.trim() || 'Arrays'],
      description: description.trim(),
      examples: [
        {
          input: sampleInput.trim() || testCases[0]?.input || 'N/A',
          output: sampleOutput.trim() || testCases[0]?.expectedOutput || 'N/A',
          explanation: testCases[0]?.explanation || undefined,
        },
      ],
      constraints: cleanConstraints.length > 0 ? cleanConstraints : ['1 <= n <= 10^5'],
      sampleInput: sampleInput.trim() || testCases[0]?.input || '',
      sampleOutput: sampleOutput.trim() || testCases[0]?.expectedOutput || '',
      testCases,
      starterCode,
      status,
      createdBy: existing?.createdBy ?? activeFaculty.name,
    };

    try {
      if (isEditing && existing) {
        await updateQuestion(existing.id, payload);
      } else {
        await addQuestion(payload);
      }
      navigate('/faculty/questions');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save coding question.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FacultyLayout
      title={isEditing ? 'Edit Coding Question' : 'Create Coding Question'}
      subtitle="Configure problem statement, constraints, sample test cases, and starter templates"
      topbarActions={
        <SecondaryButton
          size="sm"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => navigate('/faculty/questions')}
        >
          Back to Bank
        </SecondaryButton>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Basic Details */}
        <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow space-y-4">
          <h2 className="font-display text-lg font-bold">Problem Details</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormInput
              label="Question Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Find Peak Element in Mountain Array"
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <FormInput
                label="Primary Topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Arrays"
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider">Visibility</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as QuestionStatus)}
                  className="rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="Published">Published</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider">
              Problem Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the task, expected behavior, and edge cases..."
              className="w-full rounded-xl border-2 border-black bg-white p-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">
                Constraints (one per line)
              </label>
              <textarea
                rows={3}
                value={constraintsText}
                onChange={(e) => setConstraintsText(e.target.value)}
                className="w-full rounded-xl border-2 border-black bg-white p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">
                Sample Input
              </label>
              <textarea
                rows={3}
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
                placeholder="5\n1 2 3 4 5"
                className="w-full rounded-xl border-2 border-black bg-white p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">
                Sample Output
              </label>
              <textarea
                rows={3}
                value={sampleOutput}
                onChange={(e) => setSampleOutput(e.target.value)}
                placeholder="15"
                className="w-full rounded-xl border-2 border-black bg-white p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              />
            </div>
          </div>
        </div>

        {/* Sample Test Cases */}
        <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Sample Test Cases</h2>
              <p className="text-xs font-medium text-black/65">
                Add or edit test cases used in the student workspace demo console
              </p>
            </div>
            <SecondaryButton
              size="sm"
              variant="mint"
              icon={<Plus className="w-4 h-4" />}
              onClick={addTestCaseRow}
            >
              Add Test Case
            </SecondaryButton>
          </div>

          <div className="space-y-3">
            {testCases.map((tc, idx) => (
              <div
                key={tc.id}
                className="rounded-xl border-2 border-black bg-[#FFF9E8] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-black bg-white px-2.5 py-0.5 text-xs font-extrabold">
                      Case #{idx + 1}
                    </span>
                    <label className="inline-flex items-center gap-1.5 rounded-md border border-black bg-white px-2 py-0.5 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(tc.isHidden)}
                        onChange={(e) =>
                          updateTestCaseRow(tc.id, { isHidden: e.target.checked })
                        }
                        className="accent-black"
                      />
                      <span>{tc.isHidden ? 'Hidden (Private)' : 'Public (Sample)'}</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTestCaseRow(tc.id)}
                    disabled={testCases.length <= 1}
                    className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] disabled:opacity-40 cursor-pointer"
                    aria-label="Remove test case"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-black/70">
                      Input
                    </label>
                    <textarea
                      rows={2}
                      value={tc.input}
                      onChange={(e) => updateTestCaseRow(tc.id, { input: e.target.value })}
                      className="mt-1 w-full rounded-xl border-2 border-black bg-white p-2.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-black/70">
                      Expected Output
                    </label>
                    <textarea
                      rows={2}
                      value={tc.expectedOutput}
                      onChange={(e) =>
                        updateTestCaseRow(tc.id, { expectedOutput: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border-2 border-black bg-white p-2.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Starter Code */}
        <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Starter Code Template</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['Python', 'JavaScript', 'C', 'C++'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setStarterLang(lang)}
                  className={`rounded-lg border-2 border-black px-3 py-1 text-xs font-bold cursor-pointer ${
                    starterLang === lang ? 'bg-[#FFA033]' : 'bg-[#FFF9E8]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={7}
            value={starterCode[starterLang]}
            onChange={(e) =>
              setStarterCode((prev) => ({ ...prev, [starterLang]: e.target.value }))
            }
            className="w-full rounded-xl border-2 border-black bg-[#FFF9E8] p-3.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
          />
        </div>

        <div className="flex justify-end gap-3">
          <SecondaryButton onClick={() => navigate('/faculty/questions')}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={saving} icon={<Save className="w-4 h-4" />}>
            {saving ? 'Saving...' : isEditing ? 'Update Question' : 'Publish Question'}
          </PrimaryButton>
        </div>
      </form>
    </FacultyLayout>
  );
};
