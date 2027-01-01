import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Menu, RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Role } from '../../types';

interface TopbarProps {
  role: Role;
  title: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
  actions?: React.ReactNode;
}

export const Topbar: React.FC<TopbarProps> = ({
  role,
  title,
  subtitle,
  onOpenMobileMenu,
  actions,
}) => {
  const navigate = useNavigate();
  const { authUser, admins, activeAdminIndex, activeFaculty, activeStudent, logout, refreshData } =
    useApp();
  const [syncing, setSyncing] = useState(false);

  const identity =
    role === 'admin'
      ? {
          name: authUser?.name ?? admins[activeAdminIndex]?.name ?? 'Admin',
          code: authUser?.grNumber ?? admins[activeAdminIndex]?.grNumber ?? 'ADM001',
          chipBg: 'bg-[#FFD13B]',
        }
      : role === 'faculty'
      ? {
          name: activeFaculty.name,
          code: activeFaculty.grNumber,
          chipBg: 'bg-[#C8B6F0]',
        }
      : {
          name: activeStudent.name,
          code: activeStudent.grNumber,
          chipBg: 'bg-[#8EE3C3]',
        };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await refreshData();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b-2 border-black bg-[#FFF9E8]/95 backdrop-blur-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden rounded-xl border-2 border-black bg-white p-2 neo-shadow-sm hover:bg-[#FFA033] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold text-black truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs font-medium text-black/65 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {actions}

          <div className="hidden sm:inline-flex items-center gap-2 rounded-xl border-2 border-black bg-white px-3 py-1.5 neo-shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#FFA033]" />
            <span className="text-xs font-bold text-black">{identity.name}</span>
            <span
              className={`rounded-md border border-black px-1.5 py-0.5 text-[10px] font-extrabold ${identity.chipBg}`}
            >
              {identity.code}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-bold text-black neo-shadow-sm neo-btn hover:bg-[#8EE3C3] cursor-pointer disabled:opacity-60"
            title="Sync latest data from MongoDB"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">{syncing ? 'Syncing...' : 'Sync'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-black bg-white px-3 py-1.5 text-xs font-bold text-black neo-shadow-sm neo-btn hover:bg-[#FFD13B] cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
