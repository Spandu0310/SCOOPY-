import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail } from 'lucide-react';
import logoImg from '../../assets/scoopy-bliss-logo.png';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function AdminLoginPage() {
  const { isAdmin, loading, login, isSupabaseConfigured, authError } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAdmin) {
    const dest = location.state?.from || '/admin';
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your administrator email and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Welcome back to Scoopy Bliss Admin.');
      const dest = location.state?.from || '/admin';
      navigate(dest, { replace: true });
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
          <img
            src={logoImg}
            alt="Scoopy Bliss Logo"
            className="h-24 w-auto object-contain"
          />
          <h1 className="mt-4 font-heading text-2xl font-bold text-brand-chocolate">
            Admin Sign In
          </h1>
          <p className="mt-1 text-sm text-brand-taupe">
            Every Scoop, A Little Happiness!
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-[#F2C3C5] bg-[#FFF5F5] p-4 text-xs leading-relaxed text-brand-chocolate"
          >
            <p className="font-semibold text-brand-error">Supabase Not Configured</p>
            <p className="mt-1">
              Copy <code>.env.example</code> to <code>.env</code>, add your{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, and apply{' '}
              <code>database_setup.sql</code> to your Supabase project before signing in.
            </p>
          </div>
        )}

        {(error || authError) && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F2C3C5] bg-[#FFF5F5] p-3.5 text-sm text-[#8D1E24]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error || authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-brand-chocolate">
              Administrator Email
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe"
                aria-hidden="true"
              />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-xl border border-brand-border bg-white py-2.5 pl-10 pr-3.5 text-sm text-brand-chocolate placeholder:text-brand-taupe/60 focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-brand-chocolate">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe"
                aria-hidden="true"
              />
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-brand-border bg-white py-2.5 pl-10 pr-3.5 text-sm text-brand-chocolate placeholder:text-brand-taupe/60 focus:border-brand-pinkDeep focus:outline-none"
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
            Sign In to Dashboard
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-brand-taupe">
          Protected by Supabase Auth &amp; Row Level Security. Only provisioned administrators may sign in.
        </p>
      </div>
    </div>
  );
}
