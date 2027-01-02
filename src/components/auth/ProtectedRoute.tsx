import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert, LogOut } from 'lucide-react';
import { PyArenaLogo } from '../common/PyArenaLogo';
import { useApp } from '../../context/AppContext';
import type { Role } from '../../types';

interface ProtectedRouteProps {
  allowedRoles: Role[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { authUser, authLoading, logout } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FFF9E8] flex flex-col items-center justify-center p-6">
        <div className="rounded-2xl border-2 border-black bg-white p-8 neo-shadow text-center space-y-3 max-w-sm w-full">
          <div className="flex justify-center">
            <PyArenaLogo size="md" />
          </div>
          <p className="font-display text-lg font-bold text-black">
            Connecting to PyArena...
          </p>
          <p className="text-xs font-semibold text-black/65">
            Verifying your session and syncing with MongoDB
          </p>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <Navigate to="/" replace />;
  }

  if (authUser.status === 'Blocked') {
    return (
      <div className="min-h-screen bg-[#FFF9E8] flex flex-col items-center justify-center p-6">
        <div className="rounded-2xl border-2 border-black bg-white p-8 neo-shadow text-center space-y-4 max-w-md w-full">
          <div className="mx-auto w-12 h-12 rounded-xl border-2 border-black bg-[#FF7A70] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-black" />
          </div>
          <h1 className="font-display text-2xl font-bold text-black">
            Account Blocked
          </h1>
          <p className="text-sm font-semibold text-black/80 leading-relaxed">
            {authUser.blockedReason ||
              'Your account has been automatically blocked after 3 or more AI-flagged submissions.'}
          </p>
          <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3 text-xs font-bold text-black/75">
            AI Strikes Recorded: {authUser.aiStrikeCount ?? 3} / 3 • Please contact
            your Faculty or Admin to review and unblock your account.
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FFD13B] px-4 py-2.5 text-sm font-extrabold text-black hover:bg-[#FFA033] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(authUser.role)) {
    return <Navigate to={`/${authUser.role}/dashboard`} replace />;
  }

  return <>{children}</>;
};
