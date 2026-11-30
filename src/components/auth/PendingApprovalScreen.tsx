import React, { useState } from 'react';
import {
  GraduationCap,
  Clock,
  XCircle,
  RefreshCw,
  LogOut,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const PendingApprovalScreen: React.FC = () => {
  const { currentUser, refreshCurrentUserStatus, logout } = useApp();
  const [isChecking, setIsChecking] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);

  if (!currentUser) return null;

  const isRejected = currentUser.approval_status === 'rejected';

  const handleCheckStatus = async () => {
    if (isChecking) return;
    setIsChecking(true);
    setStatusFeedback(null);
    try {
      const result = await refreshCurrentUserStatus();
      const nowRejected = result.data?.approval_status === 'rejected';
      setStatusFeedback({
        type: result.success ? 'success' : nowRejected ? 'error' : 'info',
        text: result.message,
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0FDF4] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center px-4">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#14532D] text-white flex items-center justify-center shadow-lg shadow-[#14532D]/20 mb-4 border-2 border-white">
          <GraduationCap className="w-9 h-9" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14532D] sm:text-3xl">
          Departmental Course Registration
        </h1>
        <p className="mt-1 text-sm text-[#166534] font-medium">
          Department of Computer Science • Account Verification Portal
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg px-4 sm:px-0">
        <div className="bg-white rounded-2xl shadow-md border border-[#DCFCE7] overflow-hidden">
          <div
            className={`px-6 py-5 border-b flex items-center gap-3 ${
              isRejected
                ? 'bg-rose-50 border-rose-200'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                isRejected
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {isRejected ? <XCircle className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
            </div>
            <div>
              <span
                className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded mb-1 ${
                  isRejected
                    ? 'bg-rose-200 text-rose-900'
                    : 'bg-amber-200 text-amber-900'
                }`}
              >
                {isRejected ? 'Application Rejected' : 'Pending Admin Approval'}
              </span>
              <h2
                className={`text-base font-bold ${
                  isRejected ? 'text-rose-950' : 'text-amber-950'
                }`}
              >
                {isRejected
                  ? 'Your Account Application Was Declined'
                  : 'Your Account Is Awaiting Administrator Approval'}
              </h2>
            </div>
          </div>

          <div className="p-6 space-y-5 text-sm">
            <p className="text-xs text-slate-600 leading-relaxed">
              {isRejected
                ? 'An administrator reviewed your registration request and declined portal access. Please review the details below or contact the Department Administration for assistance.'
                : 'Thank you for registering for the DCRMS portal. For departmental security, a Department Administrator must verify your details and approve your account before you can access dashboards, courses, or registration records.'}
            </p>

            {isRejected && currentUser.rejection_reason && (
              <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                <span className="font-bold block mb-0.5">Administrator Note:</span>
                <span>{currentUser.rejection_reason}</span>
              </div>
            )}

            <div className="bg-[#F0FDF4] border border-[#DCFCE7] rounded-xl p-4 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#14532D]">
                Submitted Application Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Full Name</span>
                  <span className="font-semibold text-slate-900">{currentUser.full_name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Email Address</span>
                  <span className="font-semibold text-slate-900 break-all">{currentUser.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Requested Role</span>
                  <span className="font-semibold text-[#14532D] capitalize">{currentUser.role}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Department</span>
                  <span className="font-semibold text-slate-900">{currentUser.department}</span>
                </div>
                {currentUser.role === 'student' ? (
                  <>
                    <div>
                      <span className="text-slate-500 block">Matriculation Number</span>
                      <span className="font-mono font-bold text-[#14532D]">
                        {currentUser.matric_no || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Academic Level</span>
                      <span className="font-semibold text-slate-900">
                        {currentUser.level ? `${currentUser.level} Level` : '—'}
                      </span>
                    </div>
                  </>
                ) : (
                  <div>
                    <span className="text-slate-500 block">Staff ID</span>
                    <span className="font-mono font-bold text-[#14532D]">
                      {currentUser.staff_id || '—'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {statusFeedback && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  statusFeedback.type === 'success'
                    ? 'bg-[#F0FDF4] border-[#22C55E] text-[#14532D]'
                    : statusFeedback.type === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {statusFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={isChecking || isSigningOut}
                onClick={handleCheckStatus}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold transition disabled:opacity-60"
              >
                {isChecking ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {isChecking ? 'Checking Status...' : 'Check Approval Status'}
              </button>

              <button
                type="button"
                disabled={isChecking || isSigningOut}
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition disabled:opacity-60"
              >
                {isSigningOut ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                Sign Out
              </button>
            </div>

            <div className="pt-3 border-t border-[#DCFCE7] flex items-start gap-2 text-[11px] text-[#14532D]">
              <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <span>
                Student course registration, lecturer allocations, and departmental academic records remain restricted until your application status is approved.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
