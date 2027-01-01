import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2,
  Database,
  GraduationCap,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { FormInput } from '../components/common/FormInput';
import { PrimaryButton } from '../components/common/PrimaryButton';
import { PyArenaLogo } from '../components/common/PyArenaLogo';
import { useApp } from '../context/AppContext';

type AuthMode = 'login' | 'register';

export const RoleSelection: React.FC = () => {
  const navigate = useNavigate();
  const { authUser, authLoading, login, register } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Student signup fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [grNumber, setGrNumber] = useState('');
  const [department, setDepartment] = useState('Computer Engineering');
  const [semester, setSemester] = useState(1);

  useEffect(() => {
    if (!authLoading && authUser) {
      navigate(`/${authUser.role}/dashboard`, { replace: true });
    }
  }, [authUser, authLoading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(loginEmail.trim(), loginPassword);
      navigate(`/${user.role}/dashboard`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        grNumber: grNumber.trim() || undefined,
        department,
        semester,
      });
      navigate(`/${user.role}/dashboard`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setError('');
    setLoginEmail(demoEmail);
    setLoginPassword(demoPassword);
  };

  return (
    <div className="min-h-screen bg-[#FFF9E8] text-black flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b-2 border-black bg-white/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <PyArenaLogo size="md" showTagline />
          <div className="hidden sm:inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#8EE3C3] px-3.5 py-1 text-xs font-extrabold tracking-wide neo-shadow-sm">
            <Database className="w-3.5 h-3.5" />
            <span>FASTAPI + MONGODB LIVE</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Hero & Role Info */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#C8B6F0] px-4 py-1 text-xs font-extrabold uppercase tracking-wider neo-shadow-sm">
              College Coding Platform • Multi-Device Sync
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-black">
              Welcome to PyArena
            </h1>
            <p className="text-base font-semibold text-black/75 leading-relaxed">
              Create your student account with email &amp; password, solve coding challenges,
              and sync every student, question, and submission across all laptops via MongoDB.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border-2 border-black bg-[#FFD13B] p-4 neo-shadow-sm">
                <ShieldCheck className="w-6 h-6 text-black mb-2" />
                <p className="font-display text-sm font-bold">Admin Portal</p>
                <p className="text-xs font-medium text-black/75 mt-1">
                  See all registered students, manage faculty &amp; groups.
                </p>
              </div>
              <div className="rounded-2xl border-2 border-black bg-[#C8B6F0] p-4 neo-shadow-sm">
                <GraduationCap className="w-6 h-6 text-black mb-2" />
                <p className="font-display text-sm font-bold">Faculty Studio</p>
                <p className="text-xs font-medium text-black/75 mt-1">
                  Publish problems &amp; test cases visible to every student.
                </p>
              </div>
              <div className="rounded-2xl border-2 border-black bg-[#8EE3C3] p-4 neo-shadow-sm">
                <Code2 className="w-6 h-6 text-black mb-2" />
                <p className="font-display text-sm font-bold">Student Arena</p>
                <p className="text-xs font-medium text-black/75 mt-1">
                  Sign up, run Python code live, and track progress.
                </p>
              </div>
            </div>

            {/* Starter Credentials Helper */}
            <div className="rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm">
              <p className="text-xs font-extrabold uppercase tracking-wider text-black/65 mb-2">
                Default Seeded Accounts (Click to Fill Sign-In)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('admin@pyarena.edu', 'Admin@123')}
                  className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-2 text-left hover:bg-[#FFD13B] cursor-pointer transition-colors"
                >
                  <p className="text-xs font-extrabold">Admin</p>
                  <p className="font-mono text-[11px] text-black/75 truncate">
                    admin@pyarena.edu
                  </p>
                  <p className="font-mono text-[10px] text-black/60">Admin@123</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('faculty@pyarena.edu', 'Faculty@123')}
                  className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-2 text-left hover:bg-[#C8B6F0] cursor-pointer transition-colors"
                >
                  <p className="text-xs font-extrabold">Faculty</p>
                  <p className="font-mono text-[11px] text-black/75 truncate">
                    faculty@pyarena.edu
                  </p>
                  <p className="font-mono text-[10px] text-black/60">Faculty@123</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('student@pyarena.edu', 'Student@123')}
                  className="rounded-xl border-2 border-black bg-[#FFF9E8] px-3 py-2 text-left hover:bg-[#8EE3C3] cursor-pointer transition-colors"
                >
                  <p className="text-xs font-extrabold">Student</p>
                  <p className="font-mono text-[11px] text-black/75 truncate">
                    student@pyarena.edu
                  </p>
                  <p className="font-mono text-[10px] text-black/60">Student@123</p>
                </button>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border-2 border-black bg-white p-6 sm:p-7 neo-shadow">
              {/* Tabs */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-black bg-[#FFF9E8] p-1.5 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'border-2 border-black bg-[#FFD13B] neo-shadow-sm'
                      : 'border-2 border-transparent text-black/70 hover:text-black'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'border-2 border-black bg-[#8EE3C3] neo-shadow-sm'
                      : 'border-2 border-transparent text-black/70 hover:text-black'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create Account</span>
                </button>
              </div>

              {error && (
                <div className="mb-4 rounded-xl border-2 border-black bg-[#FFD13B] p-3 text-xs font-bold text-black">
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold">
                      Sign In to Your Arena
                    </h2>
                    <p className="text-xs font-medium text-black/65 mt-0.5">
                      Students, Faculty, and Admins sign in with their email &amp; password.
                    </p>
                  </div>

                  <FormInput
                    label="Email Address"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@college.edu"
                    required
                  />

                  <FormInput
                    label="Password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />

                  <PrimaryButton
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                    icon={<LogIn className="w-4 h-4" />}
                  >
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </PrimaryButton>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold">
                      Create Student Account
                    </h2>
                    <p className="text-xs font-medium text-black/65 mt-0.5">
                      Your profile is saved in MongoDB and immediately visible to Admin.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormInput
                      label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Riya Patel"
                      required
                    />
                    <FormInput
                      label="GR Number (Optional)"
                      value={grNumber}
                      onChange={(e) => setGrNumber(e.target.value)}
                      placeholder="Auto-assigned if blank"
                    />
                  </div>

                  <FormInput
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="riya.patel@college.edu"
                    required
                  />

                  <FormInput
                    label="Password (min 6 chars)"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    minLength={6}
                    required
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-black">
                        Department
                      </label>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
                      >
                        <option>Computer Engineering</option>
                        <option>Information Technology</option>
                        <option>AI & Data Science</option>
                        <option>Electronics & CS</option>
                      </select>
                    </div>

                    <FormInput
                      label="Semester"
                      type="number"
                      min={1}
                      max={8}
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value) || 1)}
                    />
                  </div>

                  <PrimaryButton
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                    icon={<UserPlus className="w-4 h-4" />}
                  >
                    {submitting ? 'Creating Account...' : 'Create Account & Enter Arena'}
                  </PrimaryButton>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-black bg-white py-4">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 text-xs font-bold text-black/70">
          <span>PyArena. — CODE • PRACTICE • COMPETE</span>
          <span>React + TypeScript + FastAPI + MongoDB Atlas</span>
        </div>
      </footer>
    </div>
  );
};
