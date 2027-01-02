import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Eye, RefreshCw, TrendingUp, Trophy, Users } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { Modal } from '../../components/common/Modal';
import { SearchBar } from '../../components/common/SearchBar';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StatCard } from '../../components/dashboard/StatCard';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';
import { facultyApi, type FacultyStudentSummary } from '../../services/facultyApi';
import { formatRelativeTime } from '../../utils/helpers';

export const FacultyStudents: React.FC = () => {
  const { studentGroups } = useApp();
  const [students, setStudents] = useState<FacultyStudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [groupFilter, setGroupFilter] = useState('All');
  const [selected, setSelected] = useState<FacultyStudentSummary | null>(null);

  const loadStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await facultyApi.getStudents();
      setStudents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudents();
  }, []);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(students.map((s) => s.department))).filter(Boolean);
    return [{ label: 'All', value: 'All' }, ...unique.map((d) => ({ label: d, value: d }))];
  }, [students]);

  const groupOptions = useMemo(
    () => [
      { label: 'All Groups', value: 'All' },
      ...studentGroups.map((g) => ({ label: `${g.name} (${g.code})`, value: g.id })),
    ],
    [studentGroups]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.grNumber.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q);
      const matchDept = departmentFilter === 'All' || s.department === departmentFilter;
      const matchGroup =
        groupFilter === 'All' || s.groups.some((g) => g.id === groupFilter);
      return matchSearch && matchDept && matchGroup;
    });
  }, [students, search, departmentFilter, groupFilter]);

  const avgPassRate = useMemo(() => {
    const withSubs = filtered.filter((s) => s.totalSubmissions > 0);
    if (withSubs.length === 0) return 0;
    return Math.round(
      withSubs.reduce((acc, s) => acc + s.passRate, 0) / withSubs.length
    );
  }, [filtered]);

  const activeCount = useMemo(
    () => filtered.filter((s) => s.status === 'Active').length,
    [filtered]
  );

  const totalSolved = useMemo(
    () => filtered.reduce((acc, s) => acc + s.solvedCount, 0),
    [filtered]
  );

  const handleExportCsv = () => {
    const headers = [
      'GR Number',
      'Name',
      'Email',
      'Department',
      'Semester',
      'Solved',
      'Total Score',
      'Total Submissions',
      'Accepted',
      'Pass Rate (%)',
      'Preferred Language',
      'Groups',
      'Status',
    ];
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filtered.map((s) =>
      [
        s.grNumber,
        s.name,
        s.email,
        s.department,
        s.semester,
        s.solvedCount,
        s.totalScore,
        s.totalSubmissions,
        s.acceptedSubmissions,
        s.passRate,
        s.preferredLanguage,
        s.groups.map((g) => g.name).join('; '),
        s.status,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pyarena-faculty-students.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: Column<FacultyStudentSummary>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (s) => (
        <div>
          <p className="font-bold text-black">{s.name}</p>
          <p className="font-mono text-xs text-black/60">{s.grNumber}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Dept / Sem',
      render: (s) => (
        <div>
          <p className="text-xs font-bold">{s.department}</p>
          <p className="text-xs text-black/60">Sem {s.semester}</p>
        </div>
      ),
    },
    {
      key: 'groups',
      header: 'Groups',
      render: (s) =>
        s.groups.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {s.groups.map((g) => (
              <span
                key={g.id}
                className="rounded-md border border-black bg-[#C8B6F0] px-2 py-0.5 text-[11px] font-bold"
              >
                {g.code || g.name}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-black/45">—</span>
        ),
    },
    {
      key: 'score',
      header: 'Solved / Pts',
      render: (s) => (
        <div>
          <p className="font-mono text-xs font-bold">{s.solvedCount} solved</p>
          <p className="text-xs text-black/60">{s.totalScore} pts</p>
        </div>
      ),
    },
    {
      key: 'passRate',
      header: 'Pass Rate',
      render: (s) => (
        <span className="font-mono text-xs font-bold">
          {s.totalSubmissions > 0 ? `${s.passRate}% (${s.acceptedSubmissions}/${s.totalSubmissions})` : 'No runs'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: 'actions',
      header: 'Details',
      render: (s) => (
        <button
          type="button"
          onClick={() => setSelected(s)}
          className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-[#FFD13B] cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      ),
    },
  ];

  return (
    <FacultyLayout
      title="Student Directory"
      subtitle="Track cohort progress, submission accuracy, and export reports (read-only view)"
      topbarActions={
        <div className="flex items-center gap-2">
          <SecondaryButton
            size="sm"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => void loadStudents()}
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
      }
    >
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students Shown" value={filtered.length} helper="Matching current filters" icon={<Users className="w-5 h-5 text-black" />} accent="mint" />
        <StatCard label="Active Accounts" value={activeCount} helper="Currently enabled students" icon={<CheckCircle2 className="w-5 h-5 text-black" />} accent="yellow" />
        <StatCard label="Total Solved" value={totalSolved} helper="Across filtered cohort" icon={<Trophy className="w-5 h-5 text-black" />} accent="lilac" />
        <StatCard label="Avg. Pass Rate" value={`${avgPassRate}%`} helper="Students with submissions" icon={<TrendingUp className="w-5 h-5 text-black" />} accent="orange" />
      </div>

      {error && (
        <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] p-3.5 text-sm font-bold">
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search name, GR number, email, or department..."
          className="w-full lg:max-w-sm"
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
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border-2 border-black bg-white p-8 text-center text-sm font-bold neo-shadow">
          Loading student performance metrics...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          keyExtractor={(s) => s.id}
          emptyTitle="No students found"
        />
      )}

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? selected.name : ''}
        subtitle={selected ? `${selected.grNumber} • ${selected.department} (Sem ${selected.semester})` : ''}
        size="md"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3">
                <p className="text-[11px] font-bold uppercase text-black/60">Solved</p>
                <p className="font-display text-xl font-bold">{selected.solvedCount}</p>
              </div>
              <div className="rounded-xl border-2 border-black bg-[#8EE3C3] p-3">
                <p className="text-[11px] font-bold uppercase text-black/60">Score</p>
                <p className="font-display text-xl font-bold">{selected.totalScore}</p>
              </div>
              <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3">
                <p className="text-[11px] font-bold uppercase text-black/60">Pass Rate</p>
                <p className="font-display text-xl font-bold">{selected.passRate}%</p>
              </div>
              <div className="rounded-xl border-2 border-black bg-[#C8B6F0] p-3">
                <p className="text-[11px] font-bold uppercase text-black/60">Streak</p>
                <p className="font-display text-xl font-bold">{selected.streakDays}d</p>
              </div>
            </div>

            <div className="rounded-xl border-2 border-black bg-white p-4 space-y-2 text-xs font-medium">
              <div className="flex justify-between gap-4">
                <span className="font-bold text-black/65">Email</span>
                <span className="font-mono">{selected.email || '—'}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-bold text-black/65">Preferred Language</span>
                <span className="font-bold">{selected.preferredLanguage}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-bold text-black/65">Submissions</span>
                <span className="font-mono font-bold">
                  {selected.acceptedSubmissions} accepted / {selected.totalSubmissions} total
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-bold text-black/65">Last Active</span>
                <span>
                  {selected.lastSubmittedAt
                    ? formatRelativeTime(selected.lastSubmittedAt)
                    : 'No submissions yet'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-bold text-black/65">Joined</span>
                <span>{selected.joinedAt}</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-black/70 mb-2">
                Assigned Groups
              </p>
              {selected.groups.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selected.groups.map((g) => (
                    <span
                      key={g.id}
                      className="rounded-lg border-2 border-black bg-[#C8B6F0] px-3 py-1 text-xs font-bold"
                    >
                      {g.name} ({g.code})
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-black/60">Not assigned to any student group yet.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </FacultyLayout>
  );
};
