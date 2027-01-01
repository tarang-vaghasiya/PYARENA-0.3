import React from 'react';
import { Navigate } from 'react-router-dom';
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
  const { authUser, authLoading } = useApp();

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

  if (!allowedRoles.includes(authUser.role)) {
    return <Navigate to={`/${authUser.role}/dashboard`} replace />;
  }

  return <>{children}</>;
};
