import React, { useState } from 'react';
import {
  GraduationCap,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
  LogIn,
  User,
  Building2,
  Hash,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AcademicLevel } from '../../types';

type AuthMode = 'signin' | 'signup';
type PublicSignupRole = 'student' | 'lecturer';

export const LoginPage: React.FC = () => {
  const { login, registerAccount, authError, clearAuthError, supabaseConfig } = useApp();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');

  // Sign In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sign Up state (Strictly Student or Lecturer only)
  const [signupRole, setSignupRole] = useState<PublicSignupRole>('student');
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [matricNo, setMatricNo] = useState('');
  const [staffId, setStaffId] = useState('');
  const [level, setLevel] = useState<AcademicLevel>('100');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupSubmittedBanner, setSignupSubmittedBanner] = useState<{
    message: string;
    email: string;
    role: PublicSignupRole;
  } | null>(null);

  const displayError = error || authError;

  const switchMode = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setError(null);
    setSignupSubmittedBanner(null);
    clearAuthError();
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    clearAuthError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid departmental email address.');
      return;
    }
    if (!password) {
      setError('Please enter your portal password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(cleanEmail, password);
      if (!result.success) {
        setError(result.error || 'Unable to sign in. Please check your email and password.');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while signing in. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setSignupSubmittedBanner(null);
    clearAuthError();

    const cleanName = fullName.trim();
    const cleanEmail = signupEmail.trim().toLowerCase();
    const cleanDept = department.trim();
    const cleanMatric = matricNo.trim().toUpperCase();
    const cleanStaffId = staffId.trim().toUpperCase();

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (cleanDept.length < 2) {
      setError('Please enter your academic department.');
      return;
    }
    if (signupRole === 'student') {
      if (cleanMatric.length < 3) {
        setError('Please enter your official matriculation number.');
        return;
      }
    } else if (cleanStaffId.length < 3) {
      setError('Please enter your official Staff ID.');
      return;
    }
    if (signupPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerAccount({
        full_name: cleanName,
        email: cleanEmail,
        password: signupPassword,
        confirm_password: confirmPassword,
        role: signupRole,
        department: cleanDept,
        matric_no: signupRole === 'student' ? cleanMatric : undefined,
        staff_id: signupRole === 'lecturer' ? cleanStaffId : undefined,
        level: signupRole === 'student' ? level : undefined,
      });

      if (!result.success) {
        setError(result.message);
        return;
      }

      if (result.data?.requiresEmailConfirmation) {
        setSignupSubmittedBanner({
          message: result.message,
          email: cleanEmail,
          role: signupRole,
        });
        setSignupPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during registration. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitButtonStyle =
    'bg-[#14532D] hover:bg-[#166534] text-white focus:ring-[#14532D]';

  return (
    <div className="min-h-screen bg-[#F0FDF4] flex flex-col justify-center py-10 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center px-4">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#14532D] text-white flex items-center justify-center shadow-lg shadow-[#14532D]/20 mb-4 border-2 border-white">
          <GraduationCap className="w-9 h-9" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14532D] sm:text-3xl">
          Departmental Course Registration
        </h1>
        <p className="mt-1 text-sm text-[#166534] font-medium">
          Department of Computer Science • Faculty of Physical & Applied Sciences
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg px-4 sm:px-0">
        {!supabaseConfig.isConfigured && (
          <div className="mb-4 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Portal authentication service is currently unavailable. Please contact the Department Systems Administrator.
            </span>
          </div>
        )}

        <div className="bg-white py-6 px-6 shadow-md rounded-xl border border-[#DCFCE7] sm:px-8">
          {/* Mode Switcher: Sign In vs Create Account */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] mb-6">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => switchMode('signin')}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                authMode === 'signin'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#14532D] hover:bg-[#DCFCE7]/70'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => switchMode('signup')}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                authMode === 'signup'
                  ? 'bg-[#14532D] text-white shadow-xs'
                  : 'text-[#14532D] hover:bg-[#DCFCE7]/70'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Create Account
            </button>
          </div>

          {authMode === 'signin' ? (
            <form className="space-y-5" onSubmit={handleSignInSubmit} noValidate>
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Departmental Email Address
                </label>
                <div className="relative rounded-lg shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    disabled={isSubmitting}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-9 pr-3 py-2 sm:text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] focus:border-[#16A34A] bg-white disabled:bg-slate-50"
                    placeholder="e.g. admin@cs.edu.ng"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative rounded-lg shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    disabled={isSubmitting}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-9 pr-10 py-2 sm:text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] focus:border-[#16A34A] bg-white disabled:bg-slate-50"
                    placeholder="Enter your portal password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#16A34A]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {displayError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{displayError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !supabaseConfig.isConfigured}
                className={`w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-xs text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-offset-2 disabled:opacity-60 transition ${submitButtonStyle}`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In to DCRMS Portal
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-600">
                New Student or Lecturer?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-bold text-[#14532D] hover:text-[#16A34A] underline"
                >
                  Create an account
                </button>
              </p>
            </form>
          ) : signupSubmittedBanner ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <Clock className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-amber-950">
                    Registration Submitted — Pending Admin Approval
                  </h3>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {signupSubmittedBanner.message}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[#14532D]">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  Application Summary
                </div>
                <div className="text-slate-700">
                  Email: <span className="font-semibold">{signupSubmittedBanner.email}</span>
                </div>
                <div className="text-slate-700 capitalize">
                  Account Type: <span className="font-semibold">{signupSubmittedBanner.role}</span>
                </div>
                <div className="text-slate-700">
                  Approval Status:{' '}
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px] uppercase">
                    Pending Approval
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEmail(signupSubmittedBanner.email);
                  switchMode('signin');
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold transition"
              >
                Return to Sign In
              </button>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSignUpSubmit} noValidate>
              {/* Strictly Student or Lecturer Account Type */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14532D] mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setSignupRole('student');
                      setError(null);
                    }}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition ${
                      signupRole === 'student'
                        ? 'bg-[#14532D] text-white border-[#14532D] shadow-xs'
                        : 'bg-[#F0FDF4] text-[#14532D] border-[#DCFCE7] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    Student Account
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setSignupRole('lecturer');
                      setError(null);
                    }}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition ${
                      signupRole === 'lecturer'
                        ? 'bg-[#16A34A] text-white border-[#16A34A] shadow-xs'
                        : 'bg-[#F0FDF4] text-[#166534] border-[#DCFCE7] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    Lecturer Account
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Public registration is available for Students and Lecturers. Admin approval is required before access is activated.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                      <User className="h-4 w-4" />
                    </div>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      disabled={isSubmitting}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                      placeholder="e.g. Adaobi Okafor"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      required
                      disabled={isSubmitting}
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                      placeholder="you@cs.edu.ng"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="signup-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                  Department <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <input
                    id="signup-dept"
                    type="text"
                    required
                    disabled={isSubmitting}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                    placeholder="Computer Science"
                  />
                </div>
              </div>

              {signupRole === 'student' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-matric" className="block text-xs font-semibold text-slate-700 mb-1">
                      Matriculation Number <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                        <Hash className="h-4 w-4" />
                      </div>
                      <input
                        id="signup-matric"
                        type="text"
                        required
                        disabled={isSubmitting}
                        value={matricNo}
                        onChange={(e) => setMatricNo(e.target.value)}
                        className="block w-full pl-9 pr-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                        placeholder="CSC/2023/001"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-level" className="block text-xs font-semibold text-slate-700 mb-1">
                      Academic Level <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="signup-level"
                      disabled={isSubmitting}
                      value={level}
                      onChange={(e) => setLevel(e.target.value as AcademicLevel)}
                      className="block w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                    >
                      <option value="100">100 Level</option>
                      <option value="200">200 Level</option>
                      <option value="300">300 Level</option>
                      <option value="400">400 Level</option>
                      <option value="500">500 Level</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="signup-staffid" className="block text-xs font-semibold text-slate-700 mb-1">
                    Staff ID <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                      <Hash className="h-4 w-4" />
                    </div>
                    <input
                      id="signup-staffid"
                      type="text"
                      required
                      disabled={isSubmitting}
                      value={staffId}
                      onChange={(e) => setStaffId(e.target.value)}
                      className="block w-full pl-9 pr-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                      placeholder="STAFF/CSC/042"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Password <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="signup-password"
                      type={showSignupPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      disabled={isSubmitting}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="block w-full pl-9 pr-9 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                      placeholder="Min. 8 chars"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-[#16A34A]"
                      aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                    >
                      {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-confirm-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm Password <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#16A34A]">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="signup-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      disabled={isSubmitting}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="block w-full pl-9 pr-9 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white disabled:bg-slate-50"
                      placeholder="Re-enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-[#16A34A]"
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {displayError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{displayError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !supabaseConfig.isConfigured}
                className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-xs text-sm font-semibold bg-[#14532D] hover:bg-[#166534] text-white focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-[#14532D] disabled:opacity-60 transition"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Registration...
                  </>
                ) : (
                  <>
                    Submit Registration for Approval
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-600">
                Already have an approved account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="font-bold text-[#14532D] hover:text-[#16A34A] underline"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[#DCFCE7]">
            <div className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <div className="text-[11px] text-[#14532D] leading-relaxed">
                <span className="font-bold block mb-0.5">Role-Based Academic Access</span>
                Self-registered student and lecturer accounts start with Pending status and require Departmental Administrator approval before accessing protected course records.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
