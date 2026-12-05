import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, Phone, User } from 'lucide-react';
import logoImg from '../../assets/scoopy-bliss-logo.png';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function CustomerLoginPage() {
  const { isAuthenticated, loading, customerLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAuthenticated) {
    return <Navigate to={location.state?.from || '/account'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await customerLogin(email, password);
      toast.success('Welcome back to Scoopy Bliss!');
      navigate(location.state?.from || '/account', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-brand-border bg-white p-8 shadow-elevated">
        <div className="text-center">
          <img src={logoImg} alt="Scoopy Bliss" className="mx-auto h-16 w-auto" />
          <h1 className="mt-3 font-heading text-2xl font-bold text-brand-chocolate">
            Customer Sign In
          </h1>
          <p className="mt-1 text-xs text-brand-taupe">
            Access your orders, saved addresses, and wishlist
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FFF5F5] p-3 text-xs text-[#8D1E24]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="cust-email" className="mb-1 block text-xs font-semibold">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
              <input
                id="cust-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="cust-password" className="text-xs font-semibold">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold text-brand-pinkDeep hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
              <input
                id="cust-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm focus:border-brand-pinkDeep focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand-pinkDeep py-3 text-sm font-semibold text-white hover:bg-brand-pink disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-brand-taupe">
          New to Scoopy Bliss?{' '}
          <Link to="/register" className="font-semibold text-brand-pinkDeep hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { isAuthenticated, loading, customerRegister } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmationMsg, setConfirmationMsg] = useState('');

  if (!loading && isAuthenticated) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmationMsg('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await customerRegister({ fullName, email, phone, password });
      if (res.session) {
        toast.success('Account created! Welcome to Scoopy Bliss.');
        navigate('/account', { replace: true });
      } else {
        setConfirmationMsg(
          'Account created! Please check your email inbox to confirm your address before signing in.'
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-brand-border bg-white p-8 shadow-elevated">
        <div className="text-center">
          <img src={logoImg} alt="Scoopy Bliss" className="mx-auto h-16 w-auto" />
          <h1 className="mt-3 font-heading text-2xl font-bold text-brand-chocolate">
            Create Account
          </h1>
          <p className="mt-1 text-xs text-brand-taupe">
            Save addresses, track orders, and sync your wishlist
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#FFF5F5] p-3 text-xs text-[#8D1E24]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {confirmationMsg ? (
          <div className="mt-6 rounded-2xl bg-brand-green/15 p-4 text-center text-sm text-brand-greenDark">
            <p className="font-semibold">{confirmationMsg}</p>
            <Link to="/login" className="mt-3 inline-block font-bold text-brand-pinkDeep underline">
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="mb-1 block text-xs font-semibold">
                Full Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold">
                Email *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="mb-1 block text-xs font-semibold">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1 block text-xs font-semibold">
                Password *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-pinkDeep py-3 text-sm font-semibold text-white hover:bg-brand-pink disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-brand-taupe">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-pinkDeep hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-brand-border bg-white p-8 shadow-elevated">
        <h1 className="font-heading text-2xl font-bold text-brand-chocolate">Reset Password</h1>
        <p className="mt-1 text-xs text-brand-taupe">
          Enter your email address to receive a password reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-[#FFF5F5] p-3 text-xs text-[#8D1E24]">{error}</div>
        )}

        {sent ? (
          <div className="mt-6 rounded-xl bg-brand-green/15 p-4 text-sm text-brand-greenDark">
            If an account exists for <strong>{email}</strong>, a reset link has been sent.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-pinkDeep py-3 text-sm font-semibold text-white hover:bg-brand-pink disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const { updateCustomerPassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await updateCustomerPassword(password);
      toast.success('Password updated! You can now sign in.');
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-brand-border bg-white p-8 shadow-elevated">
        <h1 className="font-heading text-2xl font-bold text-brand-chocolate">Set New Password</h1>
        {error && (
          <div className="mt-4 rounded-xl bg-[#FFF5F5] p-3 text-xs text-[#8D1E24]">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-pinkDeep py-3 text-sm font-semibold text-white"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
