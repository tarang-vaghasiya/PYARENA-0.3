import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Download,
  Eye,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  Unlock,
  Users,
} from 'lucide-react';
import { FilterDropdown } from '../common/FilterDropdown';
import { Modal } from '../common/Modal';
import { SearchBar } from '../common/SearchBar';
import { SecondaryButton } from '../common/SecondaryButton';
import { StatusBadge } from '../common/StatusBadge';
import { StatCard } from '../dashboard/StatCard';
import { useApp } from '../../context/AppContext';
import {
  facultyApi,
  type AiSignalLevel,
  type StudentProgressRow,
} from '../../services/facultyApi';
import { formatRelativeTime } from '../../utils/helpers';

const AI_BADGE_STYLES: Record<AiSignalLevel, string> = {
  High: 'bg-[#FFA033] text-black',
  Medium: 'bg-[#FFD13B] text-black',
  Low: 'bg-[#8EE3C3] text-black',
  'No Data': 'bg-[#FFF9E8] text-black/65',
};

export const AllStudentsProgressView: React.FC = () => {
  const { studentGroups, unblockStudent } = useApp();
  const [rows, setRows] = useState<StudentProgressRow[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [groupFilter, setGroupFilter] = useState('All');
  const [aiFilter, setAiFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<StudentProgressRow | null>(null);

  const loadProgress = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await facultyApi.getStudentProgress();
      setRows(res.students);
      setDisclaimer(res.disclaimer);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load student progress data.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProgress();
  }, []);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.department))).filter(Boolean);
    return [{ label: 'All', value: 'All' }, ...unique.map((d) => ({ label: d, value: d }))];
  }, [rows]);

  const groupOptions = useMemo(
    () => [
      { label: 'All Groups', value: 'All' },
      ...studentGroups.map((g) => ({ label: `${g.name} (${g.code})`, value: g.id })),
    ],
    [studentGroups]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.grNumber.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q);
      const matchDept = departmentFilter === 'All' || r.department === departmentFilter;
      const matchGroup =
        groupFilter === 'All' || r.groups.some((g) => g.id === groupFilter);
      const matchAi = aiFilter === 'All' || r.aiCheck.level === aiFilter;
      const matchStatus = statusFilter === 'All' || r.status === statusFilter;
      return matchSearch && matchDept && matchGroup && matchAi && matchStatus;
    });
  }, [rows, search, departmentFilter, groupFilter, aiFilter, statusFilter]);

  const blockedCount = useMemo(
    () => rows.filter((r) => r.status === 'Blocked').length,
    [rows]
  );

  const handleUnblock = async (stu: StudentProgressRow) => {
    setUnblockingId(stu.id);
    setError('');
    setActionMsg('');
    try {
      await unblockStudent(stu.id);
      setRows((prev) =>
        prev.map((item) =>
          item.id === stu.id
            ? { ...item, status: 'Active', aiStrikeCount: 0, blockedReason: '' }
            : item
        )
      );
      if (selected?.id === stu.id) {
        setSelected((prev) =>
          prev
            ? { ...prev, status: 'Active', aiStrikeCount: 0, blockedReason: '' }
            : prev
        );
      }
      setActionMsg(`Unblocked ${stu.name} (${stu.grNumber}) and reset AI strikes to 0.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unblock student.');
    } finally {
      setUnblockingId(null);
    }
  };

  const avgProgress = useMemo(() => {
    if (filtered.length === 0) return 0;
    return Math.round(
      filtered.reduce((acc, r) => acc + r.progressPct, 0) / filtered.length
    );
  }, [filtered]);

  const highAiCount = useMemo(
    () => filtered.filter((r) => r.aiCheck.level === 'High').length,
    [filtered]
  );

  const totalAccepted = useMemo(
    () => filtered.reduce((acc, r) => acc + r.acceptedSubmissions, 0),
    [filtered]
  );

  const handleExportCsv = () => {
    const headers = [
      'GR Number',
      'Name',
      'Department',
      'Semester',
      'Solved',
      'Total Published',
      'Progress (%)',
      'Easy Solved',
      'Medium Solved',
      'Hard Solved',
      'Pass Rate (%)',
      'Arena Points',
      'AI Signal Level',
      'AI Signal Score',
      'Flagged Submissions',
    ];
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const csvRows = filtered.map((r) =>
      [
        r.grNumber,
        r.name,
        r.department,
        r.semester,
        r.solvedCount,
        r.totalPublished,
        r.progressPct,
        r.difficultyBreakdown.Easy.solved,
        r.difficultyBreakdown.Medium.solved,
        r.difficultyBreakdown.Hard.solved,
        r.passRate,
        r.totalScore,
        r.aiCheck.level,
        r.aiCheck.score,
        r.aiCheck.flaggedSubmissions,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.map(escape).join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pyarena-student-progress-ai-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <SecondaryButton
          size="sm"
          icon={<RefreshCw className="w-4 h-4" />}
          onClick={() => void loadProgress()}
        >
          Refresh
        </SecondaryButton>
        <SecondaryButton
          size="sm"
          variant="mint"
          icon={<Download className="w-4 h-4" />}
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
        >
          Export CSV
        </SecondaryButton>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Students Tracked"
          value={filtered.length}
          helper="Showing matching students"
          icon={<Users className="w-5 h-5 text-black" />}
          accent="mint"
        />
        <StatCard
          label="Avg. Progress"
          value={`${avgProgress}%`}
          helper="Overall published problems solved"
          icon={<Target className="w-5 h-5 text-black" />}
          accent="yellow"
        />
        <StatCard
          label="High AI Signal"
          value={highAiCount}
          helper="Heuristic style estimate to review"
          icon={<Bot className="w-5 h-5 text-black" />}
          accent="orange"
        />
        <StatCard
          label="Accepted Runs"
          value={totalAccepted}
          helper="Across displayed students"
          icon={<CheckCircle2 className="w-5 h-5 text-black" />}
          accent="lilac"
        />
      </div>

      {/* Honest Disclaimer */}
      <div className="rounded-2xl border-2 border-black bg-[#FFF9E8] p-3.5 flex items-start gap-2.5 neo-shadow-sm">
        <Info className="w-4 h-4 text-black shrink-0 mt-0.5" />
        <p className="text-xs font-semibold text-black/80 leading-relaxed">
          {disclaimer ||
            'AI-usage indicators are automated heuristic estimates based on code style patterns (comments, docstrings, type hints, structure). They are NOT definitive proof of AI use and should be reviewed by faculty alongside student viva/code walkthrough.'}
        </p>
      </div>

      {blockedCount > 0 && statusFilter !== 'Blocked' && (
        <div className="rounded-2xl border-2 border-black bg-[#FF7A70]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {blockedCount} student account(s) automatically blocked after 3+ AI-flagged submissions.
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter('Blocked')}
            className="rounded-lg border-2 border-black bg-white px-3 py-1 text-xs font-extrabold hover:bg-[#FFD13B] cursor-pointer"
          >
            Filter Blocked Students
          </button>
        </div>
      )}

      {actionMsg && (
        <div className="rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {actionMsg}
        </div>
      )}

      {error && (
        <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 text-sm font-bold">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm xl:flex-row xl:items-center xl:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search student name, GR number, email, or department..."
          className="w-full xl:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Department"
            value={departmentFilter}
            onChange={setDepartmentFilter}
            options={departments}
          />
          <FilterDropdown
            label="Group"
            value={groupFilter}
            onChange={setGroupFilter}
            options={groupOptions}
          />
          <FilterDropdown
            label="AI Signal"
            value={aiFilter}
            onChange={setAiFilter}
            options={[
              { label: 'All Levels', value: 'All' },
              { label: 'High Signal', value: 'High' },
              { label: 'Medium Signal', value: 'Medium' },
              { label: 'Low Signal', value: 'Low' },
              { label: 'No Data', value: 'No Data' },
            ]}
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: 'All', value: 'All' },
              { label: 'Active', value: 'Active' },
              { label: 'Blocked', value: 'Blocked' },
              { label: 'Inactive', value: 'Inactive' },
            ]}
          />
        </div>
      </div>

      {/* Progress Bars List */}
      {loading ? (
        <div className="rounded-2xl border-2 border-black bg-white p-8 text-center text-sm font-bold neo-shadow">
          Loading student progress bars &amp; AI signal checks...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-black bg-white p-8 text-center neo-shadow">
          <p className="font-display text-base font-bold">No students match current filters</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((stu) => {
            const easyPct = Math.round(
              (stu.difficultyBreakdown.Easy.solved /
                Math.max(1, stu.difficultyBreakdown.Easy.total)) *
                100
            );
            const medPct = Math.round(
              (stu.difficultyBreakdown.Medium.solved /
                Math.max(1, stu.difficultyBreakdown.Medium.total)) *
                100
            );
            const hardPct = Math.round(
              (stu.difficultyBreakdown.Hard.solved /
                Math.max(1, stu.difficultyBreakdown.Hard.total)) *
                100
            );

            return (
              <div
                key={stu.id}
                className="rounded-2xl border-2 border-black bg-white p-4 sm:p-5 neo-shadow-sm space-y-3"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  {/* Identity */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-black">
                        {stu.name}
                      </h3>
                      <span className="rounded-md border border-black bg-[#FFF9E8] px-2 py-0.5 font-mono text-[11px] font-bold">
                        {stu.grNumber}
                      </span>
                      <StatusBadge status={stu.status} />
                    </div>
                    <p className="text-xs font-medium text-black/65 mt-0.5">
                      {stu.department} • Sem {stu.semester} • {stu.totalScore} pts •{' '}
                      {stu.passRate}% pass ({stu.acceptedSubmissions}/{stu.totalSubmissions})
                    </p>
                  </div>

                  {/* AI Signal Badge + Unblock + Inspect */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(stu.status === 'Blocked' || stu.status === 'Inactive') && (
                      <button
                        type="button"
                        disabled={unblockingId === stu.id}
                        onClick={() => void handleUnblock(stu)}
                        className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-[#8EE3C3] px-3 py-1 text-xs font-extrabold hover:bg-[#FFD13B] disabled:opacity-50 cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        {unblockingId === stu.id ? 'Unblocking...' : 'Unblock Student'}
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-black px-3 py-1 text-xs font-extrabold ${AI_BADGE_STYLES[stu.aiCheck.level]}`}
                    >
                      {stu.aiCheck.level === 'High' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Bot className="w-3.5 h-3.5" />
                      )}
                      AI Signal: {stu.aiCheck.level}
                      {stu.aiCheck.level !== 'No Data' ? ` (${stu.aiCheck.score}%)` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelected(stu)}
                      className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                  </div>
                </div>

                {/* Main Overall Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span>Overall Progress</span>
                    <span className="font-mono">
                      {stu.solvedCount} / {stu.totalPublished} solved ({stu.progressPct}%)
                    </span>
                  </div>
                  <div className="h-4 w-full overflow-hidden rounded-full border-2 border-black bg-[#FFF9E8]">
                    <div
                      className="h-full bg-[#8EE3C3] transition-all"
                      style={{ width: `${stu.progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Easy / Medium / Hard Mini Progress Bars */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold mb-0.5">
                      <span>Easy</span>
                      <span className="font-mono">
                        {stu.difficultyBreakdown.Easy.solved}/{stu.difficultyBreakdown.Easy.total}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full border border-black bg-[#FFF9E8]">
                      <div
                        className="h-full bg-[#8EE3C3]"
                        style={{ width: `${easyPct}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold mb-0.5">
                      <span>Medium</span>
                      <span className="font-mono">
                        {stu.difficultyBreakdown.Medium.solved}/{stu.difficultyBreakdown.Medium.total}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full border border-black bg-[#FFF9E8]">
                      <div
                        className="h-full bg-[#FFD13B]"
                        style={{ width: `${medPct}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold mb-0.5">
                      <span>Hard</span>
                      <span className="font-mono">
                        {stu.difficultyBreakdown.Hard.solved}/{stu.difficultyBreakdown.Hard.total}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full border border-black bg-[#FFF9E8]">
                      <div
                        className="h-full bg-[#FFA033]"
                        style={{ width: `${hardPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} — Progress & AI Signal` : ''}
        subtitle={
          selected
            ? `${selected.grNumber} • ${selected.department} (Sem ${selected.semester})`
            : ''
        }
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border-2 border-black bg-[#8EE3C3] p-3">
                <p className="text-[11px] font-bold uppercase text-black/65">Progress</p>
                <p className="font-display text-xl font-bold">{selected.progressPct}%</p>
              </div>
              <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3">
                <p className="text-[11px] font-bold uppercase text-black/65">Pass Rate</p>
                <p className="font-display text-xl font-bold">{selected.passRate}%</p>
              </div>
              <div className="rounded-xl border-2 border-black bg-[#C8B6F0] p-3">
                <p className="text-[11px] font-bold uppercase text-black/65">Submissions</p>
                <p className="font-display text-xl font-bold">{selected.totalSubmissions}</p>
              </div>
              <div
                className={`rounded-xl border-2 border-black p-3 ${AI_BADGE_STYLES[selected.aiCheck.level]}`}
              >
                <p className="text-[11px] font-bold uppercase text-black/65">AI Signal</p>
                <p className="font-display text-xl font-bold">
                  {selected.aiCheck.level}
                  {selected.aiCheck.level !== 'No Data' ? ` ${selected.aiCheck.score}%` : ''}
                </p>
              </div>
            </div>

            <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-4 space-y-2">
              <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
                <Bot className="w-4 h-4" />
                Observed Style Signals (Heuristic Estimate Only)
              </h3>
              {selected.aiCheck.signals.length === 0 ? (
                <p className="text-xs text-black/70">
                  No notable AI-style code patterns detected across recent submissions.
                </p>
              ) : (
                <ul className="list-disc pl-5 space-y-1 text-xs font-semibold text-black/85">
                  {selected.aiCheck.signals.map((sig, idx) => (
                    <li key={idx}>{sig}</li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-black/60 pt-1">
                Flagged submissions: <strong>{selected.aiCheck.flaggedSubmissions}</strong> of{' '}
                {selected.totalSubmissions} • AI Strikes: <strong>{selected.aiStrikeCount ?? 0}/3</strong>
              </p>
            </div>

            {(selected.status === 'Blocked' || selected.status === 'Inactive') && (
              <div className="rounded-xl border-2 border-black bg-[#FF7A70]/35 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-black">
                    Account Status: {selected.status}
                  </p>
                  <p className="text-xs font-medium text-black/80">
                    {selected.blockedReason ||
                      'Blocked after 3 or more AI-flagged submissions.'}
                  </p>
                </div>
                <SecondaryButton
                  size="sm"
                  variant="mint"
                  disabled={unblockingId === selected.id}
                  onClick={() => void handleUnblock(selected)}
                  icon={<Unlock className="w-3.5 h-3.5" />}
                >
                  {unblockingId === selected.id ? 'Unblocking...' : 'Unblock Student'}
                </SecondaryButton>
              </div>
            )}

            {selected.aiCheck.flaggedSamples.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-black/70">
                  Submissions Worth Reviewing
                </h3>
                {selected.aiCheck.flaggedSamples.map((sample) => (
                  <div
                    key={sample.submissionId}
                    className="rounded-xl border-2 border-black bg-white p-3 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold">
                        {sample.questionTitle} ({sample.language})
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md border border-black px-2 py-0.5 text-[10px] font-bold ${AI_BADGE_STYLES[sample.aiLevel]}`}
                        >
                          {sample.aiLevel} ({sample.aiScore}%)
                        </span>
                        <span className="text-[11px] text-black/55">
                          {formatRelativeTime(sample.submittedAt)}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-black/75">
                      {sample.signals.join(' • ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
