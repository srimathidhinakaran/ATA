import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LogIn, ShieldCheck, UserCheck, Lock, User, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const expired = searchParams.get('expired') === '1';
  const nextUrl = searchParams.get('next');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Please enter your User ID / Email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await login(identifier.trim(), password);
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

  const fillDemo = (id, pwd) => {
    setIdentifier(id);
    setPassword(pwd);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-9 text-white lg:col-span-5 lg:flex">
          <div>
            <Logo light size="lg" />
            <h2 className="mt-8 font-display text-2xl font-extrabold leading-snug">
              Welcome back to XYZ Travels ATA Portal
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in with your auto-generated User ID (e.g., <code className="text-teal-300">PR1001</code>) or registered email address to access your role-based dashboard.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <p className="text-[11px] font-bold uppercase tracking-widest text-teal-400">
              Quick Demo Credentials
            </p>
            <button
              type="button"
              onClick={() => fillDemo('AD1000', 'Admin@123')}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2.5 text-left text-xs transition hover:bg-white/20 cursor-pointer"
            >
              <div>
                <p className="font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-400" /> Administrator
                </p>
                <p className="text-slate-300 mt-0.5">AD1000 / Admin@123</p>
              </div>
              <span className="rounded-md bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-300">Fill</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('PR1001', 'Customer@123')}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2.5 text-left text-xs transition hover:bg-white/20 cursor-pointer"
            >
              <div>
                <p className="font-bold text-white flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-sky-400" /> Customer (Priya)
                </p>
                <p className="text-slate-300 mt-0.5">PR1001 / Customer@123</p>
              </div>
              <span className="rounded-md bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-300">Fill</span>
            </button>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-7 sm:p-10 lg:col-span-7">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold text-navy-900">Sign In</h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your credentials to continue to your workspace.
            </p>
          </div>

          {expired && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
              Your previous session expired or was signed out. Please log in again.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label">User ID or Email Address</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. PR1001 or admin@xyztravels.com"
                  autoComplete="username"
                  className="input-field pl-9"
                  required
                />
              </div>
            </div>

            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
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
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" loading={submitting} className="w-full mt-2">
              <LogIn className="h-4 w-4" />
              Sign In Securely
            </Button>
          </form>

          {/* Mobile quick fill */}
          <div className="mt-5 flex flex-wrap gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => fillDemo('AD1000', 'Admin@123')}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-navy-900"
            >
              Demo Admin (AD1000)
            </button>
            <button
              type="button"
              onClick={() => fillDemo('PR1001', 'Customer@123')}
              className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700"
            >
              Demo Customer (PR1001)
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New customer?{' '}
            <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700">
              Create your account here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
