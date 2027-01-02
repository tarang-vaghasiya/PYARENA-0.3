import React, { useMemo, useState } from 'react';
import { Pencil, Plus, ShieldAlert, ShieldCheck, Trash2, Unlock } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { FilterDropdown } from '../../components/common/FilterDropdown';
import { FormInput } from '../../components/common/FormInput';
import { Modal } from '../../components/common/Modal';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SearchBar } from '../../components/common/SearchBar';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import type { RecordStatus, Student } from '../../types';

interface StudentFormState {
  grNumber: string;
  name: string;
  email: string;
  password: string;
  department: string;
  semester: number;
  solvedCount: number;
  totalScore: number;
  streakDays: number;
  status: RecordStatus;
}

const EMPTY_FORM: StudentFormState = {
  grNumber: '',
  name: '',
  email: '',
  password: '',
  department: 'Computer Engineering',
  semester: 5,
  solvedCount: 0,
  totalScore: 0,
  streakDays: 0,
  status: 'Active',
};

export const AdminStudents: React.FC = () => {
  const {
    students,
    addStudent,
    updateStudent,
    deleteStudent,
    unblockStudent,
    blockStudent,
    refreshData,
  } = useApp();

  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(students.map((s) => s.department)))],
    [students]
  );

  const blockedCount = useMemo(
    () => students.filter((s) => s.status === 'Blocked').length,
    [students]
  );

  const handleUnblock = async (stu: Student) => {
    setUnblockingId(stu.id);
    setActionErr('');
    setActionMsg('');
    try {
      await unblockStudent(stu.id);
      setActionMsg(`Unblocked ${stu.name} (${stu.grNumber}) and reset AI strikes to 0.`);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Unable to unblock student.');
    } finally {
      setUnblockingId(null);
    }
  };

  const handleBlock = async (stu: Student) => {
    setUnblockingId(stu.id);
    setActionErr('');
    setActionMsg('');
    try {
      await blockStudent(stu.id);
      setActionMsg(`Blocked ${stu.name} (${stu.grNumber}).`);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Unable to block student.');
    } finally {
      setUnblockingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.email ?? '').toLowerCase().includes(q) ||
        s.grNumber.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'All' || s.department === deptFilter;
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [students, search, deptFilter, statusFilter]);

  const openAddModal = () => {
    setEditingStudent(null);
    setForm({
      ...EMPTY_FORM,
      grNumber: `GR2026${String(students.length + 1).padStart(3, '0')}`,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (stu: Student) => {
    setEditingStudent(stu);
    setForm({
      grNumber: stu.grNumber,
      name: stu.name,
      email: stu.email ?? '',
      password: '',
      department: stu.department,
      semester: stu.semester,
      solvedCount: stu.solvedCount,
      totalScore: stu.totalScore,
      streakDays: stu.streakDays,
      status: stu.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.grNumber.trim() || !form.name.trim()) {
      setFormError('GR Number and Student Name are required.');
      return;
    }
    if (form.password && form.password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        grNumber: form.grNumber.trim(),
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        password: form.password.trim() || undefined,
        department: form.department,
        semester: form.semester,
        solvedCount: form.solvedCount,
        totalScore: form.totalScore,
        streakDays: form.streakDays,
        status: form.status,
      };
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
      } else {
        await addStudent(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save student.');
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<Student>[] = [
    {
      key: 'grNumber',
      header: 'GR Number',
      render: (s) => (
        <span className="rounded-lg border-2 border-black bg-[#FFF9E8] px-2 py-0.5 font-mono text-xs font-bold">
          {s.grNumber}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student Name & Email',
      render: (s) => (
        <div>
          <p className="font-bold text-black">{s.name}</p>
          <p className="text-xs text-black/65 font-mono">{s.email || '—'}</p>
          <p className="text-[11px] text-black/55">{s.department}</p>
        </div>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      render: (s) => <span className="font-semibold">Sem {s.semester}</span>,
    },
    {
      key: 'solved',
      header: 'Solved',
      render: (s) => (
        <span className="font-bold text-black">{s.solvedCount} problems</span>
      ),
    },
    {
      key: 'score',
      header: 'Arena Score',
      render: (s) => (
        <span className="font-display font-bold text-black">{s.totalScore} pts</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <div className="space-y-1">
          <StatusBadge status={s.status} />
          {(s.aiStrikeCount ?? 0) > 0 && (
            <p className="font-mono text-[10px] font-bold text-black/70">
              AI Strikes: {s.aiStrikeCount}/3
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex items-center gap-1.5">
          {s.status === 'Blocked' || s.status === 'Inactive' ? (
            <button
              type="button"
              disabled={unblockingId === s.id}
              onClick={() => void handleUnblock(s)}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-[#8EE3C3] px-2.5 py-1 text-xs font-extrabold text-black hover:bg-[#FFD13B] disabled:opacity-50 cursor-pointer"
              title="Unblock student account"
            >
              <Unlock className="w-3.5 h-3.5" />
              {unblockingId === s.id ? '...' : 'Unblock'}
            </button>
          ) : (
            <button
              type="button"
              disabled={unblockingId === s.id}
              onClick={() => void handleBlock(s)}
              className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FF7A70] disabled:opacity-50 cursor-pointer"
              title="Block student"
              aria-label={`Block ${s.name}`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openEditModal(s)}
            className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFD13B] cursor-pointer"
            title="Edit student"
            aria-label={`Edit ${s.name}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(s)}
            className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer"
            title="Delete student"
            aria-label={`Delete ${s.name}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Student Directory"
      subtitle={`Showing ${filtered.length} of ${students.length} registered students in MongoDB`}
      topbarActions={
        <div className="flex items-center gap-2">
          <SecondaryButton size="sm" onClick={() => void refreshData()}>
            Refresh List
          </SecondaryButton>
          <PrimaryButton
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={openAddModal}
          >
            Add Student
          </PrimaryButton>
        </div>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by GR number, name, or department..."
          className="w-full sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Dept"
            value={deptFilter}
            onChange={setDeptFilter}
            options={departments.map((d) => ({ label: d, value: d }))}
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

      {blockedCount > 0 && statusFilter !== 'Blocked' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-black bg-[#FF7A70]/35 px-4 py-3 text-xs font-bold">
          <span className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {blockedCount} student account(s) currently Blocked (3+ AI-flagged submissions).
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter('Blocked')}
            className="rounded-lg border-2 border-black bg-white px-3 py-1 text-xs font-extrabold hover:bg-[#FFD13B] cursor-pointer"
          >
            View Blocked Students
          </button>
        </div>
      )}

      {actionMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border-2 border-black bg-[#8EE3C3] px-4 py-2.5 text-xs font-bold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {actionMsg}
        </div>
      )}
      {actionErr && (
        <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] px-4 py-2.5 text-xs font-bold">
          {actionErr}
        </div>
      )}

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(s) => s.id}
        emptyTitle="No matching students"
        emptyDescription="Try clearing the search bar or add a new demonstration student record."
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? 'Edit Student Account' : 'Add Student Account'}
        subtitle="Saved directly in MongoDB — visible across all computers immediately."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="GR Number"
              value={form.grNumber}
              onChange={(e) => setForm({ ...form, grNumber: e.target.value })}
              placeholder="e.g. GR2026021"
              required
            />
            <FormInput
              label="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Riya Patel"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Auto-generated if left blank"
            />
            <FormInput
              label={editingStudent ? 'New Password (Optional)' : 'Login Password'}
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={editingStudent ? 'Leave blank to keep current' : 'Default: Student@123'}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-black">
                Department
              </label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              >
                <option>Computer Engineering</option>
                <option>Information Technology</option>
                <option>AI & Data Science</option>
                <option>Electronics & CS</option>
              </select>
            </div>

            <FormInput
              label="Semester"
              type="number"
              min={1}
              max={8}
              value={form.semester}
              onChange={(e) =>
                setForm({ ...form, semester: Number(e.target.value) || 1 })
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormInput
              label="Solved Count"
              type="number"
              min={0}
              value={form.solvedCount}
              onChange={(e) =>
                setForm({ ...form, solvedCount: Number(e.target.value) || 0 })
              }
            />
            <FormInput
              label="Total Score"
              type="number"
              min={0}
              value={form.totalScore}
              onChange={(e) =>
                setForm({ ...form, totalScore: Number(e.target.value) || 0 })
              }
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-black">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as RecordStatus })
                }
                className="w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              >
                <option value="Active">Active</option>
                <option value="Blocked">Blocked</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Add Student'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Demo Student?"
        size="sm"
      >
        <p className="text-sm font-medium text-black/80">
          Are you sure you want to remove{' '}
          <strong>
            {deleteTarget?.name} ({deleteTarget?.grNumber})
          </strong>{' '}
          from the demonstration list?
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setDeleteTarget(null)}>Cancel</SecondaryButton>
          <PrimaryButton
            onClick={() => {
              if (deleteTarget) deleteStudent(deleteTarget.id);
              setDeleteTarget(null);
            }}
          >
            Confirm Delete
          </PrimaryButton>
        </div>
      </Modal>
    </AdminLayout>
  );
};
