import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Play,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api, type ExamMonitoringResponse } from '../../services/api';
import type { Exam, ExamSettings, ExamStatus, ViolationType } from '../../types';
import { formatRelativeTime } from '../../utils/helpers';
import { DataTable, type Column } from '../common/DataTable';
import { EmptyState } from '../common/EmptyState';
import { FilterDropdown } from '../common/FilterDropdown';
import { FormInput } from '../common/FormInput';
import { Modal } from '../common/Modal';
import { PrimaryButton } from '../common/PrimaryButton';
import { SearchBar } from '../common/SearchBar';
import { SecondaryButton } from '../common/SecondaryButton';
import { StatusBadge } from '../common/StatusBadge';

const VIOLATION_TYPES: Array<{ label: string; value: string }> = [
  { label: 'All Violation Types', value: 'All' },
  { label: 'Tab Switch', value: 'TAB_SWITCH' },
  { label: 'Window Focus Lost', value: 'WINDOW_BLUR' },
  { label: 'Copy Attempt', value: 'COPY_ATTEMPT' },
  { label: 'Paste Attempt', value: 'PASTE_ATTEMPT' },
  { label: 'Cut Attempt', value: 'CUT_ATTEMPT' },
  { label: 'Restricted Shortcut', value: 'RESTRICTED_SHORTCUT' },
];

