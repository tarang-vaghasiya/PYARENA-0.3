import React, { useEffect, useState } from 'react';
import { CalendarClock, Megaphone, Plus, Trash2 } from 'lucide-react';
import { DifficultyBadge } from '../../components/common/DifficultyBadge';
import { FormInput } from '../../components/common/FormInput';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import {
  facultyApi,
  type FacultyAnnouncement,
  type FacultyAssignment,
} from '../../services/facultyApi';
import type { Difficulty } from '../../types';
import { formatRelativeTime } from '../../utils/helpers';

export const FacultyAssignments: React.FC = () => {
  const { questions, studentGroups } = useApp();
  const [tab, setTab] = useState<'assignments' | 'announcements'>('assignments');

  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [announcements, setAnnouncements] = useState<FacultyAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Assignment form
  const [asgTitle, setAsgTitle] = useState('');
  const [asgQuestionId, setAsgQuestionId] = useState('');
  const [asgGroupId, setAsgGroupId] = useState('');
  const [asgDueDate, setAsgDueDate] = useState('');
  const [asgNotes, setAsgNotes] = useState('');
  const [savingAsg, setSavingAsg] = useState(false);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annGroupId, setAnnGroupId] = useState('');
  const [annPriority, setAnnPriority] = useState<'Normal' | 'Important'>('Normal');
  const [savingAnn, setSavingAnn] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [asgRes, annRes] = await Promise.all([
        facultyApi.listAssignments(),
        facultyApi.listAnnouncements(),
      ]);
      setAssignments(asgRes);
      setAnnouncements(annRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load faculty items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!asgQuestionId && questions.length > 0) {
      setAsgQuestionId(questions[0].id);
    }
  }, [questions, asgQuestionId]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgQuestionId) return;
    setSavingAsg(true);
    setError('');
    try {
      const created = await facultyApi.createAssignment({
        title: asgTitle.trim(),
        questionId: asgQuestionId,
        groupId: asgGroupId || null,
        dueDate: asgDueDate || null,
        notes: asgNotes.trim(),
      });
      setAssignments((prev) => [created, ...prev]);
      setAsgTitle('');
      setAsgDueDate('');
      setAsgNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create assignment.');
    } finally {
      setSavingAsg(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setError('');
    try {
      await facultyApi.deleteAssignment(id);
      setAssignments((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete assignment.');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    setSavingAnn(true);
    setError('');
    try {
      const created = await facultyApi.createAnnouncement({
        title: annTitle.trim(),
        message: annMessage.trim(),
        groupId: annGroupId || null,
        priority: annPriority,
      });
      setAnnouncements((prev) => [created, ...prev]);
      setAnnTitle('');
      setAnnMessage('');
      setAnnPriority('Normal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post announcement.');
    } finally {
      setSavingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setError('');
    try {
      await facultyApi.deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete announcement.');
    }
  };

  return (
    <FacultyLayout
      title="Assignments & Announcements"
      subtitle="Assign coding problems to lab batches and share cohort updates (stored separately without modifying student data)"
    >
      <div className="mb-5 inline-flex gap-2 rounded-xl border-2 border-black bg-white p-1.5 neo-shadow-sm">
        <button
          type="button"
          onClick={() => setTab('assignments')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold cursor-pointer ${
            tab === 'assignments' ? 'border-2 border-black bg-[#FFD13B]' : 'border-2 border-transparent text-black/70'
          }`}
        >
          <CalendarClock className="w-4 h-4" />
          Assignments ({assignments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('announcements')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold cursor-pointer ${
            tab === 'announcements' ? 'border-2 border-black bg-[#8EE3C3]' : 'border-2 border-transparent text-black/70'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          Announcements ({announcements.length})
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 text-sm font-bold">
          {error}
        </div>
      )}

      {tab === 'assignments' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateAssignment}
            className="lg:col-span-5 rounded-2xl border-2 border-black bg-white p-5 neo-shadow space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-bold">New Problem Assignment</h2>
            <FormInput
              label="Assignment Title"
              value={asgTitle}
              onChange={(e) => setAsgTitle(e.target.value)}
              placeholder="e.g. Week 4 Arrays Lab"
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">Coding Question</label>
              <select
                value={asgQuestionId}
                onChange={(e) => setAsgQuestionId(e.target.value)}
                required
                className="rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold"
              >
                {questions.map((q) => (
                  <option key={q.id} value={q.id}>
                    #{String(q.number).padStart(2, '0')} — {q.title} ({q.difficulty})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider">Target Group</label>
                <select
                  value={asgGroupId}
                  onChange={(e) => setAsgGroupId(e.target.value)}
                  className="rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="">All Students</option>
                  {studentGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.code})
                    </option>
                  ))}
                </select>
              </div>
              <FormInput
                label="Due Date"
                type="date"
                value={asgDueDate}
                onChange={(e) => setAsgDueDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">Notes (Optional)</label>
              <textarea
                rows={3}
                value={asgNotes}
                onChange={(e) => setAsgNotes(e.target.value)}
                placeholder="Instructions or hints for the lab batch..."
                className="rounded-xl border-2 border-black bg-white p-3 text-sm font-medium"
              />
            </div>
            <PrimaryButton
              type="submit"
              disabled={savingAsg || questions.length === 0}
              className="w-full"
              icon={<Plus className="w-4 h-4" />}
            >
              {savingAsg ? 'Assigning...' : 'Create Assignment'}
            </PrimaryButton>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {loading ? (
              <div className="rounded-2xl border-2 border-black bg-white p-6 text-center text-sm font-bold neo-shadow">
                Loading assignments...
              </div>
            ) : assignments.length === 0 ? (
              <div className="rounded-2xl border-2 border-black bg-white p-8 text-center neo-shadow">
                <p className="font-display text-base font-bold">No assignments created yet</p>
                <p className="text-xs text-black/65 mt-1">
                  Use the form on the left to assign a problem to a student group.
                </p>
              </div>
            ) : (
              assignments.map((asg) => (
                <div
                  key={asg.id}
                  className="rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold">{asg.title}</h3>
                      <DifficultyBadge difficulty={asg.questionDifficulty as Difficulty} />
                    </div>
                    <p className="text-xs font-bold text-black/80">
                      Problem: {asg.questionTitle}
                    </p>
                    <p className="text-xs font-medium text-black/65">
                      Group: <strong>{asg.groupName}</strong>
                      {asg.dueDate ? ` • Due: ${asg.dueDate}` : ''}
                    </p>
                    {asg.notes && (
                      <p className="rounded-lg border border-black/20 bg-[#FFF9E8] px-3 py-1.5 text-xs text-black/80">
                        {asg.notes}
                      </p>
                    )}
                    <p className="text-[11px] text-black/55">
                      By {asg.createdBy} • {formatRelativeTime(asg.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAssignment(asg.id)}
                    className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer shrink-0"
                    aria-label={`Delete ${asg.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateAnnouncement}
            className="lg:col-span-5 rounded-2xl border-2 border-black bg-white p-5 neo-shadow space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-bold">Post Announcement</h2>
            <FormInput
              label="Headline"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="e.g. Lab Submission Deadline Extended"
              required
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider">Target Group</label>
                <select
                  value={annGroupId}
                  onChange={(e) => setAnnGroupId(e.target.value)}
                  className="rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="">All Students</option>
                  {studentGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider">Priority</label>
                <select
                  value={annPriority}
                  onChange={(e) =>
                    setAnnPriority(e.target.value as 'Normal' | 'Important')
                  }
                  className="rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="Normal">Normal</option>
                  <option value="Important">Important</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider">Message</label>
              <textarea
                rows={4}
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="Write your announcement for students..."
                required
                className="rounded-xl border-2 border-black bg-white p-3 text-sm font-medium"
              />
            </div>
            <PrimaryButton
              type="submit"
              disabled={savingAnn}
              className="w-full"
              icon={<Megaphone className="w-4 h-4" />}
            >
              {savingAnn ? 'Posting...' : 'Publish Announcement'}
            </PrimaryButton>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {loading ? (
              <div className="rounded-2xl border-2 border-black bg-white p-6 text-center text-sm font-bold neo-shadow">
                Loading announcements...
              </div>
            ) : announcements.length === 0 ? (
              <div className="rounded-2xl border-2 border-black bg-white p-8 text-center neo-shadow">
                <p className="font-display text-base font-bold">No announcements yet</p>
                <p className="text-xs text-black/65 mt-1">
                  Share reminders, exam tips, or lab updates with your cohorts.
                </p>
              </div>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold">{ann.title}</h3>
                      <span
                        className={`rounded-md border border-black px-2 py-0.5 text-[11px] font-bold ${
                          ann.priority === 'Important' ? 'bg-[#FFA033]' : 'bg-[#8EE3C3]'
                        }`}
                      >
                        {ann.priority}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-black/80 whitespace-pre-wrap">
                      {ann.message}
                    </p>
                    <p className="text-[11px] text-black/55">
                      Audience: <strong>{ann.groupName}</strong> • By {ann.createdBy} •{' '}
                      {formatRelativeTime(ann.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAnnouncement(ann.id)}
                    className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer shrink-0"
                    aria-label={`Delete ${ann.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </FacultyLayout>
  );
};
