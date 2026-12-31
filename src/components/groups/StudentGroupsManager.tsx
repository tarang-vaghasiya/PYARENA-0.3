import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Pencil,
  Plus,
  Trash2,
  UserMinus,
  UsersRound,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Role, Student, StudentGroup } from '../../types';
import { EmptyState } from '../common/EmptyState';
import { FilterDropdown } from '../common/FilterDropdown';
import { FormInput } from '../common/FormInput';
import { Modal } from '../common/Modal';
import { PrimaryButton } from '../common/PrimaryButton';
import { SearchBar } from '../common/SearchBar';
import { SecondaryButton } from '../common/SecondaryButton';
import { StatusBadge } from '../common/StatusBadge';

interface StudentGroupsManagerProps {
  actorRole: Extract<Role, 'admin' | 'faculty'>;
  actorName: string;
}

interface GroupFormState {
  name: string;
  code: string;
  description: string;
  department: string;
  semester: string;
  accent: StudentGroup['accent'];
  studentIds: string[];
}

const ACCENT_BG: Record<StudentGroup['accent'], string> = {
  mint: 'bg-[#8EE3C3]',
  yellow: 'bg-[#FFD13B]',
  lilac: 'bg-[#C8B6F0]',
  orange: 'bg-[#FFA033]',
};

const DEPARTMENTS = [
  'All Departments',
  'Computer Engineering',
  'Information Technology',
  'AI & Data Science',
  'Electronics & CS',
];

