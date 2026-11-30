import React, { useState } from 'react';
import {
  Users,
  Search,
  Eye,
  Pencil,
  Power,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  RefreshCw,
  Clock,
  UserCheck,
  UserX,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AcademicLevel, ApprovalStatus, UserProfile, UserRole } from '../../types';
import { ConfirmDialog } from '../common/ConfirmDialog';

export const UserManagementSection: React.FC = () => {
  const {
    currentUser,
    users,
    isDataLoading,
    refreshPortalData,
    updateUserAccount,
    reviewAccountApplication,
  } = useApp();

  // Directory filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Pending Account Approvals filters
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [appRoleFilter, setAppRoleFilter] = useState<'all' | 'student' | 'lecturer'>('all');
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | ApprovalStatus>('pending');

  const [bannerFeedback, setBannerFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // View Modal
  const [viewingUser, setViewingUser] = useState<UserProfile | null>(null);

  // Edit Modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('student');
  const [editMatricNo, setEditMatricNo] = useState('');
  const [editStaffId, setEditStaffId] = useState('');
  const [editLevel, setEditLevel] = useState<AcademicLevel>('100');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Toggle Active Confirmation
  const [statusTargetUser, setStatusTargetUser] = useState<UserProfile | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  // Application Review Modals (Approve Confirm & Reject Reason Modal)
  const [approveTargetUser, setApproveTargetUser] = useState<UserProfile | null>(null);
  const [rejectTargetUser, setRejectTargetUser] = useState<UserProfile | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [reviewingUserId, setReviewingUserId] = useState<string | null>(null);

  // Exclude Admins from self-registration application queue
  const applicantUsers = users.filter((u) => u.role !== 'admin');

  const filteredApplications = applicantUsers.filter((u) => {
    const q = appSearchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.matric_no || '').toLowerCase().includes(q) ||
      (u.staff_id || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q);
    const matchesRole = appRoleFilter === 'all' || u.role === appRoleFilter;
    const effectiveApproval: ApprovalStatus = u.approval_status ?? 'approved';
    const matchesApproval =
      appStatusFilter === 'all' || effectiveApproval === appStatusFilter;
    return matchesSearch && matchesRole && matchesApproval;
  });

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.matric_no || '').toLowerCase().includes(q) ||
      (u.staff_id || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const isActive = u.is_active !== false;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && isActive) ||
      (statusFilter === 'inactive' && !isActive);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const openEditModal = (user: UserProfile) => {
    setEditingUser(user);
    setEditFullName(user.full_name);
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditMatricNo(user.matric_no || '');
    setEditStaffId(user.staff_id || '');
    setEditLevel(user.level || '100');
    setEditIsActive(user.is_active !== false);
    setEditError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || isUpdating) return;

    const trimmedName = editFullName.trim();
    const trimmedEmail = editEmail.trim();
    if (trimmedName.length < 2) {
      setEditError('Full name must be at least 2 characters long.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEditError('Please enter a valid email address.');
      return;
    }

    setEditError(null);
    setIsUpdating(true);

    try {
      const result = await updateUserAccount(editingUser.id, {
        full_name: trimmedName,
        email: trimmedEmail,
        role: editRole,
        matric_no: editRole === 'student' ? editMatricNo : undefined,
        staff_id: editRole !== 'student' ? editStaffId : undefined,
        level: editRole === 'student' ? editLevel : undefined,
        is_active: editIsActive,
      });

      if (!result.success) {
        setEditError(result.message);
        return;
      }

      setBannerFeedback({ type: 'success', text: result.message });
      setEditingUser(null);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusTargetUser || isTogglingStatus) return;
    setIsTogglingStatus(true);
    try {
      const nextActive = statusTargetUser.is_active === false;
      const result = await updateUserAccount(statusTargetUser.id, {
        full_name: statusTargetUser.full_name,
        email: statusTargetUser.email,
        role: statusTargetUser.role,
        matric_no: statusTargetUser.matric_no,
        staff_id: statusTargetUser.staff_id,
        level: statusTargetUser.level,
        is_active: nextActive,
      });

      setBannerFeedback({
        type: result.success ? 'success' : 'error',
        text: result.message,
      });
      setStatusTargetUser(null);
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleConfirmApprove = async () => {
    if (!approveTargetUser || reviewingUserId) return;
    setReviewingUserId(approveTargetUser.id);
    try {
      const result = await reviewAccountApplication(approveTargetUser.id, 'approved');
      setBannerFeedback({
        type: result.success ? 'success' : 'error',
        text: result.message,
      });
      if (result.success && viewingUser?.id === approveTargetUser.id && result.data) {
        setViewingUser(result.data);
      }
      setApproveTargetUser(null);
    } finally {
      setReviewingUserId(null);
    }
  };

  const openRejectModal = (user: UserProfile) => {
    setRejectTargetUser(user);
    setRejectionReason(user.rejection_reason || '');
    setRejectError(null);
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTargetUser || reviewingUserId) return;

    const trimmedReason = rejectionReason.trim();
    if (trimmedReason.length > 0 && trimmedReason.length < 3) {
      setRejectError('If providing a rejection reason, enter at least 3 characters.');
      return;
    }

    setRejectError(null);
    setReviewingUserId(rejectTargetUser.id);
    try {
      const result = await reviewAccountApplication(
        rejectTargetUser.id,
        'rejected',
        trimmedReason || undefined
      );
      if (!result.success) {
        setRejectError(result.message);
        return;
      }
      setBannerFeedback({ type: 'success', text: result.message });
      if (viewingUser?.id === rejectTargetUser.id && result.data) {
        setViewingUser(result.data);
      }
      setRejectTargetUser(null);
      setRejectionReason('');
    } finally {
      setReviewingUserId(null);
    }
  };

  const pendingCount = applicantUsers.filter((u) => u.approval_status === 'pending').length;
  const rejectedCount = applicantUsers.filter((u) => u.approval_status === 'rejected').length;
  const studentCount = users.filter((u) => u.role === 'student').length;
  const lecturerCount = users.filter((u) => u.role === 'lecturer').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const inactiveCount = users.filter((u) => u.is_active === false).length;

  const renderApprovalBadge = (status?: ApprovalStatus) => {
    const resolved = status ?? 'approved';
    if (resolved === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded uppercase bg-amber-100 text-amber-900">
          <Clock className="w-3 h-3" />
          Pending
        </span>
      );
    }
    if (resolved === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded uppercase bg-rose-100 text-rose-800">
          <UserX className="w-3 h-3" />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded uppercase bg-[#DCFCE7] text-[#14532D]">
        <CheckCircle2 className="w-3 h-3" />
        Approved
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {bannerFeedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            bannerFeedback.type === 'success'
              ? 'bg-[#F0FDF4] border-[#22C55E] text-[#14532D]'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {bannerFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{bannerFeedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerFeedback(null)}
            className="underline font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Role & Approval Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div
          className={`p-3.5 rounded-xl border text-xs ${
            pendingCount > 0
              ? 'bg-amber-50 border-amber-300'
              : 'bg-white border-[#14532D]/20'
          }`}
        >
          <div className="text-slate-600 font-semibold">Pending Approvals</div>
          <div
            className={`text-xl font-bold mt-0.5 ${
              pendingCount > 0 ? 'text-amber-800' : 'text-[#14532D]'
            }`}
          >
            {pendingCount}
          </div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-[#14532D]/20 text-xs">
          <div className="text-slate-500 font-semibold">Students</div>
          <div className="text-xl font-bold text-[#14532D] mt-0.5">{studentCount}</div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-[#14532D]/20 text-xs">
          <div className="text-slate-500 font-semibold">Lecturers</div>
          <div className="text-xl font-bold text-[#14532D] mt-0.5">{lecturerCount}</div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-[#14532D]/20 text-xs">
          <div className="text-slate-500 font-semibold">Administrators</div>
          <div className="text-xl font-bold text-[#14532D] mt-0.5">{adminCount}</div>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-[#14532D]/20 text-xs">
          <div className="text-slate-500 font-semibold">Inactive / Pending</div>
          <div className="text-xl font-bold text-rose-700 mt-0.5">{inactiveCount}</div>
        </div>
      </div>

      {/* Pending Account Approvals Card */}
      <div className="bg-white rounded-xl border border-[#14532D]/25 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[#F0FDF4]/60">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[#14532D] flex items-center gap-2">
                <UserCheck className="w-5 h-5" />
                Pending Account Approvals
              </h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  pendingCount > 0
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-[#DCFCE7] text-[#14532D]'
                }`}
              >
                {pendingCount} Pending
              </span>
              {rejectedCount > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                  {rejectedCount} Rejected
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Review self-registered Student and Lecturer applications before granting portal access
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#166534] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search applicant, email, ID..."
                value={appSearchQuery}
                onChange={(e) => setAppSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white"
              />
            </div>

            <select
              value={appStatusFilter}
              onChange={(e) => setAppStatusFilter(e.target.value as 'all' | ApprovalStatus)}
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
            >
              <option value="pending">Pending Only ({pendingCount})</option>
              <option value="rejected">Rejected ({rejectedCount})</option>
              <option value="approved">Approved</option>
              <option value="all">All Applications</option>
            </select>

            <select
              value={appRoleFilter}
              onChange={(e) =>
                setAppRoleFilter(e.target.value as 'all' | 'student' | 'lecturer')
              }
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
            >
              <option value="all">All Applicant Roles</option>
              <option value="student">Students Only</option>
              <option value="lecturer">Lecturers Only</option>
            </select>

            <button
              type="button"
              onClick={() => void refreshPortalData()}
              disabled={isDataLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDataLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#14532D] text-white text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 font-semibold">Applicant</th>
                <th className="py-3 px-4 font-semibold">Account Type</th>
                <th className="py-3 px-4 font-semibold">Department & ID</th>
                <th className="py-3 px-4 font-semibold">Approval Status</th>
                <th className="py-3 px-4 font-semibold">Submitted</th>
                <th className="py-3 px-4 font-semibold text-right">Review Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredApplications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    {isDataLoading
                      ? 'Loading account applications...'
                      : appStatusFilter === 'pending' && !appSearchQuery && appRoleFilter === 'all'
                        ? 'No pending student or lecturer applications at the moment.'
                        : 'No applications match the selected search or filters.'}
                  </td>
                </tr>
              ) : (
                filteredApplications.map((applicant) => {
                  const status = applicant.approval_status ?? 'approved';
                  const isBusy = reviewingUserId === applicant.id;
                  return (
                    <tr key={`app-${applicant.id}`} className="hover:bg-[#F0FDF4]/60 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{applicant.full_name}</div>
                        <div className="text-xs text-slate-500">{applicant.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                            applicant.role === 'lecturer'
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : 'bg-[#F0FDF4] text-[#166534] border border-[#22C55E]/40'
                          }`}
                        >
                          {applicant.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-medium text-slate-800">{applicant.department}</div>
                        <div className="font-mono text-slate-600 mt-0.5">
                          {applicant.role === 'student'
                            ? `${applicant.matric_no || '—'} • ${applicant.level ? `${applicant.level}L` : '—'}`
                            : applicant.staff_id || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{renderApprovalBadge(status)}</div>
                        {status === 'rejected' && applicant.rejection_reason && (
                          <div className="text-[11px] text-rose-700 mt-1 max-w-xs truncate" title={applicant.rejection_reason}>
                            Reason: {applicant.rejection_reason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {applicant.created_at ? applicant.created_at.slice(0, 10) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingUser(applicant)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1 transition"
                            title="View applicant details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details
                          </button>

                          {status !== 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setApproveTargetUser(applicant)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition"
                              title="Approve account application"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              Approve
                            </button>
                          )}

                          {status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openRejectModal(applicant)}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition"
                              title="Reject account application"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Directory Card */}
      <div className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#14532D] flex items-center gap-2">
              <Users className="w-5 h-5" />
              Departmental User Accounts
            </h2>
            <p className="text-xs text-slate-500">
              Search, view, edit, and manage active status for student, lecturer, and admin profiles
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#166534] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, email, matric or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="lecturer">Lecturers</option>
              <option value="admin">Admins</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive / Pending</option>
            </select>

            <button
              type="button"
              onClick={() => void refreshPortalData()}
              disabled={isDataLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition"
              title="Reload user accounts"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDataLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#14532D] text-white text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Matric No / Staff ID</th>
                <th className="py-3 px-4 font-semibold">Level</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                    {isDataLoading
                      ? 'Loading departmental accounts...'
                      : 'No user accounts match the selected search or filters.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isSelf = currentUser?.id === user.id;
                  const isActive = user.is_active !== false;
                  const approvalStatus = user.approval_status ?? 'approved';
                  return (
                    <tr key={user.id} className="hover:bg-[#F0FDF4]/60 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {user.full_name}
                          {isSelf && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#14532D] font-bold">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{user.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                            user.role === 'admin'
                              ? 'bg-[#14532D] text-white'
                              : user.role === 'lecturer'
                                ? 'bg-[#DCFCE7] text-[#14532D]'
                                : 'bg-[#F0FDF4] text-[#166534] border border-[#22C55E]/40'
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">
                        {user.role === 'student'
                          ? user.matric_no || '—'
                          : user.staff_id || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {user.role === 'student' && user.level ? `${user.level}L` : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {approvalStatus === 'pending' ? (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded uppercase bg-amber-100 text-amber-900">
                            Pending Approval
                          </span>
                        ) : approvalStatus === 'rejected' ? (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded uppercase bg-rose-100 text-rose-800">
                            Rejected
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                              isActive
                                ? 'bg-[#DCFCE7] text-[#14532D]'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isActive ? 'Active' : 'Deactivated'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingUser(user)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-[#14532D] hover:bg-[#F0FDF4] transition"
                            title="View profile details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-[#14532D] hover:bg-[#F0FDF4] transition"
                            title="Edit user profile"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setStatusTargetUser(user)}
                            className={`p-1.5 rounded-lg transition disabled:opacity-35 ${
                              isActive
                                ? 'text-rose-600 hover:bg-rose-50'
                                : 'text-[#16A34A] hover:bg-[#DCFCE7]'
                            }`}
                            title={
                              isSelf
                                ? 'You cannot deactivate your own Admin session'
                                : isActive
                                  ? 'Deactivate user account'
                                  : 'Activate user account'
                            }
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: View Individual Profile / Applicant Details */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-[#14532D]/20 w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-[#14532D] text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Account & Application Details</h3>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-[#14532D] text-white flex items-center justify-center font-bold text-base shrink-0">
                    {viewingUser.full_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{viewingUser.full_name}</div>
                    <div className="text-xs text-[#166534] capitalize font-semibold">
                      {viewingUser.role} • {viewingUser.is_active !== false ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                </div>
                {viewingUser.role !== 'admin' && renderApprovalBadge(viewingUser.approval_status)}
              </div>

              {viewingUser.approval_status === 'rejected' && viewingUser.rejection_reason && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                  <span className="font-bold block mb-0.5">Rejection Reason:</span>
                  <span>{viewingUser.rejection_reason}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Email Address</span>
                  <span className="font-semibold text-slate-800 break-all">{viewingUser.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Department</span>
                  <span className="font-semibold text-slate-800">{viewingUser.department}</span>
                </div>
                {viewingUser.role === 'student' && (
                  <>
                    <div>
                      <span className="text-slate-400 block">Matriculation No.</span>
                      <span className="font-mono font-bold text-[#14532D]">
                        {viewingUser.matric_no || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Academic Level</span>
                      <span className="font-semibold text-slate-800">
                        {viewingUser.level ? `${viewingUser.level} Level` : '—'}
                      </span>
                    </div>
                  </>
                )}
                {viewingUser.role !== 'student' && (
                  <div>
                    <span className="text-slate-400 block">Staff ID</span>
                    <span className="font-mono font-bold text-[#14532D]">
                      {viewingUser.staff_id || '—'}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400 block">Account Created</span>
                  <span className="font-mono text-slate-700">
                    {viewingUser.created_at ? viewingUser.created_at.slice(0, 10) : '—'}
                  </span>
                </div>
                {viewingUser.reviewed_at && (
                  <div>
                    <span className="text-slate-400 block">Last Reviewed</span>
                    <span className="font-mono text-slate-700">
                      {viewingUser.reviewed_at.slice(0, 10)}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap justify-end gap-2">
                {viewingUser.role !== 'admin' && viewingUser.approval_status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => setApproveTargetUser(viewingUser)}
                    className="px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {viewingUser.role !== 'admin' && viewingUser.approval_status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => openRejectModal(viewingUser)}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingUser;
                    setViewingUser(null);
                    openEditModal(target);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setViewingUser(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit User Profile */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-[#14532D]/20 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-[#14532D] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="font-bold text-base">Edit User Profile</h3>
              </div>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setEditingUser(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} noValidate className="flex flex-col flex-1 min-h-0 text-sm">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#14532D] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      disabled={isUpdating}
                      value={editFullName}
                      onChange={(e) => setEditFullName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#14532D] mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      disabled={isUpdating}
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#14532D] mb-1">Assigned Role</label>
                    <select
                      value={editRole}
                      disabled={isUpdating || editingUser.id === currentUser?.id}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                    >
                      <option value="student">Student</option>
                      <option value="lecturer">Lecturer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#14532D] mb-1">Account Status</label>
                    <select
                      value={editIsActive ? 'active' : 'inactive'}
                      disabled={isUpdating || editingUser.id === currentUser?.id}
                      onChange={(e) => setEditIsActive(e.target.value === 'active')}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Deactivated</option>
                    </select>
                  </div>
                </div>

                {editRole === 'student' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#14532D] mb-1">Matriculation Number</label>
                      <input
                        type="text"
                        disabled={isUpdating}
                        value={editMatricNo}
                        onChange={(e) => setEditMatricNo(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14532D] mb-1">Academic Level</label>
                      <select
                        value={editLevel}
                        disabled={isUpdating}
                        onChange={(e) => setEditLevel(e.target.value as AcademicLevel)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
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
                    <label className="block text-xs font-bold text-[#14532D] mb-1">
                      Staff ID {editRole === 'admin' && <span className="text-slate-400 font-normal">(Optional)</span>}
                    </label>
                    <input
                      type="text"
                      disabled={isUpdating}
                      value={editStaffId}
                      onChange={(e) => setEditStaffId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                    />
                  </div>
                )}
              </div>

              <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 shrink-0 space-y-3">
                {editError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{editError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reject Account Application with Reason */}
      {rejectTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-rose-200 w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-rose-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserX className="w-5 h-5" />
                <h3 className="font-bold text-base">Reject Account Application</h3>
              </div>
              <button
                type="button"
                disabled={Boolean(reviewingUserId)}
                onClick={() => setRejectTargetUser(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} noValidate className="p-6 space-y-4 text-sm">
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-950">
                <div className="font-bold">{rejectTargetUser.full_name}</div>
                <div className="text-rose-800">
                  {rejectTargetUser.email} • <span className="capitalize">{rejectTargetUser.role}</span>
                </div>
              </div>

              <div>
                <label htmlFor="rejection-reason" className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Rejection <span className="font-normal text-slate-400">(Visible to applicant)</span>
                </label>
                <textarea
                  id="rejection-reason"
                  rows={3}
                  disabled={Boolean(reviewingUserId)}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Matriculation number does not match departmental records."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {rejectError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{rejectError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={Boolean(reviewingUserId)}
                  onClick={() => setRejectTargetUser(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(reviewingUserId)}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {reviewingUserId === rejectTargetUser.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation: Approve Account Application */}
      <ConfirmDialog
        isOpen={Boolean(approveTargetUser)}
        title="Approve Account Application"
        message={`Approve ${approveTargetUser?.full_name} (${approveTargetUser?.email}) as a ${approveTargetUser?.role}? They will immediately gain access to the ${approveTargetUser?.role} portal.`}
        confirmLabel="Approve Account"
        tone="primary"
        isProcessing={Boolean(approveTargetUser && reviewingUserId === approveTargetUser.id)}
        onConfirm={handleConfirmApprove}
        onCancel={() => setApproveTargetUser(null)}
      />

      {/* Confirmation: Activate / Deactivate */}
      <ConfirmDialog
        isOpen={Boolean(statusTargetUser)}
        title={
          statusTargetUser?.is_active === false
            ? 'Activate User Account'
            : 'Deactivate User Account'
        }
        message={
          statusTargetUser?.is_active === false
            ? `Re-activate ${statusTargetUser.full_name} (${statusTargetUser.email}) so they can access the portal?`
            : `Deactivate ${statusTargetUser?.full_name} (${statusTargetUser?.email})? They will be blocked from signing in and accessing departmental resources.`
        }
        confirmLabel={statusTargetUser?.is_active === false ? 'Activate Account' : 'Deactivate Account'}
        tone={statusTargetUser?.is_active === false ? 'primary' : 'danger'}
        isProcessing={isTogglingStatus}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setStatusTargetUser(null)}
      />
    </div>
  );
};
