import React, { useState } from 'react';
import type { Role } from '../../types';
import { Sidebar, type NavItem } from './Sidebar';
import { Topbar } from './Topbar';

interface DashboardLayoutProps {
  role: Role;
  navItems: NavItem[];
  title: string;
  subtitle?: string;
  topbarActions?: React.ReactNode;
  children: React.ReactNode;
  fullBleed?: boolean;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  role,
  navItems,
  title,
  subtitle,
  topbarActions,
  children,
  fullBleed = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen lg:h-screen lg:overflow-hidden bg-[#FFF9E8] text-black">
      <Sidebar
        role={role}
        navItems={navItems}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 lg:h-screen lg:overflow-y-auto">
        <Topbar
          role={role}
          title={title}
          subtitle={subtitle}
          onOpenMobileMenu={() => setMobileOpen(true)}
          actions={topbarActions}
        />
        <main className={fullBleed ? 'flex-1 min-w-0' : 'flex-1 p-4 sm:p-6 lg:p-8 min-w-0'}>
          <div className={fullBleed ? 'h-full' : 'mx-auto max-w-7xl'}>{children}</div>
        </main>
        {!fullBleed && (
          <footer className="border-t-2 border-black bg-white/80 px-4 py-3 sm:px-6 text-center text-xs font-bold text-black/70">
            Created by Team Chakaravyuh
          </footer>
        )}
      </div>
    </div>
  );
};
