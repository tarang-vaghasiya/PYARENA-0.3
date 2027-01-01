import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable, type Column } from '../../components/common/DataTable';
import { FormInput } from '../../components/common/FormInput';
import { Modal } from '../../components/common/Modal';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SearchBar } from '../../components/common/SearchBar';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import type { FacultyMember, RecordStatus } from '../../types';

interface FacultyFormState {
  grNumber: string;
  name: string;
  email: string;
  password: string;
  department: string;
  designation: string;
  specialization: string;
  questionsCreated: number;
  status: RecordStatus;
}

const EMPTY_FORM: FacultyFormState = {
  grNumber: '',
  name: '',
  email: '',
  password: '',
  department: 'Computer Engineering',
  designation: 'Assistant Professor',
  specialization: 'Data Structures & Algorithms',
  questionsCreated: 0,
  status: 'Active',
};

export const AdminFaculty: React.FC = () => {
  const { faculty, addFaculty, updateFaculty, deleteFaculty } = useApp();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FacultyMember | null>(null);
  const [form, setForm] = useState<FacultyFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FacultyMember | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faculty.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.grNumber.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.specialization.toLowerCase().includes(q)
    );
  }, [faculty, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      grNumber: `FAC${101 + faculty.length}`,
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (member: FacultyMember) => {
    setEditing(member);
    setForm({
      grNumber: member.grNumber,
      name: member.name,
      email: member.email ?? '',
      password: '',
      department: member.department,
      designation: member.designation,
      specialization: member.specialization,
      questionsCreated: member.questionsCreated,
      status: member.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.grNumber.trim()) return;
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
        designation: form.designation,
        specialization: form.specialization,
        questionsCreated: form.questionsCreated,
        status: form.status,
      };
      if (editing) {
        await updateFaculty(editing.id, payload);
      } else {
        await addFaculty(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save faculty member.');
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<FacultyMember>[] = [
    {
      key: 'grNumber',
      header: 'Faculty ID',
      render: (f) => (
        <span className="rounded-lg border-2 border-black bg-[#C8B6F0] px-2 py-0.5 font-mono text-xs font-bold">
          {f.grNumber}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Faculty Member',
      render: (f) => (
        <div>
          <p className="font-bold text-black">{f.name}</p>
          <p className="text-xs font-mono text-black/65">{f.email || '—'}</p>
          <p className="text-[11px] text-black/55">{f.designation}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (f) => <span className="font-semibold">{f.department}</span>,
    },
    {
      key: 'specialization',
      header: 'Specialization',
      render: (f) => <span className="text-xs font-medium text-black/80">{f.specialization}</span>,
    },
    {
      key: 'questions',
      header: 'Problems Authored',
      render: (f) => <span className="font-display font-bold">{f.questionsCreated}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (f) => <StatusBadge status={f.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (f) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(f)}
            className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFD13B] cursor-pointer"
            aria-label={`Edit ${f.name}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(f)}
            className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer"
            aria-label={`Delete ${f.name}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Faculty Management"
      subtitle="Add, edit, and manage demonstration faculty profiles in React state"
      topbarActions={
        <PrimaryButton size="sm" icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
          Add Faculty
        </PrimaryButton>
      }
    >
      <div className="mb-5 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search faculty by name, ID, department, or specialization..."
          className="max-w-md"
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(f) => f.id}
        emptyTitle="No faculty records"
        emptyDescription="Add a demonstration faculty profile to see it listed here."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Faculty Member' : 'Add Faculty Member'}
        subtitle="Saved in MongoDB — faculty can sign in with their email & password."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Faculty ID / GR Code"
              value={form.grNumber}
              onChange={(e) => setForm({ ...form, grNumber: e.target.value })}
              required
            />
            <FormInput
              label="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Dr. Meera Shah"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Auto-generated if blank"
            />
            <FormInput
              label={editing ? 'New Password (Optional)' : 'Login Password'}
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={editing ? 'Leave blank to keep current' : 'Default: Faculty@123'}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              required
            />
            <FormInput
              label="Designation"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              required
            />
          </div>

          <FormInput
            label="Specialization"
            value={form.specialization}
            onChange={(e) => setForm({ ...form, specialization: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormInput
              label="Questions Authored"
              type="number"
              min={0}
              value={form.questionsCreated}
              onChange={(e) =>
                setForm({ ...form, questionsCreated: Number(e.target.value) || 0 })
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
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Faculty'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Faculty Member?"
        size="sm"
      >
        <p className="text-sm font-medium text-black/80">
          Remove <strong>{deleteTarget?.name}</strong> from the demonstration faculty list?
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setDeleteTarget(null)}>Cancel</SecondaryButton>
          <PrimaryButton
            onClick={() => {
              if (deleteTarget) deleteFaculty(deleteTarget.id);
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
