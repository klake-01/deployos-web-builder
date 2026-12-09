import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import { DeployOSLogo } from '../shared/DeployOSLogo';
import { useTheme } from '../shared/ThemeProvider';
import { Button } from '../ui/button';
import { loginAdmin, setupInitialAdmin } from '../../lib/adminApi';

interface AdminAuthGateProps {
  configured: boolean;
  onAuthenticated: (token: string, email: string, envManaged: boolean) => void;
}

function getPasswordStrength(value: string): { label: string; level: 0 | 1 | 2 | 3 } {
  if (!value) return { label: '', level: 0 };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 1) return { label: 'Weak', level: 1 };
  if (score <= 2) return { label: 'Good', level: 2 };
  return { label: 'Strong', level: 3 };
}

export function AdminAuthGate({ configured, onAuthenticated }: AdminAuthGateProps) {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('admin@deployos.local');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!configured) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Enter your administrator password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = configured
        ? await loginAdmin(password)
        : await setupInitialAdmin({ email, password, confirmPassword });
      toast.success(configured ? 'Signed in to DeployOS Admin' : 'Admin password configured');
      onAuthenticated(res.token, res.admin.email, res.admin.envManaged);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-white px-4 py-12 dark:bg-[#090D16]">
      <div
        aria-hidden="true"
        className="bg-arch-grid pointer-events-none absolute inset-0"
        style={{
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)',
        }}
      />

      {/* Minimal Top Utility Row */}
      <div className="absolute inset-x-0 top-0 mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Website</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-white cursor-pointer"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>

      {/* Centered Auth Card */}
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <DeployOSLogo size="md" showWordmark />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
            <span>Private Admin Workspace</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-7 sm:p-8 shadow-xl shadow-slate-950/[0.04] dark:border-slate-800/90 dark:bg-[#0D1322] dark:shadow-black/40">
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
              {configured ? 'Sign in to Admin' : 'Set up Admin Access'}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {configured
                ? 'Enter your administrator password to manage whitelist requests and platform settings.'
                : 'Create your initial administrator password to lock and activate this private console.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {!configured && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-setup-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-setup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    autoComplete="email"
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-[#0E1629]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {configured ? 'Admin Password' : 'Create Password'}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={configured ? 'Enter admin password' : 'Minimum 8 characters'}
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  autoFocus
                  className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-[#0E1629]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {!configured && password.length > 0 && (
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-1.5 flex-1 max-w-[160px]">
                    {[1, 2, 3].map((step) => (
                      <span
                        key={step}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          strength.level >= step
                            ? strength.level === 3
                              ? 'bg-emerald-500'
                              : strength.level === 2
                              ? 'bg-[#2563EB]'
                              : 'bg-amber-500'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            {!configured && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re enter your password"
                    autoComplete="new-password"
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-[#0E1629]"
                  />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="brand"
              size="lg"
              disabled={submitting}
              className="w-full mt-2"
            >
              <span>
                {submitting
                  ? configured
                    ? 'Signing in...'
                    : 'Securing console...'
                  : configured
                  ? 'Sign In to Admin'
                  : 'Create Admin Password'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-500">
          Sessions are encrypted and stored strictly in active memory.
        </p>
      </div>
    </div>
  );
}
