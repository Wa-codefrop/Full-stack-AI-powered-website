import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, ShieldCheck, Sparkles } from 'lucide-react';
import {
  GoogleAuthProvider,
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, authReady, isLocalWorkspace } from '../lib/firebase';
import { useSession } from '../lib/session';
import { Button } from '../components/ui/button';

export function AuthPage({ mode }: { mode: 'sign-in' | 'register' | 'recover' }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();
  const { refresh } = useSession();
  const title =
    mode === 'register'
      ? 'Make room for your next chapter.'
      : mode === 'recover'
        ? 'Let’s get you back in.'
        : 'Welcome back.';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setSuccess(false);
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email')).trim();
    const password = String(fields.get('password') ?? '');
    try {
      await authReady;
      if (mode === 'recover') {
        try {
          await sendPasswordResetEmail(auth, email);
        } catch (error) {
          if (!(
            typeof error === 'object' &&
            error &&
            'code' in error &&
            error.code === 'auth/user-not-found'
          ))
            throw error;
        }
        setSuccess(true);
        setMessage('If this email has an account, a recovery link has been sent.');
      } else {
        if (mode === 'register') {
          const result = await createUserWithEmailAndPassword(auth, email, password);
          await updateProfile(result.user, { displayName: String(fields.get('name')).trim() });
          await sendEmailVerification(result.user);
        } else await signInWithEmailAndPassword(auth, email, password);
        await refresh();
        navigate('/', { replace: true });
      }
    } catch {
      setMessage('We couldn’t complete that request. Check your details and try again.');
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setMessage('');
    try {
      await authReady;
      await signInWithPopup(auth, new GoogleAuthProvider());
      await refresh();
      navigate('/', { replace: true });
    } catch {
      setMessage('Google sign-in could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-story" aria-label="CompetencyPrep AI">
        <Link className="brand brand-light" to="/">
          <span className="brand-icon">
            <BookOpen aria-hidden="true" />
          </span>
          CompetencyPrep<span className="ai-label">AI</span>
        </Link>
        <div className="story-copy">
          <span className="eyebrow">
            <Sparkles size={16} aria-hidden="true" /> A little progress, every day
          </span>
          <h1>
            Your ambition.
            <br />A clearer path.
          </h1>
          <p>A focused space to learn, prepare and build confidence—one concept at a time.</p>
          <div className="learning-art" aria-hidden="true">
            <span className="art-node node-one">Understand</span>
            <span className="art-node node-two">Practice</span>
            <span className="art-node node-three">Grow</span>
            <div className="art-line" />
          </div>
        </div>
        <p className="story-footer">
          <ShieldCheck size={18} aria-hidden="true" /> Your learning journey starts with you.
        </p>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="form-top">
            <span className="eyebrow">Your learning workspace</span>
            {isLocalWorkspace && <span className="badge">Local workspace</span>}
          </div>
          <h2>{title}</h2>
          <p className="muted">
            {mode === 'register'
              ? 'Create your account and take the first step.'
              : mode === 'recover'
                ? 'Enter your email to request a password recovery link.'
                : 'Sign in to your personal workspace.'}
          </p>
          <form
            onSubmit={(event) => {
              void submit(event);
            }}
          >
            {mode === 'register' && (
              <label>
                Your name
                <input
                  name="name"
                  autoComplete="name"
                  maxLength={120}
                  required
                  placeholder="How should we greet you?"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
              />
            </label>
            {mode !== 'recover' && (
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  minLength={mode === 'register' ? 12 : undefined}
                  required
                  placeholder={
                    mode === 'register' ? 'At least 12 characters' : 'Enter your password'
                  }
                />
              </label>
            )}
            {mode === 'sign-in' && (
              <Link className="forgot-link" to="/recover">
                Forgot password?
              </Link>
            )}
            {message && (
              <p
                className={success ? 'notice success' : 'notice error'}
                role={success ? 'status' : 'alert'}
              >
                {message}
              </p>
            )}
            <Button className="full-width" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'register'
                  ? 'Create account'
                  : mode === 'recover'
                    ? 'Send recovery link'
                    : 'Sign in'}
            </Button>
          </form>
          {mode !== 'recover' && (
            <>
              <div className="divider">
                <span>or continue with</span>
              </div>
              <Button
                variant="outline"
                className="full-width"
                disabled={busy}
                onClick={() => {
                  void google();
                }}
              >
                <span className="google-mark" aria-hidden="true">
                  G
                </span>
                Google
              </Button>
            </>
          )}
          <p className="auth-switch">
            {mode === 'sign-in' ? (
              <>
                New here? <Link to="/register">Create an account</Link>
              </>
            ) : (
              <Link to="/sign-in">Back to sign in</Link>
            )}
          </p>
        </div>
      </section>
    </main>
  );
}

export function AuthActionPage() {
  const [params] = useSearchParams();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const mode = params.get('mode');
  const code = params.get('oobCode') ?? '';
  const { refresh } = useSession();
  const navigate = useNavigate();
  async function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password') ?? '');
    setBusy(true);
    setMessage('');
    try {
      await authReady;
      if (mode === 'verifyEmail') {
        await applyActionCode(auth, code);
        await refresh();
        navigate('/', { replace: true });
      } else if (mode === 'resetPassword') {
        await confirmPasswordReset(auth, code, password);
        navigate('/sign-in', { replace: true });
      } else throw new Error('Unsupported action.');
    } catch {
      setMessage('This link could not be used. Request a new link and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="centered-page">
      <section className="card action-card">
        <BookOpen aria-hidden="true" />
        <h1>{mode === 'resetPassword' ? 'Choose a new password' : 'Verify your email'}</h1>
        <form
          onSubmit={(event) => {
            void complete(event);
          }}
        >
          {mode === 'resetPassword' && (
            <label>
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
          )}
          {message && (
            <p role="alert" className="notice error">
              {message}
            </p>
          )}
          <Button disabled={busy || !code}>{busy ? 'Please wait…' : 'Confirm'}</Button>
        </form>
        <Link to="/sign-in">Back to sign in</Link>
      </section>
    </main>
  );
}
