import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LogIn,
  ShieldCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../services/api';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Forgot / Reset Password flow
  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [resetting, setResetting] = useState(false);

  const expired = searchParams.get('expired') === '1';
  const nextUrl = searchParams.get('next');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Please enter your Email / User ID and password.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await login(identifier.trim(), password, rememberMe);
      toast.success(data.message || 'Login successful!');
      if (data.user.userType === 'A') {
        navigate('/admin', { replace: true });
      } else if (nextUrl && nextUrl.startsWith('/customer')) {
        navigate(nextUrl, { replace: true });
      } else {
        navigate('/customer', { replace: true });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast.error('Please enter your registered email address.');
      return;
    }
    setResetting(true);
    try {
      const res = await api.post('/auth/forgot-password', { emailId: resetEmail.trim() });
      toast.success(res.data.message);
      if (res.data.devResetToken) {
        setDevResetToken(res.data.devResetToken);
        setResetToken(res.data.devResetToken);
      }
      setMode('reset');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setResetting(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token: resetToken.trim(),
        newPassword,
      });
      toast.success(res.data.message);
      setMode('login');
      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setDevResetToken('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="hidden flex-col justify-between bg-navy-900 p-9 text-white lg:col-span-5 lg:flex">
          <div>
            <Logo light size="lg" />
            <h2 className="mt-8 font-display text-2xl font-extrabold leading-snug">
              XYZ Travels ATA Portal
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in with your registered email address or auto-generated User ID to manage daily intercity cab bookings, e-tickets, and fleet operations.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-400">
              <ShieldCheck className="h-4 w-4" />
              Enterprise Security
            </div>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                Database-verified role-based access control
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                Encrypted password hashing & session tokens
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                Instant Razorpay-verified booking confirmations
              </li>
            </ul>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-7 sm:p-10 lg:col-span-7">
          {mode === 'login' && (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-extrabold text-navy-900">Sign In</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your credentials to access your account.
                </p>
              </div>

              {expired && (
                <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                  Your previous session expired or was signed out. Please log in again.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-identifier" className="input-label">
                    Email Address or User ID
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-identifier"
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="you@example.com or PR1001"
                      autoComplete="username"
                      className="input-field pl-9"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="input-label">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="mb-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password"
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="input-field pl-9 pr-10"
                      required
                    />
                    <button
                      type="button"
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPwd ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  Keep me signed in for 7 days on this device
                </label>

                <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
                  <LogIn className="h-4 w-4" />
                  Sign In Securely
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-600">
                New customer?{' '}
                <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700">
                  Create your account here
                </Link>
              </p>
            </>
          )}

          {mode === 'forgot' && (
            <>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
              <div className="mb-6">
                <h1 className="text-2xl font-extrabold text-navy-900">Reset Your Password</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your registered email address to request a password reset token.
                </p>
              </div>
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="input-label">
                    Registered Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field"
                    required
                  />
                </div>
                <Button type="submit" size="lg" loading={resetting} className="w-full">
                  <KeyRound className="h-4 w-4" />
                  Request Reset Token
                </Button>
              </form>
              <button
                type="button"
                onClick={() => setMode('reset')}
                className="mt-4 text-xs font-semibold text-teal-600 hover:underline cursor-pointer"
              >
                Already have a reset token? Enter it here
              </button>
            </>
          )}

          {mode === 'reset' && (
            <>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
              <div className="mb-5">
                <h1 className="text-2xl font-extrabold text-navy-900">Set New Password</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your reset token and choose a strong new password.
                </p>
              </div>

              {devResetToken && (
                <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
                  <p className="font-bold">Development Mode Reset Token:</p>
                  <p className="mt-1 break-all font-mono">{devResetToken}</p>
                </div>
              )}

              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="input-label">Reset Token</label>
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste your reset token"
                    className="input-field font-mono text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="input-label">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="input-label">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="input-field"
                    required
                  />
                </div>
                <Button type="submit" size="lg" loading={resetting} className="w-full">
                  Update Password
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
