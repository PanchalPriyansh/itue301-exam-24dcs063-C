import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';

const DEMO_ACCOUNTS = [
  { label: 'Patient demo', email: 'patient@medislot.com', password: 'Patient@123' },
  { label: 'Doctor demo', email: 'doctor@medislot.com', password: 'Doctor@123' },
];

const EMPTY_REGISTER = { name: '', email: '', phone: '', password: '' };

// Where each role lands after logging in.
const homeFor = (role) => (role === 'doctor' ? '/doctor' : '/my-appointments');

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [registration, setRegistration] = useState(EMPTY_REGISTER);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Already logged in → go straight to the right home page.
  if (token) {
    return <Navigate to={homeFor(role)} replace />;
  }

  const finishLogin = (data) => {
    login(data.token, data.user);
    const from = location.state?.from;
    const canReturn = from && from !== '/' && (from !== '/doctor' || data.user.role === 'doctor');
    navigate(canReturn ? from : homeFor(data.user.role), { replace: true });
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: credentials });
      finishLogin(data);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/register', { method: 'POST', body: registration });
      // Registration succeeded → log the new patient in straight away.
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: registration.email, password: registration.password },
      });
      finishLogin(data);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setInfo('');
  };

  const fillDemo = (account) => {
    switchMode('login');
    setCredentials({ email: account.email, password: account.password });
    setInfo(`${account.label} credentials filled in. Press "Log in" to continue.`);
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" style={{ '--hero-image': 'url(/images/hero-login.jpg)' }}>
        <div className="auth-hero__content">
          <span className="eyebrow eyebrow--light">Multi-speciality clinic</span>
          <h1>
            Your clinic visit,
            <br />
            <span>booked in seconds.</span>
          </h1>
          <p>
            No more phone queues or paper registers. Pick a doctor, choose a slot and track your visit
            from booking to consultation.
          </p>
          <ul className="auth-hero__features">
            <li>
              <span>✓</span> Guaranteed slot: no double bookings
            </li>
            <li>
              <span>✓</span> Live visit status from check-in to completion
            </li>
            <li>
              <span>✓</span> Video consultations at 20% off
            </li>
          </ul>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card__head">
            <h2>{mode === 'login' ? 'Welcome back' : 'Create your patient account'}</h2>
            <p>
              {mode === 'login'
                ? 'Log in to book and manage your appointments.'
                : 'Register once and book appointments any time.'}
            </p>
          </div>

          <div className="segmented" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'is-active' : ''}
              onClick={() => switchMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'is-active' : ''}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {info && <div className="alert alert-info">{info}</div>}

          {mode === 'login' ? (
            <form className="form" onSubmit={handleLogin}>
              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={credentials.email}
                  onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                />
              </label>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Logging in…' : 'Log in'}
              </button>
            </form>
          ) : (
            <form className="form" onSubmit={handleRegister}>
              <label className="field">
                <span>Full name</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Riya Sharma"
                  value={registration.name}
                  onChange={(e) => setRegistration({ ...registration, name: e.target.value })}
                />
              </label>
              <div className="form-row">
                <label className="field">
                  <span>Email address</span>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={registration.email}
                    onChange={(e) => setRegistration({ ...registration, email: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Phone (10 digits)</span>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    pattern="\d{10}"
                    maxLength={10}
                    placeholder="9876543210"
                    value={registration.phone}
                    onChange={(e) => setRegistration({ ...registration, phone: e.target.value })}
                  />
                </label>
              </div>
              <label className="field">
                <span>Password (min 6 characters)</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={registration.password}
                  onChange={(e) => setRegistration({ ...registration, password: e.target.value })}
                />
              </label>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          )}

          <div className="demo-accounts">
            <p>Quick demo access</p>
            <div className="demo-accounts__buttons">
              {DEMO_ACCOUNTS.map((account) => (
                <button key={account.email} type="button" className="chip-button" onClick={() => fillDemo(account)}>
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LoginPage;
