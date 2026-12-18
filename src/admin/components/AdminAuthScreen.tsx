import { KeyRound, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { loginAdmin, setupFirstAdmin } from '../api';
import { AdminAuthStatus, AdminSession } from '../types';

interface AdminAuthScreenProps {
  authStatus: AdminAuthStatus;
  onAuthenticated: (session: AdminSession) => void;
}

export function AdminAuthScreen({ authStatus, onAuthenticated }: AdminAuthScreenProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetupMode = authStatus.requiresSetup;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim();
    if (!cleanUser) {
      setError('Username is required.');
      return;
    }

    if (isSetupMode) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    try {
      const session = isSetupMode
        ? await setupFirstAdmin(cleanUser, password)
        : await loginAdmin(cleanUser, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            {isSetupMode ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {isSetupMode ? 'Initial Admin Setup' : 'Admin Sign In'}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Photo Pool Management Console
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          {isSetupMode
            ? 'No admin password is configured yet. Create the administrator login for this photo database. This setup locks immediately once claimed.'
            : 'Sign in with your administrator credentials to upload, review, enable, disable, or delete game portraits.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admin Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
              placeholder="admin"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete={isSetupMode ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
              placeholder={isSetupMode ? 'Minimum 8 characters' : 'Enter password'}
              required
            />
          </div>

          {isSetupMode && (
            <div>
              <label
                htmlFor="admin-confirm-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="admin-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                placeholder="Re-enter password"
                required
              />
            </div>
          )}

          {error && (
            <p
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isSetupMode ? 'Create Admin Account' : 'Sign In'}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
          <span>
            For production hosting, set <code className="font-mono text-slate-700">ADMIN_USERNAME</code> and{' '}
            <code className="font-mono text-slate-700">ADMIN_PASSWORD</code> in your server environment secrets.
          </span>
        </div>
      </div>
    </div>
  );
}
