import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { LoadingState } from '../ui/StateViews';
import { useAuth } from '../../context/AuthContext';

export function StaffRoute({ children, requiredPermission = null }) {
  const { isStaffOrAdmin, hasPermission, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-cream p-6">
        <LoadingState message="Verifying staff session..." />
      </div>
    );
  }

  if (!isStaffOrAdmin) {
    return <Navigate to="/staff/login" replace state={{ from: location.pathname }} />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF5F5] text-brand-error">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold text-brand-chocolate">
          Access Restricted
        </h2>
        <p className="mt-1 max-w-md text-sm text-brand-taupe">
          Your role or individual permission profile does not grant access to this module.
        </p>
      </div>
    );
  }

  return children;
}
