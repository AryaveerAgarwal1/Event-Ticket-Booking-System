import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Logo } from '../components/Layout';
import { errorMessage } from '../lib/format';

type Mode = 'login' | 'register';

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateFields(mode: Mode, values: { name: string; email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (mode === 'register' && !values.name.trim()) errors.name = 'Tell us your name';
  if (!EMAIL.test(values.email.trim())) errors.email = 'Enter a valid email address';
  if (mode === 'register' && values.password.length < 8) errors.password = 'Use at least 8 characters';
  if (mode === 'login' && !values.password) errors.password = 'Enter your password';
  return errors;
}

/** Shared login / registration screen with a decorative brand panel. */
export function AuthPage({ mode }: { mode: Mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === 'login';
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateFields(mode, values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      if (isLogin) await login(values.email.trim(), values.password);
      else await register(values.name.trim(), values.email.trim(), values.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Logo className="text-paper" />
        <div className="relative z-10 max-w-md">
          <h1 className="text-6xl leading-[0.95] font-extrabold tracking-tight">
            Get in.
            <br />
            <span className="text-coral">Front row.</span>
          </h1>
          <p className="mt-5 text-lg text-paper/70">
            Concerts, conferences, matches and opening nights — find what&apos;s on and lock in your seats in seconds.
          </p>
        </div>
        <p className="relative z-10 text-sm text-paper/50">© {new Date().getFullYear()} Front Row · Event Ticket Booking</p>

        {/* Decorative stacked tickets */}
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 bottom-24 flex rotate-[-12deg] flex-col gap-5">
          {[
            ['bg-coral', 'SUNBURN', '21 DEC'],
            ['bg-teal', 'DEVFEST', '26 DEC'],
            ['bg-sun', 'STAND-UP', '15 DEC'],
          ].map(([color, label, date], i) => (
            <div key={label} className={`ticket flex h-24 w-80 items-center justify-between rounded-2xl px-6 ${color} text-ink`} style={{ ['--notch-y' as string]: '50%', marginLeft: i * 48 }}>
              <span className="font-display text-2xl font-extrabold">{label}</span>
              <span className="font-mono text-sm font-medium">{date}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Form */}
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h2 className="text-4xl font-extrabold tracking-tight">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
          <p className="mt-2 text-ink-soft">
            {isLogin ? 'Log in to book and manage your tickets.' : 'It takes less than a minute.'}
          </p>

          <form onSubmit={submit} noValidate className="mt-8 space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="field-label">Name</label>
                <input id="name" className="field" autoComplete="name" value={values.name} onChange={set('name')} aria-invalid={Boolean(errors.name)} />
                {errors.name && <p className="field-error">{errors.name}</p>}
              </div>
            )}
            <div>
              <label htmlFor="email" className="field-label">Email</label>
              <input id="email" type="email" className="field" autoComplete="email" value={values.email} onChange={set('email')} aria-invalid={Boolean(errors.email)} />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <input
                id="password"
                type="password"
                className="field"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={values.password}
                onChange={set('password')}
                aria-invalid={Boolean(errors.password)}
              />
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            {formError && (
              <p role="alert" className="rounded-xl bg-rose/10 px-3 py-2 text-sm font-medium text-rose">
                {formError}
              </p>
            )}

            <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
              {submitting ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-soft">
            {isLogin ? "Don't have an account? " : 'Already registered? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-coral underline-offset-4 hover:underline">
              {isLogin ? 'Sign up' : 'Log in'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
