import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import logoImg from '../../assets/scoopy-bliss-logo.png';
import { Button } from '../../components/ui/Button';
import { LoadingState } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';

export function StaffSetupPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState('');
  const [invitedEmail, setInvitedEmail] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase) {
        if (active) {
          setTokenError('Supabase is not configured.');
          setVerifying(false);
        }
        return;
      }

      try {
        const tokenHash = searchParams.get('token_hash');
        const type = searchParams.get('type') || 'invite';
        const code = searchParams.get('code');

        if (tokenHash) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (error) throw error;
          if (active && data?.user) {
            setInvitedEmail(data.user.email || '');
            setTokenValid(true);
          }
        } else if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          if (active && data?.user) {
            setInvitedEmail(data.user.email || '');
            setTokenValid(true);
          }
        } else {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (active && data?.session?.user) {
            setInvitedEmail(data.session.user.email || '');
            setTokenValid(true);
          } else if (active) {
            setTokenError('Invitation link is missing, invalid, or has expired.');
          }
        }
      } catch (err) {
        if (active) {
          setTokenError(
            err?.message || 'This invitation link is invalid or has expired. Please ask your Admin to resend it.'
          );
          setTokenValid(false);
        }
      } finally {
        if (active) setVerifying(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [searchParams]);

  const validatePassword = (pwd, confirm) => {
    if (pwd.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
      return 'Password must include at least one letter and one number.';
    }
    if (pwd !== confirm) return 'Passwords do not match.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errMsg = validatePassword(password, confirmPassword);
    if (errMsg) {
      setFormError(errMsg);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password });
      if (updErr) throw updErr;

      const { error: actErr } = await supabase.rpc('mark_my_staff_activated');
      if (actErr) throw actErr;

      await supabase.auth.signOut();
      toast.success('Account activated! Please sign in with your new password.');
      navigate('/staff/login', { replace: true });
    } catch (err) {
      setFormError(err?.message || 'Unable to set password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (verifying) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-cream p-6">
        <LoadingState message="Verifying your staff invitation..." />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-cream px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-brand-border bg-white p-8 shadow-elevated">
        <div className="flex flex-col items-center text-center">
          <img src={logoImg} alt="Scoopy Bliss" className="h-20 w-auto object-contain" />
          <h1 className="mt-4 font-heading text-2xl font-bold text-brand-chocolate">
            Set Up Your Staff Password
          </h1>
          <p className="mt-1 text-xs text-brand-taupe">
            Every Scoop, A Little Happiness!
          </p>
        </div>

        {!tokenValid ? (
          <div className="mt-6 space-y-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#F2C3C5] bg-[#FFF5F5] p-4 text-xs text-[#8D1E24]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Invitation Invalid or Expired</p>
                <p className="mt-1">{tokenError}</p>
              </div>
            </div>
            <Link
              to="/staff/login"
              className="block w-full rounded-xl bg-brand-chocolate py-2.5 text-center text-xs font-semibold text-white hover:bg-brand-pinkDeep"
            >
              Go to Staff Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {invitedEmail && (
              <div className="flex items-center gap-2 rounded-xl bg-brand-paleBlush/60 px-3.5 py-2.5 text-xs text-brand-chocolate">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-greenDark" />
                <span>
                  Activating account for <strong>{invitedEmail}</strong>
                </span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-[#FFF5F5] p-3 text-xs text-[#8D1E24]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label htmlFor="setup-pwd" className="mb-1 block text-xs font-semibold">
                Create Password *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="setup-pwd"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, letter + number"
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-taupe"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="setup-confirm" className="mb-1 block text-xs font-semibold">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
                <input
                  id="setup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <Button type="submit" loading={submitting} className="w-full" size="lg">
              Activate Account &amp; Save Password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
