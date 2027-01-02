import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Code2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  Trophy,
  UserPlus,
  X,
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
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Student signup fields (always creates a Student account — no role selection)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [grNumber, setGrNumber] = useState('');
  const [department, setDepartment] = useState('Computer Engineering');
  const [semester, setSemester] = useState(1);

  useEffect(() => {
    if (!authLoading && authUser) {
      navigate(`/${authUser.role}/dashboard`, { replace: true });
    }
  }, [authUser, authLoading, navigate]);

  const passwordRules = useMemo(
    () => [
      { label: 'At least 8 characters', ok: password.length >= 8 },
      { label: 'Uppercase letter (A-Z)', ok: /[A-Z]/.test(password) },
      { label: 'Lowercase letter (a-z)', ok: /[a-z]/.test(password) },
      { label: 'Number (0-9)', ok: /\d/.test(password) },
      { label: 'Special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const isPasswordStrong = passwordRules.every((r) => r.ok);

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

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!isPasswordStrong) {
      setError(
        'Please meet all password security rules (8+ chars, uppercase, lowercase, number, and special character).'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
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

  return (
    <div className="min-h-screen bg-[#FFF9E8] text-black flex flex-col justify-between">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b-2 border-black bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <PyArenaLogo size="md" showTagline />
          <div className="hidden sm:inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#8EE3C3] px-3.5 py-1 text-xs font-extrabold tracking-wide neo-shadow-sm">
            <Lock className="w-3.5 h-3.5" />
            <span>SECURE CAMPUS ARENA</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left Hero */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-black bg-[#C8B6F0] px-4 py-1 text-xs font-extrabold uppercase tracking-wider neo-shadow-sm">
              College Coding Platform • Practice &amp; Compete
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-black">
              Welcome to PyArena
            </h1>
            <p className="text-base font-semibold text-black/75 leading-relaxed">
              Sign in to your account or create a student profile to solve coding
              challenges in Python, JavaScript, C, and C++, earn Arena Points, and
              unlock smart problem hints.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border-2 border-black bg-[#8EE3C3] p-4 neo-shadow-sm">
                <Code2 className="w-6 h-6 text-black mb-2" />
                <p className="font-display text-sm font-bold">Interactive IDE</p>
                <p className="text-xs font-medium text-black/75 mt-1">
                  Code suggestions, dark mode, shortcuts &amp; live test runner.
                </p>
              </div>
              <div className="rounded-2xl border-2 border-black bg-[#FFD13B] p-4 neo-shadow-sm">
                <Trophy className="w-6 h-6 text-black mb-2" />
                <p className="font-display text-sm font-bold">Points &amp; Hints</p>
                <p className="text-xs font-medium text-black/75 mt-1">
                  Earn points for accepted code and spend them on problem hints.
                </p>
              </div>
              <div className="rounded-2xl border-2 border-black bg-[#C8B6F0] p-4 neo-shadow-sm">
                <GraduationCap className="w-6 h-6 text-black mb-2" />
                <p className="font-display text-sm font-bold">Campus Sync</p>
                <p className="text-xs font-medium text-black/75 mt-1">
                  Access your problems, score, and submissions from any laptop.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-black bg-white p-4 neo-shadow-sm flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#FFD13B]">
                <ShieldCheck className="w-5 h-5 text-black" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-black">
                  Role-Protected Sign In
                </p>
                <p className="text-xs font-medium text-black/75 mt-0.5 leading-relaxed">
                  Public registration always creates a verified <strong>Student</strong>{' '}
                  account. Faculty and Admin accounts are provisioned separately by your
                  institution administrator.
                </p>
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
                      Enter your registered email and password to continue.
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

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-black">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        className="w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 pr-10 text-sm font-medium text-black placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((s) => !s)}
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-black/65 hover:text-black cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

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
                      New accounts start as Students with <strong>+30 Welcome Points</strong>.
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

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-black">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Strong password"
                          required
                          className="w-full rounded-xl border-2 border-black bg-white px-3.5 py-2.5 pr-10 text-sm font-medium text-black placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-[#FFA033]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((s) => !s)}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-black/65 hover:text-black cursor-pointer"
                        >
                          {showRegPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <FormInput
                      label="Confirm Password"
                      type={showRegPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      required
                    />
                  </div>

                  {/* Live Password Security Checklist */}
                  <div className="rounded-xl border-2 border-black bg-[#FFF9E8] p-3 space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-black/70">
                      Password Security Requirements
                    </p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {passwordRules.map((rule) => (
                        <div
                          key={rule.label}
                          className={`flex items-center gap-1.5 text-xs font-semibold ${
                            rule.ok ? 'text-black' : 'text-black/55'
                          }`}
                        >
                          {rule.ok ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-black/40 shrink-0" />
                          )}
                          <span>{rule.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <PrimaryButton
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                    icon={<UserPlus className="w-4 h-4" />}
                  >
                    {submitting ? 'Creating Account...' : 'Create Student Account'}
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
          <span>Created by Team Chakaravyuh</span>
          <span>Multi-Language College Coding Platform</span>
        </div>
      </footer>
    </div>
  );
};
