import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Role } from '../../types';
import { cn } from '../../utils/helpers';
import { PyArenaLogo } from '../common/PyArenaLogo';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface SidebarProps {
  role: Role;
  navItems: NavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  navItems,
  mobileOpen,
  onCloseMobile,
}) => {
  const navigate = useNavigate();
  const { logout } = useApp();

  const roleBadge: Record<Role, { label: string; bg: string }> = {
    admin: { label: 'ADMIN PORTAL', bg: 'bg-[#FFD13B]' },
    faculty: { label: 'FACULTY PORTAL', bg: 'bg-[#C8B6F0]' },
    student: { label: 'STUDENT ARENA', bg: 'bg-[#8EE3C3]' },
  };

  const handleLogout = () => {
    logout();
    onCloseMobile();
    navigate('/');
  };

  const content = (
    <div className="flex h-full flex-col justify-between bg-white border-r-2 border-black w-64 overflow-hidden">
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black bg-[#FFF9E8]">
          <PyArenaLogo size="sm" showTagline />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg border-2 border-black bg-white p-1.5 hover:bg-[#FFA033] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 pb-1.5">
          <div
            className={cn(
              'inline-flex items-center rounded-full border-2 border-black px-3 py-0.5 text-[11px] font-extrabold tracking-wider',
              roleBadge[role].bg
            )}
          >
            {roleBadge[role].label}
          </div>
        </div>

        <nav className="px-3 py-1 space-y-0.5" aria-label="Sidebar Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-xl border-2 px-3 py-1.5 text-[13px] font-bold transition-all',
                  isActive
                    ? 'border-black bg-[#FFA033] text-black neo-shadow-sm'
                    : 'border-transparent text-black/80 hover:border-black hover:bg-[#FFF9E8] hover:text-black'
                )
              }
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t-2 border-black bg-[#FFF9E8] shrink-0">
        <div className="mb-2 rounded-xl border-2 border-black bg-white px-2.5 py-2 text-[11px] font-semibold text-black/75">
          Cloud Sync Active • Shared across all devices.
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-black bg-white px-4 py-2 text-sm font-bold text-black neo-shadow-sm neo-btn hover:bg-[#FFD13B] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed non-scrolling sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen overflow-hidden">{content}</aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{content}</aside>
        </div>
      )}
    </>
  );
};