export const ExamProctoringManager: React.FC = () => {
  const {
    exams,
    questions,
    createExam,
    updateExam,
    deleteExam,
    updateExamSettings,
    refreshData,
  } = useApp();

  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [monitoring, setMonitoring] = useState<ExamMonitoringResponse | null>(null);
  const [loadingMon, setLoadingMon] = useState(false);
  const [monError, setMonError] = useState('');

  // Filters for monitoring
  const [studentSearch, setStudentSearch] = useState('');
  const [violationFilter, setViolationFilter] = useState('All');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<ExamSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  // Create exam modal
  const [createOpen, setCreateOpen] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examDuration, setExamDuration] = useState(45);
  const [examStatus, setExamStatus] = useState<ExamStatus>('Published');
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  // Action feedback
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    if (exams.length > 0 && !exams.some((e) => e.id === selectedExamId)) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) ?? null,
    [exams, selectedExamId]
  );

  useEffect(() => {
    if (selectedExam?.settings) {
      setSettingsForm({ ...selectedExam.settings });
      setSettingsMsg('');
    } else {
      setSettingsForm(null);
    }
  }, [selectedExam?.id, selectedExam?.settings]);

  const fetchMonitoring = useCallback(async () => {
    if (!selectedExamId) return;
    setLoadingMon(true);
    setMonError('');
    try {
      const data = await api.getExamMonitoring(selectedExamId, {
        studentSearch: studentSearch.trim() || undefined,
        violationType: violationFilter,
      });
      setMonitoring(data);
    } catch (err) {
      setMonError(err instanceof Error ? err.message : 'Unable to load monitoring data.');
    } finally {
      setLoadingMon(false);
    }
  }, [selectedExamId, studentSearch, violationFilter]);

  useEffect(() => {
    void fetchMonitoring();
    const timer = window.setInterval(() => {
      void fetchMonitoring();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [fetchMonitoring]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !settingsForm) return;
    setSavingSettings(true);
    setSettingsMsg('');
    try {
      await updateExamSettings(selectedExamId, {
        antiCheatingEnabled: settingsForm.antiCheatingEnabled,
        tabSwitchDetection: settingsForm.tabSwitchDetection,
        windowFocusDetection: settingsForm.windowFocusDetection,
        copyDetection: settingsForm.copyDetection,
        pasteDetection: settingsForm.pasteDetection,
        shortcutDetection: settingsForm.shortcutDetection,
        maxViolations: settingsForm.maxViolations,
        warningBeforeTermination: settingsForm.warningBeforeTermination,
        autoTerminate: settingsForm.autoTerminate,
        allowResume: settingsForm.allowResume,
      });
      setSettingsMsg('Anti-cheating policy saved!');
      void fetchMonitoring();
    } catch (err) {
      setSettingsMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!examTitle.trim() || selectedQIds.length === 0) {
      setCreateError('Please enter a title and select at least one question.');
      return;
    }
    setCreating(true);
    try {
      const created = await createExam({
        title: examTitle.trim(),
        description: examDesc.trim(),
        questionIds: selectedQIds,
        durationMinutes: examDuration,
        status: examStatus,
      });
      setSelectedExamId(created.id);
      setCreateOpen(false);
      setExamTitle('');
      setExamDesc('');
      setSelectedQIds([]);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create examination.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleExamStatus = async (exam: Exam) => {
    const next: ExamStatus = exam.status === 'Published' ? 'Closed' : 'Published';
    await updateExam(exam.id, { status: next });
    void fetchMonitoring();
  };

  const handleQuickToggleProtection = async () => {
    if (!selectedExam || !settingsForm) return;
    const nextEnabled = !settingsForm.antiCheatingEnabled;
    setSettingsForm({ ...settingsForm, antiCheatingEnabled: nextEnabled });
    try {
      await updateExamSettings(selectedExam.id, { antiCheatingEnabled: nextEnabled });
      setActionMsg(
        `Exam protection turned ${nextEnabled ? 'ON' : 'OFF'} for ${selectedExam.title}.`
      );
      await fetchMonitoring();
    } catch (err) {
      setMonError(err instanceof Error ? err.message : 'Failed to toggle protection.');
    }
  };

  const handleToggleStudentProtection = async (
    sessionId: string,
    studentName: string,
    nextEnabled: boolean
  ) => {
    try {
      await api.toggleSessionProtection(sessionId, nextEnabled);
      setActionMsg(
        `Protection turned ${nextEnabled ? 'ON' : 'OFF'} for ${studentName}.`
      );
      await fetchMonitoring();
    } catch (err) {
      setMonError(
        err instanceof Error ? err.message : 'Failed to update student protection.'
      );
    }
  };

  const handleResumeStudent = async (sessionId: string, studentName: string) => {
    try {
      await api.resumeExamSession(sessionId, true);
      setActionMsg(`Authorized ${studentName} to resume the examination.`);
      await fetchMonitoring();
    } catch (err) {
      setMonError(err instanceof Error ? err.message : 'Failed to resume session.');
    }
  };

  const handleTerminateStudent = async (sessionId: string, studentName: string) => {
    try {
      await api.terminateExamSession(sessionId, 'Manually terminated by instructor.');
      setActionMsg(`Terminated examination session for ${studentName}.`);
      await fetchMonitoring();
    } catch (err) {
      setMonError(err instanceof Error ? err.message : 'Failed to terminate session.');
    }
  };

  const filteredViolations = useMemo(() => {
    const list = monitoring?.violations ?? [];
    const q = studentSearch.trim().toLowerCase();
    return list.filter((v) => {
      const matchStudent = !q || v.studentName.toLowerCase().includes(q);
      const matchType = violationFilter === 'All' || v.violationType === violationFilter;
      return matchStudent && matchType;
    });
  }, [monitoring?.violations, studentSearch, violationFilter]);

  const studentColumns: Column<NonNullable<ExamMonitoringResponse['students'][number]>>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (r) => (
        <div>
          <p className="font-bold text-black">{r.studentName}</p>
          <p className="font-mono text-[11px] text-black/65">
            {r.studentGrNumber} • {r.studentEmail || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Exam Status',
      render: (r) => <StatusBadge status={r.sessionStatus} />,
    },
    {
      key: 'violations',
      header: 'Violations',
      render: (r) => (
        <div className="space-y-1">
          <span
            className={`inline-flex items-center gap-1 rounded-lg border-2 border-black px-2 py-0.5 font-mono text-xs font-extrabold ${
              r.totalViolations > 0 ? 'bg-[#FFD13B]' : 'bg-[#FFF9E8]'
            }`}
          >
            {r.totalViolations} / {settingsForm?.maxViolations ?? 3}
          </span>
          {r.violationTypes.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {r.violationTypes.map((vt: ViolationType) => (
                <span
                  key={vt}
                  className="rounded border border-black bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold"
                >
                  {vt}
                </span>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'lastViolation',
      header: 'Last Violation',
      render: (r) => (
        <span className="text-xs font-medium text-black/75">
          {r.lastViolationTime ? formatRelativeTime(r.lastViolationTime) : 'None'}
        </span>
      ),
    },
    {
      key: 'submission',
      header: 'Submission',
      render: (r) => (
        <div>
          <StatusBadge status={r.submissionStatus} />
          <p className="text-[11px] text-black/60 mt-0.5">
            {r.submissionsCount} attempt(s)
          </p>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Termination Reason',
      render: (r) => (
        <span className="text-xs font-medium text-black/75">
          {r.terminationReason || '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => {
        const protOn = r.proctoringEnabled ?? settingsForm?.antiCheatingEnabled ?? true;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {r.sessionStatus === 'IN_PROGRESS' && (
              <SecondaryButton
                size="sm"
                variant={protOn ? 'mint' : 'white'}
                icon={
                  protOn ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <ShieldOff className="w-3 h-3" />
                  )
                }
                onClick={() =>
                  void handleToggleStudentProtection(r.sessionId, r.studentName, !protOn)
                }
              >
                {protOn ? 'Protection: ON' : 'Protection: OFF'}
              </SecondaryButton>
            )}
            {r.sessionStatus === 'TERMINATED' || r.sessionStatus === 'INTERRUPTED' ? (
              <SecondaryButton
                size="sm"
                variant="mint"
                icon={<Play className="w-3 h-3" />}
                onClick={() => void handleResumeStudent(r.sessionId, r.studentName)}
              >
                Authorize Resume
              </SecondaryButton>
            ) : r.sessionStatus === 'IN_PROGRESS' ? (
              <SecondaryButton
                size="sm"
                variant="danger"
                icon={<ShieldOff className="w-3 h-3" />}
                onClick={() => void handleTerminateStudent(r.sessionId, r.studentName)}
              >
                Terminate
              </SecondaryButton>
            ) : (
              <span className="text-xs font-bold text-black/50">Completed</span>
            )}
          </div>
        );
      },
    },
  ];

  const publishedQs = useMemo(
    () => questions.filter((q) => q.status === 'Published'),
    [questions]
  );

  return (
    <div className="space-y-6">
      {/* Top Bar: Select Exam + Create Exam */}
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Examination"
            value={selectedExamId}
            onChange={setSelectedExamId}
            options={
              exams.length > 0
                ? exams.map((e) => ({
                    label: `${e.title} (${e.status})`,
                    value: e.id,
                  }))
                : [{ label: 'No exams yet', value: '' }]
            }
          />
          {selectedExam && (
            <>
              <StatusBadge status={selectedExam.status} />
              <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2.5 py-1 text-xs font-bold">
                {selectedExam.durationMinutes} min • {selectedExam.questionIds.length} problems
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedExam && (
            <>
              <SecondaryButton
                size="sm"
                variant={settingsForm?.antiCheatingEnabled ? 'mint' : 'white'}
                icon={
                  settingsForm?.antiCheatingEnabled ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldOff className="w-3.5 h-3.5" />
                  )
                }
                onClick={() => void handleQuickToggleProtection()}
              >
                {settingsForm?.antiCheatingEnabled ? 'Protection: ON' : 'Protection: OFF'}
              </SecondaryButton>
              <SecondaryButton
                size="sm"
                onClick={() => void handleToggleExamStatus(selectedExam)}
              >
                {selectedExam.status === 'Published' ? 'Close Exam' : 'Publish Exam'}
              </SecondaryButton>
              <SecondaryButton
                size="sm"
                icon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => void deleteExam(selectedExam.id)}
              >
                Delete
              </SecondaryButton>
            </>
          )}
          <SecondaryButton
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loadingMon ? 'animate-spin' : ''}`} />}
            onClick={() => {
              void refreshData();
              void fetchMonitoring();
            }}
          >
            Refresh
          </SecondaryButton>
          <PrimaryButton
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setSelectedQIds(publishedQs.slice(0, 3).map((q) => q.id));
              setCreateOpen(true);
            }}
          >
            New Exam
          </PrimaryButton>
        </div>
      </div>

      {!selectedExam ? (
        <EmptyState
          title="No examinations configured"
          description="Create your first proctored examination to configure anti-cheating policies and monitor students."
          action={
            <PrimaryButton
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Create Examination
            </PrimaryButton>
          }
        />
      ) : (
        <>
          {/* Anti-Cheating Settings Card */}
          {settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
                    <ShieldCheck className="w-5 h-5 text-black" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      Anti-Cheating &amp; Proctoring Settings
                    </h2>
                    <p className="text-xs font-medium text-black/65">
                      Configure monitoring rules and automatic termination thresholds for{' '}
                      <strong>{selectedExam.title}</strong>
                    </p>
                  </div>
                </div>

                <PrimaryButton
                  type="submit"
                  size="sm"
                  disabled={savingSettings}
                  icon={<Save className="w-4 h-4" />}
                >
                  {savingSettings ? 'Saving...' : 'Save Settings'}
                </PrimaryButton>
              </div>

              {settingsMsg && (
                <div className="rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold">
                  {settingsMsg}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    key: 'antiCheatingEnabled',
                    label: 'Enable Anti-Cheating',
                    desc: 'Master toggle for exam proctoring',
                  },
                  {
                    key: 'tabSwitchDetection',
                    label: 'Tab Switch Detection',
                    desc: 'Detect switching away from exam tab',
                  },
                  {
                    key: 'windowFocusDetection',
                    label: 'Window Focus Monitoring',
                    desc: 'Detect leaving browser window',
                  },
                  {
                    key: 'copyDetection',
                    label: 'Copy Detection & Block',
                    desc: 'Detect & block Ctrl/Cmd+C and right-click copy',
                  },
                  {
                    key: 'pasteDetection',
                    label: 'Paste Detection & Block',
                    desc: 'Detect & block unauthorized pasting into IDE',
                  },
                  {
                    key: 'shortcutDetection',
                    label: 'Restricted Shortcuts',
                    desc: 'Monitor Ctrl+X, Ctrl+Shift+I, and F12',
                  },
                  {
                    key: 'warningBeforeTermination',
                    label: 'Warning Before Termination',
                    desc: 'Show final warning before max threshold',
                  },
                  {
                    key: 'autoTerminate',
                    label: 'Automatic Termination',
                    desc: 'Lock exam immediately on max violations',
                  },
                  {
                    key: 'allowResume',
                    label: 'Allow Resume Interrupted Exam',
                    desc: 'Allow students to reopen interrupted sessions',
                  },
                ].map((item) => {
                  const checked = Boolean(
                    settingsForm[item.key as keyof ExamSettings]
                  );
                  return (
                    <label
                      key={item.key}
                      className={`flex items-start gap-3 rounded-xl border-2 border-black p-3.5 cursor-pointer transition-colors ${
                        checked ? 'bg-[#FFF9E8]' : 'bg-white opacity-75'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            [item.key]: e.target.checked,
                          })
                        }
                        className="mt-1 h-4 w-4 accent-[#FFA033]"
                      />
                      <div>
                        <p className="text-sm font-bold text-black">{item.label}</p>
                        <p className="text-xs text-black/65">{item.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="max-w-xs">
                <FormInput
                  label="Maximum Allowed Violations"
                  type="number"
                  min={1}
                  max={20}
                  value={settingsForm.maxViolations}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      maxViolations: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </div>
            </form>
          )}

          {/* Student Monitoring Section */}
          <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#C8B6F0]">
                  <ShieldAlert className="w-5 h-5 text-black" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold">
                    Live Student Monitoring
                  </h2>
                  <p className="text-xs font-medium text-black/65">
                    Real-time exam status, violations, submissions, and resume controls
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <SearchBar
                  value={studentSearch}
                  onChange={setStudentSearch}
                  placeholder="Filter by student name or GR..."
                  className="w-full sm:w-64"
                />
                <FilterDropdown
                  label="Violation"
                  value={violationFilter}
                  onChange={setViolationFilter}
                  options={VIOLATION_TYPES}
                />
              </div>
            </div>

            {actionMsg && (
              <div className="rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold">
                {actionMsg}
              </div>
            )}
            {monError && (
              <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold">
                {monError}
              </div>
            )}

            <DataTable
              columns={studentColumns}
              data={monitoring?.students ?? []}
              keyExtractor={(r) => r.sessionId}
              emptyTitle="No student exam sessions yet"
              emptyDescription="When students start this examination, their live status and violations will appear here."
            />
          </div>

          {/* Violation Event Audit Table */}
          <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow space-y-4">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#FFA033]" />
              <h3 className="font-display text-lg font-bold">
                Recorded Violation Events ({filteredViolations.length})
              </h3>
            </div>

            <DataTable
              columns={[
                {
                  key: 'student',
                  header: 'Student',
                  render: (v) => <span className="font-bold">{v.studentName}</span>,
                },
                {
                  key: 'type',
                  header: 'Violation Type',
                  render: (v) => (
                    <span className="rounded-lg border border-black bg-[#FFF9E8] px-2 py-0.5 font-mono text-xs font-bold">
                      {v.violationType}
                    </span>
                  ),
                },
                {
                  key: 'count',
                  header: 'Count',
                  render: (v) => (
                    <span className="font-mono text-xs font-extrabold">
                      #{v.violationCount}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (v) => <StatusBadge status={v.status} />,
                },
                {
                  key: 'time',
                  header: 'Timestamp',
                  render: (v) => (
                    <span className="text-xs text-black/75">
                      {new Date(v.timestamp).toLocaleString()}
                    </span>
                  ),
                },
              ]}
              data={filteredViolations}
              keyExtractor={(v) => v.id}
              emptyTitle="No violations recorded"
              emptyDescription="Clean examination activity so far."
            />
          </div>
        </>
      )}

      {/* Create Examination Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Proctored Examination"
        subtitle="Select coding problems and duration; anti-cheating defaults can be tuned immediately."
        size="lg"
      >
        <form onSubmit={handleCreateExam} className="space-y-4">
          {createError && (
            <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold">
              {createError}
            </div>
          )}

          <FormInput
            label="Examination Title"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            placeholder="e.g. DSA Lab Test 1"
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-black">
              Description
            </label>
            <textarea
              rows={2}
              value={examDesc}
              onChange={(e) => setExamDesc(e.target.value)}
              placeholder="Exam instructions or topics..."
              className="w-full rounded-xl border-2 border-black bg-white p-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Duration (Minutes)"
              type="number"
              min={5}
              max={300}
              value={examDuration}
              onChange={(e) => setExamDuration(Number(e.target.value) || 45)}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-black">
                Status
              </label>
              <select
                value={examStatus}
                onChange={(e) => setExamStatus(e.target.value as ExamStatus)}
                className="w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium"
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-black block">
              Select Coding Questions ({selectedQIds.length} selected)
            </label>
            <div className="max-h-52 overflow-y-auto rounded-xl border-2 border-black bg-[#FFF9E8] p-3 space-y-1.5">
              {publishedQs.map((q) => {
                const picked = selectedQIds.includes(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() =>
                      setSelectedQIds((prev) =>
                        picked ? prev.filter((x) => x !== q.id) : [...prev, q.id]
                      )
                    }
                    className={`flex w-full items-center justify-between rounded-lg border-2 px-3 py-2 text-left text-xs font-bold cursor-pointer ${
                      picked
                        ? 'border-black bg-[#8EE3C3]'
                        : 'border-transparent bg-white hover:border-black/40'
                    }`}
                  >
                    <span>
                      #{String(q.number).padStart(2, '0')} {q.title} ({q.difficulty})
                    </span>
                    {picked && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setCreateOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Examination'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
