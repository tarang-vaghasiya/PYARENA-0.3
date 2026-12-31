import React, { useState } from 'react';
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateFaculty(activeFaculty.id, { name, department, specialization });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <FacultyLayout
      title="Faculty Settings"
      subtitle="Update your demonstration faculty profile for this session"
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

        {saved && (
          <div className="mb-4 rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold">
            Faculty profile updated in temporary React state.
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
            <PrimaryButton type="submit" icon={<Save className="w-4 h-4" />}>
              Save Profile
            </PrimaryButton>
          </div>
        </form>
      </div>
    </FacultyLayout>
  );
};
