import { useState } from 'react';
import { acceptInvite, AuthError, login, requestPasswordRecovery, updateUser } from '@netlify/identity';
import { Lock, X } from 'lucide-react';

export type SignInMode =
  | { type: 'sign-in' }
  | { type: 'forgot' }
  | { type: 'invite'; token: string }
  | { type: 'new-password' };

const COPY = {
  'sign-in': {
    title: 'Coach Sign In',
    intro: 'Sign in to publish drills, reels, schedule updates, announcements, and team photos for everyone on the team.',
    button: 'Sign In',
  },
  forgot: {
    title: 'Reset Password',
    intro: "Enter your email and we'll send you a link to choose a new password.",
    button: 'Email Me a Link',
  },
  invite: {
    title: 'Welcome, Coach!',
    intro: 'Choose a password to finish setting up your coach account.',
    button: 'Create My Account',
  },
  'new-password': {
    title: 'Choose a New Password',
    intro: 'Enter the new password you want to use.',
    button: 'Save Password',
  },
};

const FIELD =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none';

// The library keeps the HTTP status on the original error for some calls.
const statusOf = (error: AuthError) => error.status ?? (error.cause as { status?: number } | undefined)?.status;

function explain(error: unknown, mode: SignInMode['type']) {
  if (!(error instanceof AuthError)) return 'Something went wrong. Please try again.';
  const status = statusOf(error);
  if (status === 429) return 'A link was sent recently. Check your inbox, or try again in 15 minutes.';
  if (mode === 'sign-in' && (status === 400 || status === 401)) {
    return 'That email or password is not right, or the account is not set up yet.';
  }
  if (mode === 'invite' && (status === 401 || status === 404)) {
    return 'This invite link has expired or was already used. Ask for a new invite.';
  }
  return error.message;
}

export default function CoachSignIn({
  mode,
  onModeChange,
  onSignedIn,
  onClose,
}: {
  mode: SignInMode;
  onModeChange: (mode: SignInMode) => void;
  onSignedIn: (message: string) => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const copy = COPY[mode.type];
  const asksEmail = mode.type === 'sign-in' || mode.type === 'forgot';
  const asksPassword = mode.type !== 'forgot';

  const switchTo = (next: SignInMode) => {
    setError('');
    setNotice('');
    onModeChange(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode.type === 'sign-in') {
        await login(email.trim(), password);
        onSignedIn('Signed in as Coach!');
      } else if (mode.type === 'invite') {
        const coach = await acceptInvite(mode.token, password);
        // Accepting an invite doesn't set the cookie the server checks; signing in does
        await login(coach.email!, password);
        onSignedIn('Your coach account is ready!');
      } else if (mode.type === 'new-password') {
        await updateUser({ password });
        onSignedIn('Password saved. You are signed in.');
      } else {
        await requestPasswordRecovery(email.trim());
        setNotice('If that email has a coach account, a link is on its way.');
      }
    } catch (err) {
      if (mode.type === 'forgot' && err instanceof AuthError && statusOf(err) === 404) {
        setNotice('If that email has a coach account, a link is on its way.');
      } else {
        setError(explain(err, mode.type));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
        className="relative w-full max-w-sm bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-[#17356E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#FACC15]" />
            <h3 className="text-lg font-black text-white">{copy.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-[#0F295C] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">{copy.intro}</p>
          {error && (
            <div role="alert" className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-semibold">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 font-semibold">
              {notice}
            </div>
          )}
          {asksEmail && (
            <label className="block text-xs font-bold text-slate-300">
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coach@ladyhornets.org"
                className={`mt-1.5 font-normal ${FIELD}`}
              />
            </label>
          )}
          {asksPassword && (
            <label className="block text-xs font-bold text-slate-300">
              {mode.type === 'sign-in' ? 'Password' : 'New password (at least 8 characters)'}
              <input
                required
                type="password"
                minLength={mode.type === 'sign-in' ? undefined : 8}
                autoComplete={mode.type === 'sign-in' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`mt-1.5 font-normal ${FIELD}`}
              />
            </label>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] disabled:opacity-60 text-[#0A1F44] font-black text-sm shadow-lg transition-all"
          >
            {busy ? 'One moment…' : copy.button}
          </button>
          {asksEmail && (
            <button
              type="button"
              onClick={() => switchTo({ type: mode.type === 'sign-in' ? 'forgot' : 'sign-in' })}
              className="w-full text-xs font-bold text-[#FDE047] hover:underline"
            >
              {mode.type === 'sign-in' ? 'Forgot your password?' : 'Back to sign in'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