export const StudentGroupsManager: React.FC<StudentGroupsManagerProps> = ({
  actorRole,
  actorName,
}) => {
  const {
    students,
    studentGroups,
    addStudentGroup,
    updateStudentGroup,
    deleteStudentGroup,
  } = useApp();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [creatorFilter, setCreatorFilter] = useState('All');

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<StudentGroup | null>(null);
  const [form, setForm] = useState<GroupFormState>({
    name: '',
    code: '',
    description: '',
    department: 'Computer Engineering',
    semester: '5',
    accent: 'mint',
    studentIds: [],
  });
  const [formError, setFormError] = useState('');

  // Student picker search & dept inside modal
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerDept, setPickerDept] = useState('All');

  // View Members Modal
  const [viewingGroupId, setViewingGroupId] = useState<string | null>(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<StudentGroup | null>(null);

  const studentById = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return studentGroups.filter((g) => {
      const matchSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.code.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.createdBy.toLowerCase().includes(q);
      const matchDept = deptFilter === 'All' || g.department === deptFilter;
      const matchCreator =
        creatorFilter === 'All' || g.createdByRole === creatorFilter;
      return matchSearch && matchDept && matchCreator;
    });
  }, [studentGroups, search, deptFilter, creatorFilter]);

  const pickerStudents = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.grNumber.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q);
      const matchDept = pickerDept === 'All' || s.department === pickerDept;
      return matchSearch && matchDept;
    });
  }, [students, pickerSearch, pickerDept]);

  const viewingGroup = useMemo(
    () => studentGroups.find((g) => g.id === viewingGroupId) ?? null,
    [studentGroups, viewingGroupId]
  );

  const openCreateModal = () => {
    setEditingGroup(null);
    setForm({
      name: '',
      code: `GRP-${String(studentGroups.length + 1).padStart(2, '0')}`,
      description: '',
      department: 'Computer Engineering',
      semester: '5',
      accent: actorRole === 'admin' ? 'orange' : 'lilac',
      studentIds: [],
    });
    setPickerSearch('');
    setPickerDept('All');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (group: StudentGroup) => {
    setEditingGroup(group);
    setForm({
      name: group.name,
      code: group.code,
      description: group.description,
      department: group.department,
      semester: String(group.semester),
      accent: group.accent,
      studentIds: [...group.studentIds],
    });
    setPickerSearch('');
    setPickerDept('All');
    setFormError('');
    setFormOpen(true);
  };

  const toggleStudentSelection = (studentId: string) => {
    setForm((prev) => {
      const exists = prev.studentIds.includes(studentId);
      return {
        ...prev,
        studentIds: exists
          ? prev.studentIds.filter((id) => id !== studentId)
          : [...prev.studentIds, studentId],
      };
    });
  };

  const selectAllVisible = () => {
    const visibleIds = pickerStudents.map((s) => s.id);
    setForm((prev) => ({
      ...prev,
      studentIds: Array.from(new Set([...prev.studentIds, ...visibleIds])),
    }));
  };

  const clearSelection = () => {
    setForm((prev) => ({ ...prev, studentIds: [] }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      setFormError('Group Name and Group Code are required.');
      return;
    }
    if (form.studentIds.length === 0) {
      setFormError('Please select at least one student for this group.');
      return;
    }

    const parsedSemester: number | 'Mixed' =
      form.semester === 'Mixed' ? 'Mixed' : Number(form.semester) || 5;

    if (editingGroup) {
      updateStudentGroup(
        editingGroup.id,
        {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          description: form.description.trim() || 'Student coding cohort.',
          department: form.department,
          semester: parsedSemester,
          accent: form.accent,
          studentIds: form.studentIds,
        },
        actorName,
        actorRole
      );
    } else {
      addStudentGroup({
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || 'Student coding cohort.',
        department: form.department,
        semester: parsedSemester,
        accent: form.accent,
        studentIds: form.studentIds,
        createdBy: actorName,
        createdByRole: actorRole,
      });
    }

    setFormOpen(false);
  };

  const handleRemoveSingleMember = (group: StudentGroup, studentId: string) => {
    updateStudentGroup(
      group.id,
      { studentIds: group.studentIds.filter((id) => id !== studentId) },
      actorName,
      actorRole
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Action & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search groups by name, code, or creator..."
          className="w-full lg:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Dept"
            value={deptFilter}
            onChange={setDeptFilter}
            options={[
              { label: 'All', value: 'All' },
              ...DEPARTMENTS.map((d) => ({ label: d, value: d })),
            ]}
          />
          <FilterDropdown
            label="Creator"
            value={creatorFilter}
            onChange={setCreatorFilter}
            options={[
              { label: 'All Roles', value: 'All' },
              { label: 'Admin', value: 'admin' },
              { label: 'Faculty', value: 'faculty' },
            ]}
          />
          <PrimaryButton
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={openCreateModal}
          >
            Create Group
          </PrimaryButton>
        </div>
      </div>

      {/* Groups Grid */}
      {filteredGroups.length === 0 ? (
        <EmptyState
          title="No student groups found"
          description="Create a new student group or adjust your search and filters."
          icon={<UsersRound className="w-6 h-6 text-black" />}
          action={
            <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={openCreateModal}>
              Create Student Group
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredGroups.map((group) => {
            const members = group.studentIds
              .map((id) => studentById.get(id))
              .filter((s): s is Student => Boolean(s));

            const avgSolved =
              members.length > 0
                ? Math.round(
                    members.reduce((sum, m) => sum + m.solvedCount, 0) / members.length
                  )
                : 0;

            return (
              <div
                key={group.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-black bg-white p-5 neo-shadow neo-card-hover"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`rounded-lg border-2 border-black px-2.5 py-0.5 font-mono text-xs font-extrabold ${ACCENT_BG[group.accent]}`}
                      >
                        {group.code}
                      </span>
                      <StatusBadge status={group.createdByRole.toUpperCase()} />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-black bg-[#FFF9E8] px-2.5 py-0.5 text-xs font-extrabold">
                      <UsersRound className="w-3.5 h-3.5" />
                      {members.length} Students
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-black">
                    {group.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-black/70 line-clamp-2">
                    {group.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className="rounded-md border border-black bg-[#FFF9E8] px-2 py-0.5">
                      {group.department}
                    </span>
                    <span className="rounded-md border border-black bg-[#FFF9E8] px-2 py-0.5">
                      {group.semester === 'Mixed' ? 'Mixed Semesters' : `Sem ${group.semester}`}
                    </span>
                    <span className="rounded-md border border-black bg-[#8EE3C3] px-2 py-0.5">
                      Avg {avgSolved} Solved
                    </span>
                  </div>

                  {/* Member Chips Preview */}
                  <div className="mt-4 pt-3 border-t border-black/15">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-black/55 mb-2">
                      Group Members
                    </p>
                    {members.length === 0 ? (
                      <p className="text-xs italic text-black/55">No students assigned</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {members.slice(0, 4).map((m) => (
                          <span
                            key={m.id}
                            className="rounded-lg border border-black bg-white px-2 py-0.5 text-[11px] font-semibold"
                          >
                            {m.name}
                          </span>
                        ))}
                        {members.length > 4 && (
                          <span className="rounded-lg border border-black bg-[#FFD13B] px-2 py-0.5 text-[11px] font-extrabold">
                            +{members.length - 4} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-black/15 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-black/60 truncate">
                    By {group.createdBy}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewingGroupId(group.id)}
                      className="inline-flex items-center gap-1 rounded-lg border-2 border-black bg-[#FFF9E8] px-2.5 py-1 text-xs font-bold hover:bg-[#8EE3C3] cursor-pointer"
                      title="View members"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Members
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(group)}
                      className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFD13B] cursor-pointer"
                      title="Edit group"
                      aria-label={`Edit ${group.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(group)}
                      className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer"
                      title="Delete group"
                      aria-label={`Delete ${group.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Group Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingGroup ? 'Edit Student Group' : 'Create Student Group'}
        subtitle="Organize students into lab batches, study cohorts, or contest groups (in-memory React state)."
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FormInput
                label="Group Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. CE Sem-5 Lab Batch B"
                required
              />
            </div>
            <FormInput
              label="Group Code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="e.g. CE5-B"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-black">
                Department
              </label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-black">
                Semester
              </label>
              <select
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="w-full rounded-xl border-2 border-black bg-white px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
              >
                <option value="Mixed">Mixed Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-black">
                Tag Color
              </label>
              <div className="grid grid-cols-4 gap-2 pt-1">
                {(['mint', 'orange', 'yellow', 'lilac'] as StudentGroup['accent'][]).map(
                  (color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, accent: color })}
                      className={`h-9 rounded-xl border-2 border-black capitalize text-[10px] font-extrabold cursor-pointer ${
                        ACCENT_BG[color]
                      } ${form.accent === color ? 'ring-2 ring-black ring-offset-1' : 'opacity-70'}`}
                    >
                      {color}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          <FormInput
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief purpose of this student group..."
          />

          {/* Interactive Student Picker */}
          <div className="rounded-2xl border-2 border-black bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-bold text-black">
                  Select Students for Group
                </h4>
                <p className="text-xs text-black/65">
                  Pick from {students.length} demonstration students
                </p>
              </div>
              <span className="rounded-full border-2 border-black bg-[#8EE3C3] px-3 py-0.5 text-xs font-extrabold">
                {form.studentIds.length} Selected
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <SearchBar
                value={pickerSearch}
                onChange={setPickerSearch}
                placeholder="Filter students by name or GR number..."
                className="w-full sm:max-w-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <FilterDropdown
                  value={pickerDept}
                  onChange={setPickerDept}
                  options={[
                    { label: 'All Depts', value: 'All' },
                    { label: 'Computer Eng.', value: 'Computer Engineering' },
                    { label: 'IT', value: 'Information Technology' },
                    { label: 'AI & DS', value: 'AI & Data Science' },
                    { label: 'Electronics & CS', value: 'Electronics & CS' },
                  ]}
                />
                <SecondaryButton size="sm" onClick={selectAllVisible}>
                  Select Visible
                </SecondaryButton>
                <SecondaryButton size="sm" variant="cream" onClick={clearSelection}>
                  Clear
                </SecondaryButton>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              {pickerStudents.map((stu) => {
                const checked = form.studentIds.includes(stu.id);
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => toggleStudentSelection(stu.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 border-black p-2.5 text-left transition-colors cursor-pointer ${
                      checked ? 'bg-[#FFF9E8] neo-shadow-sm' : 'bg-white hover:bg-[#FFF9E8]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-black truncate">{stu.name}</p>
                      <p className="font-mono text-[11px] text-black/65 truncate">
                        {stu.grNumber} • {stu.department} (S{stu.semester})
                      </p>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-black ${
                        checked ? 'bg-[#FFA033]' : 'bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 text-black" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <SecondaryButton onClick={() => setFormOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">
              {editingGroup ? 'Save Group Changes' : 'Create Group'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* View Members Modal */}
      <Modal
        isOpen={Boolean(viewingGroup)}
        onClose={() => setViewingGroupId(null)}
        title={viewingGroup ? `${viewingGroup.name} (${viewingGroup.code})` : ''}
        subtitle={
          viewingGroup
            ? `${viewingGroup.department} • Created by ${viewingGroup.createdBy}`
            : ''
        }
        size="lg"
      >
        {viewingGroup && (
          <div className="space-y-4">
            <p className="text-sm text-black/80">{viewingGroup.description}</p>

            <div className="rounded-2xl border-2 border-black bg-white overflow-hidden">
              <div className="border-b-2 border-black bg-[#FFF9E8] px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider">
                  Assigned Students ({viewingGroup.studentIds.length})
                </span>
                <SecondaryButton
                  size="sm"
                  icon={<Pencil className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const target = viewingGroup;
                    setViewingGroupId(null);
                    openEditModal(target);
                  }}
                >
                  Edit Members
                </SecondaryButton>
              </div>

              {viewingGroup.studentIds.length === 0 ? (
                <p className="p-6 text-center text-sm text-black/65">
                  No students left in this group. Click Edit Members to add students.
                </p>
              ) : (
                <div className="divide-y divide-black/15 max-h-80 overflow-y-auto">
                  {viewingGroup.studentIds
                    .map((id) => studentById.get(id))
                    .filter((s): s is Student => Boolean(s))
                    .map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-bold text-black">{m.name}</p>
                          <p className="text-xs text-black/65">
                            <span className="font-mono font-bold">{m.grNumber}</span> •{' '}
                            {m.department} • Sem {m.semester}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-full border border-black bg-[#8EE3C3] px-2 py-0.5 text-[11px] font-bold">
                            {m.solvedCount} Solved
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSingleMember(viewingGroup, m.id)}
                            title="Remove student from group"
                            className="rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Group Confirmation */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Student Group?"
        size="sm"
      >
        <p className="text-sm font-medium text-black/80">
          Are you sure you want to delete{' '}
          <strong>
            {deleteTarget?.name} ({deleteTarget?.code})
          </strong>
          ? Individual student records will remain untouched.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setDeleteTarget(null)}>Cancel</SecondaryButton>
          <PrimaryButton
            onClick={() => {
              if (deleteTarget) {
                deleteStudentGroup(deleteTarget.id, actorName, actorRole);
              }
              setDeleteTarget(null);
            }}
          >
            Confirm Delete
          </PrimaryButton>
        </div>
      </Modal>
    </div>
  );
};
