import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail } from 'lucide-react';
import logoImg from '../../assets/scoopy-bliss-logo.png';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function StaffLoginPage() {
  const { isStaffOrAdmin, loading, staffLogin, isSupabaseConfigured, authError } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isStaffOrAdmin) {
    return <Navigate to={location.state?.from || '/staff'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your staff email and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await staffLogin(email, password);
      toast.success('Signed in to Scoopy Bliss Staff Portal.');
      navigate(location.state?.from || '/staff', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-cream px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-brand-border bg-white p-8 shadow-elevated">
        <div className="flex flex-col items-center text-center">
          <img src={logoImg} alt="Scoopy Bliss" className="h-20 w-auto object-contain" />
          <h1 className="mt-4 font-heading text-2xl font-bold text-brand-chocolate">
            Staff Portal Sign In
          </h1>
          <p className="mt-1 text-xs text-brand-taupe">
            Manager, Order, Kitchen &amp; Delivery Operations
          </p>
        </div>

        {(error || authError) && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F2C3C5] bg-[#FFF5F5] p-3.5 text-xs text-[#8D1E24]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="staff-email" className="mb-1.5 block text-xs font-semibold">
              Staff Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
              <input
                id="staff-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-brand-border py-2.5 pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="staff-password" className="mb-1.5 block text-xs font-semibold">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
              <input
                id="staff-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-brand-border py-2.5 pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          <Button
            type="submit"
            loading={submitting}
            disabled={!isSupabaseConfigured}
            className="w-full"
            size="lg"
          >
            Sign In to Staff Portal
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-brand-taupe">
          Staff accounts are provisioned by Scoopy Bliss Administrators only.
        </p>
      </div>
    </div>
  );
}
