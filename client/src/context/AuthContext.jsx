import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  getAdminProfile,
  getMyStaffContext,
  requestPasswordReset,
  signInAdmin,
  signInCustomer,
  signInStaff,
  signOutAdmin,
  signUpCustomer,
  updateCustomerPassword,
} from '../services/authService';
import {
  checkPermission,
  computeEffectivePermissions,
  STAFF_OPERATIONAL_ROLES,
} from '../utils/rbac';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [staffContext, setStaffContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const syncProfile = useCallback(async (nextSession) => {
    setSession(nextSession);
    if (!nextSession?.user) {
      setProfile(null);
      setStaffContext(null);
      setAuthError('');
      setLoading(false);
      return;
    }

    try {
      const userProfile = await getAdminProfile(nextSession.user.id);
      if (!userProfile) {
        setProfile(null);
        setStaffContext(null);
        setAuthError('');
      } else if (!userProfile.is_active) {
        setProfile(null);
        setStaffContext(null);
        setAuthError('This account is inactive.');
      } else {
        setProfile(userProfile);
        setAuthError('');
        if (
          userProfile.role === 'admin' ||
          STAFF_OPERATIONAL_ROLES.includes(userProfile.role)
        ) {
          const ctx = await getMyStaffContext().catch(() => null);
          setStaffContext(ctx);
        } else {
          setStaffContext(null);
        }
      }
    } catch (err) {
      setProfile(null);
      setStaffContext(null);
      setAuthError(err.message || 'Unable to verify user profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) syncProfile(data.session ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setLoading(true);
        syncProfile(nextSession ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncProfile]);

  const login = useCallback(async (email, password) => {
    setAuthError('');
    const result = await signInAdmin(email, password);
    setSession(result.session);
    setProfile(result.profile);
    return result;
  }, []);

  const staffLogin = useCallback(async (email, password) => {
    setAuthError('');
    const result = await signInStaff(email, password);
    setSession(result.session);
    setProfile(result.profile);
    setStaffContext(result.staffContext);
    return result;
  }, []);

  const customerLogin = useCallback(async (email, password) => {
    setAuthError('');
    const result = await signInCustomer(email, password);
    setSession(result.session);
    setProfile(result.profile);
    return result;
  }, []);

  const customerRegister = useCallback(async (payload) => {
    setAuthError('');
    const result = await signUpCustomer(payload);
    if (result.session) {
      setSession(result.session);
      setProfile(result.profile);
    }
    return result;
  }, []);

  const logout = useCallback(async () => {
    await signOutAdmin();
    setSession(null);
    setProfile(null);
    setStaffContext(null);
    setAuthError('');
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    await syncProfile(session);
  }, [session, syncProfile]);

  const isAdmin = Boolean(session?.user && profile?.role === 'admin' && profile?.is_active);
  const isStaff = Boolean(
    session?.user &&
      profile?.is_active &&
      STAFF_OPERATIONAL_ROLES.includes(profile?.role) &&
      (staffContext ? staffContext.is_active : true)
  );
  const isStaffOrAdmin = isAdmin || isStaff;
  const isAuthenticated = Boolean(session?.user && (profile ? profile.is_active : true));
  const isCustomer = isAuthenticated;

  const staffRecord = staffContext?.staff_record || null;
  const staffRole = isAdmin ? 'admin' : staffRecord?.assigned_role || profile?.role || null;

  const effectivePermissions = useMemo(() => {
    if (!isStaffOrAdmin) return [];
    return computeEffectivePermissions({
      role: staffRole,
      rolePermissions: staffContext?.role_permissions || null,
      addedPermissions: staffRecord?.permissions || [],
      revokedPermissions: staffRecord?.revoked_permissions || [],
    });
  }, [isStaffOrAdmin, staffRole, staffContext, staffRecord]);

  const hasPermission = useCallback(
    (perm) => checkPermission(effectivePermissions, perm, isAdmin),
    [effectivePermissions, isAdmin]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        staffContext,
        staffRecord,
        staffRole,
        effectivePermissions,
        hasPermission,
        isAdmin,
        isStaff,
        isStaffOrAdmin,
        isCustomer,
        isAuthenticated,
        loading,
        authError,
        isSupabaseConfigured,
        login,
        staffLogin,
        customerLogin,
        customerRegister,
        requestPasswordReset,
        updateCustomerPassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
