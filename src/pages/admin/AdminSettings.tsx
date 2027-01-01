import React, { useState } from 'react';
import { Check, RotateCcw, ShieldCheck } from 'lucide-react';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { SecondaryButton } from '../../components/common/SecondaryButton';
import { useApp } from '../../context/AppContext';
import { AdminLayout } from '../../layouts/AdminLayout';

export const AdminSettings: React.FC = () => {
  const { admins, activeAdminIndex, setActiveAdminIndex, resetDemoData } = useApp();
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <AdminLayout
      title="Admin Settings"
      subtitle="Switch demonstration admin profiles or restore initial sample data"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Demo Admin Profiles */}
        <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
              <ShieldCheck className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Demo Admin Profiles</h2>
              <p className="text-xs font-medium text-black/65">
                Display-only profiles for demonstration navigation
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {admins.map((adm, idx) => {
              const selected = idx === activeAdminIndex;
              return (
                <div
                  key={adm.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border-2 border-black p-4 ${
                    selected ? 'bg-[#FFF9E8] neo-shadow-sm' : 'bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-black">{adm.name}</p>
                      <span className="rounded-md border border-black bg-[#FFD13B] px-2 py-0.5 font-mono text-[10px] font-bold">
                        {adm.grNumber}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-black/70 mt-0.5">
                      {adm.title} • {adm.department}
                    </p>
                  </div>
                  <SecondaryButton
                    size="sm"
                    variant={selected ? 'mint' : 'white'}
                    onClick={() => setActiveAdminIndex(idx)}
                    icon={selected ? <Check className="w-3.5 h-3.5" /> : undefined}
                  >
                    {selected ? 'Active' : 'Select'}
                  </SecondaryButton>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sync Card */}
        <div className="rounded-2xl border-2 border-black bg-white p-6 neo-shadow flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">MongoDB &amp; FastAPI Sync</h2>
            <p className="mt-2 text-sm leading-relaxed text-black/75">
              All student accounts, faculty profiles, coding questions, groups, and
              submissions are stored in MongoDB and shared across every computer logged
              into this backend.
            </p>
            {resetDone && (
              <div className="mt-4 rounded-xl border-2 border-black bg-[#8EE3C3] p-3 text-xs font-bold">
                Refreshed live data from MongoDB!
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-black/15 flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-black/65">
              Pull the latest students, questions &amp; submissions from MongoDB
            </span>
            <PrimaryButton
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={handleReset}
            >
              Sync Live Data
            </PrimaryButton>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
