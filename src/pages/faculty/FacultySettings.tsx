import React, { useEffect, useState } from 'react';
import { GraduationCap, Save } from 'lucide-react';
import { FormInput } from '../../components/common/FormInput';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { useApp } from '../../context/AppContext';
import { FacultyLayout } from '../../layouts/FacultyLayout';

export const FacultySettings: React.FC = () => {
  const { activeFaculty, updateFaculty } = useApp();
  const [name, setName] = useState(activeFaculty.name);
  const [department, setDepartment] = useState(activeFaculty.department);
  const [specialization, setSpecialization] = useState(activeFaculty.specialization);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(activeFaculty.name);
    setDepartment(activeFaculty.department);
    setSpecialization(activeFaculty.specialization);
  }, [activeFaculty.id, activeFaculty.name, activeFaculty.department, activeFaculty.specialization]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await updateFaculty(activeFaculty.id, { name, department, specialization });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update faculty profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FacultyLayout
      title="Faculty Settings"
      subtitle="Update your faculty profile saved in MongoDB"
    >
      <div className="max-w-2xl rounded-2xl border-2 border-black bg-white p-6 neo-shadow">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-black bg-[#C8B6F0]">
            <GraduationCap className="w-5 h-5 text-black" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">{activeFaculty.name}</h2>
            <p className="text-xs font-bold text-black/60">
              {activeFaculty.grNumber} • {activeFaculty.designation}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold">
            {error}
          </div>
        )}

        {saved && (
          <div className="mb-4 rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold">
            Faculty profile saved successfully.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <FormInput
            label="Display Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <FormInput
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            required
          />
          <FormInput
            label="Specialization"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            required
          />
          <div className="pt-2 flex justify-end">
            <PrimaryButton type="submit" disabled={saving} icon={<Save className="w-4 h-4" />}>
              {saving ? 'Saving...' : 'Save Profile'}
            </PrimaryButton>
          </div>
        </form>
      </div>
    </FacultyLayout>
  );
};
