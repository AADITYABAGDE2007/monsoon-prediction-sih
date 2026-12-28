import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useApp, type UserRole } from '../../context/AppContext';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user } = useApp();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role || 'farmer')) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 mm-card rounded-2xl text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-[#FDF4E3] text-[#9E6710] border border-[#F0D4A0]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-extrabold text-[#14241D]">Researcher Access Required</h2>
        <p className="text-sm text-[#61746A]">
          This monitoring console is restricted to authorized Researcher / Meteorological accounts.
          Your current session role is <strong className="text-[#14241D]">{user.role || 'farmer'}</strong>.
        </p>
        <div className="flex justify-center gap-3 pt-1">
          <Link to="/dashboard" className="px-4 py-2 rounded-xl mm-btn-primary text-xs font-bold">
            Return to Farmer Dashboard
          </Link>
          <Link to="/login" className="px-4 py-2 rounded-xl mm-btn-secondary text-xs font-bold">
            Switch Account
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
