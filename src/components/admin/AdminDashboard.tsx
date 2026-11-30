import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Users,
  UserCheck,
  Calendar,
  Plus,
  Search,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Wifi,
  WifiOff,
  Pencil,
  Trash2,
  Check,
  X,
  Loader2,
  Activity,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAdminDashboardStats } from '../../hooks/useAdminDashboardStats';
import { AcademicLevel, Course, CourseStatus, RegistrationStatus, Semester } from '../../types';
import { UserManagementSection } from './UserManagementSection';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface Props {
  currentTab: string;
}

export const AdminDashboard: React.FC<Props> = ({ currentTab }) => {
  const {
    currentUser,
    courses,
    users,
    assignments,
    registrations,
    sessions,
    terms,
    activeTerm,
    currentSession,
    isDataLoading,
    dataErrors,
    refreshPortalData,
    addNewCourse,
    updateCourse,
    deleteCourse,
    assignCourseToLecturer,
    removeCourseAssignment,
    reviewCourseRegistration,
    createAcademicSession,
    createAcademicTerm,
    updateAcademicTermDeadline,
    activateAcademicTerm,
  } = useApp();

  const {
    stats,
    isConfigured,
    hasAuthSession,
    isLoading: isStatsLoading,
    isRefreshing: isStatsRefreshing,
    error: statsError,
    realtimeStatus,
    lastUpdated,
    refresh: refreshStats,
  } = useAdminDashboardStats();

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Courses filters & modals
  const [courseSearch, setCourseSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [isCourseSubmitting, setIsCourseSubmitting] = useState(false);
  const [isDeletingCourse, setIsDeletingCourse] = useState(false);

  // Course form state
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newUnits, setNewUnits] = useState(3);
  const [newLevel, setNewLevel] = useState<AcademicLevel>('400');
  const [newSemester, setNewSemester] = useState<Semester>('First Semester');
  const [newStatus, setNewStatus] = useState<CourseStatus>('core');
  const [newDepartment, setNewDepartment] = useState('Computer Science');
  const [newIsActive, setNewIsActive] = useState(true);
  const [courseModalError, setCourseModalError] = useState<string | null>(null);

  // Lecturer assignment modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedLecturerId, setSelectedLecturerId] = useState('');
  const [isAssignSubmitting, setIsAssignSubmitting] = useState(false);
  const [assignModalError, setAssignModalError] = useState<string | null>(null);
  const [assignmentToRemove, setAssignmentToRemove] = useState<string | null>(null);
  const [isRemovingAssignment, setIsRemovingAssignment] = useState(false);

  // Registrations tab filters & action tracking
  const [regSearch, setRegSearch] = useState('');
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | RegistrationStatus>('all');
  const [reviewingRegId, setReviewingRegId] = useState<string | null>(null);

  // Sessions & Terms state
  const [newSessionName, setNewSessionName] = useState('');
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [termSessionId, setTermSessionId] = useState('');
  const [termSemester, setTermSemester] = useState<Semester>('First Semester');
  const [termDeadline, setTermDeadline] = useState('');
  const [isCreatingTerm, setIsCreatingTerm] = useState(false);
  const [activatingTermId, setActivatingTermId] = useState<string | null>(null);
  const [editingDeadlineTermId, setEditingDeadlineTermId] = useState<string | null>(null);
  const [editingDeadlineValue, setEditingDeadlineValue] = useState('');
  const [savingDeadlineTermId, setSavingDeadlineTermId] = useState<string | null>(null);

  const activeLecturers = users.filter((u) => u.role === 'lecturer' && u.is_active !== false);
  const activeCourses = courses.filter((c) => c.is_active !== false);

  useEffect(() => {
    if (activeCourses.length === 0) {
      if (selectedCourseId) setSelectedCourseId('');
    } else if (!selectedCourseId || !activeCourses.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(activeCourses[0].id);
    }
  }, [activeCourses, selectedCourseId]);

  useEffect(() => {
    if (activeLecturers.length === 0) {
      if (selectedLecturerId) setSelectedLecturerId('');
    } else if (!selectedLecturerId || !activeLecturers.some((l) => l.id === selectedLecturerId)) {
      setSelectedLecturerId(activeLecturers[0].id);
    }
  }, [activeLecturers, selectedLecturerId]);

  useEffect(() => {
    if (sessions.length === 0) {
      if (termSessionId) setTermSessionId('');
    } else if (!termSessionId || !sessions.some((s) => s.id === termSessionId)) {
      setTermSessionId(sessions[0].id);
    }
  }, [sessions, termSessionId]);

  if (!currentUser || currentUser.role !== 'admin' || currentUser.is_active === false) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-900">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-base">Access Denied</h2>
            <p className="text-sm mt-1">
              Only active users with the Admin role are authorized to access the Departmental Management Dashboard.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const metricErrorMap = new Map(
    (stats?.metricErrors ?? []).map((item) => [item.key, item.message])
  );

  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.code.toLowerCase().includes(courseSearch.toLowerCase()) ||
      course.title.toLowerCase().includes(courseSearch.toLowerCase());
    const matchesLevel = levelFilter === 'all' || course.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const filteredRegistrations = registrations.filter((reg) => {
    const q = regSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      reg.student_name.toLowerCase().includes(q) ||
      reg.matric_no.toLowerCase().includes(q) ||
      reg.course_code.toLowerCase().includes(q) ||
      reg.course_title.toLowerCase().includes(q);
    const matchesStatus = regStatusFilter === 'all' || reg.status === regStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const openAddCourseModal = () => {
    setEditingCourse(null);
    setNewCode('');
    setNewTitle('');
    setNewUnits(3);
    setNewLevel('400');
    setNewSemester('First Semester');
    setNewStatus('core');
    setNewDepartment('Computer Science');
    setNewIsActive(true);
    setCourseModalError(null);
    setShowCourseModal(true);
  };

  const openEditCourseModal = (course: Course) => {
    setEditingCourse(course);
    setNewCode(course.code);
    setNewTitle(course.title);
    setNewUnits(course.credit_unit);
    setNewLevel(course.level);
    setNewSemester(course.semester);
    setNewStatus(course.status);
    setNewDepartment(course.department || 'Computer Science');
    setNewIsActive(course.is_active !== false);
    setCourseModalError(null);
    setShowCourseModal(true);
  };

  const handleCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCourseSubmitting) return;

    const cleanCode = newCode.toUpperCase().trim().replace(/\s+/g, ' ');
    const cleanTitle = newTitle.trim();
    const cleanDepartment = newDepartment.trim();
    const creditUnit = Number(newUnits);

    if (cleanCode.length < 3 || cleanTitle.length < 3) {
      setCourseModalError('Course code and course title must each be at least 3 characters long.');
      return;
    }

    if (!cleanDepartment) {
      setCourseModalError('Please enter the department name.');
      return;
    }

    if (!Number.isInteger(creditUnit) || creditUnit < 1 || creditUnit > 6) {
      setCourseModalError('Credit units must be a whole number between 1 and 6.');
      return;
    }

    setCourseModalError(null);
    setIsCourseSubmitting(true);
    try {
      const payload = {
        code: cleanCode,
        title: cleanTitle,
        credit_unit: creditUnit,
        level: newLevel,
        semester: newSemester,
        status: newStatus,
        department: cleanDepartment,
        is_active: newIsActive,
      };

      const result = editingCourse
        ? await updateCourse(editingCourse.id, payload)
        : await addNewCourse(payload);

      if (!result.success) {
        setCourseModalError(result.message);
        return;
      }

      setFeedback({ type: 'success', text: result.message });
      setShowCourseModal(false);
      await refreshStats();
    } finally {
      setIsCourseSubmitting(false);
    }
  };

  const handleConfirmDeleteCourse = async () => {
    if (!courseToDelete || isDeletingCourse) return;
    setIsDeletingCourse(true);
    try {
      const result = await deleteCourse(courseToDelete.id);
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      setCourseToDelete(null);
      if (result.success) {
        await refreshStats();
      }
    } finally {
      setIsDeletingCourse(false);
    }
  };

  const openAssignModal = () => {
    setAssignModalError(null);
    setShowAssignModal(true);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAssignSubmitting) return;

    if (!activeTerm) {
      setAssignModalError('No active academic term found. Activate a semester term first.');
      return;
    }

    if (!selectedCourseId || !selectedLecturerId) {
      setAssignModalError('Please select both an active course and an active lecturer.');
      return;
    }

    setAssignModalError(null);
    setIsAssignSubmitting(true);
    try {
      const result = await assignCourseToLecturer(selectedCourseId, selectedLecturerId);
      if (!result.success) {
        setAssignModalError(result.message);
        return;
      }
      setFeedback({ type: 'success', text: result.message });
      setShowAssignModal(false);
      await refreshStats();
    } finally {
      setIsAssignSubmitting(false);
    }
  };

  const handleConfirmRemoveAssignment = async () => {
    if (!assignmentToRemove || isRemovingAssignment) return;
    setIsRemovingAssignment(true);
    try {
      const result = await removeCourseAssignment(assignmentToRemove);
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      setAssignmentToRemove(null);
      if (result.success) {
        void refreshStats();
      }
    } finally {
      setIsRemovingAssignment(false);
    }
  };

  const handleReviewRegistration = async (
    registrationId: string,
    status: 'Approved' | 'Rejected'
  ) => {
    if (reviewingRegId) return;
    setReviewingRegId(registrationId);
    try {
      const result = await reviewCourseRegistration(registrationId, status);
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) {
        void refreshStats();
      }
    } finally {
      setReviewingRegId(null);
    }
  };

  const handleCreateSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingSession) return;
    if (!newSessionName.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please enter an academic session in YYYY/YYYY format (e.g. 2025/2026).',
      });
      return;
    }
    setIsCreatingSession(true);
    try {
      const result = await createAcademicSession(newSessionName);
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) {
        setNewSessionName('');
      }
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleCreateTermSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingTerm) return;
    if (!termSessionId) {
      setFeedback({
        type: 'error',
        text: 'Please create or select an academic session before adding a semester term.',
      });
      return;
    }
    setIsCreatingTerm(true);
    try {
      const result = await createAcademicTerm(
        termSessionId,
        termSemester,
        termDeadline || null
      );
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) {
        setTermDeadline('');
      }
    } finally {
      setIsCreatingTerm(false);
    }
  };

  const handleActivateTerm = async (termId: string) => {
    if (activatingTermId) return;
    setActivatingTermId(termId);
    try {
      const result = await activateAcademicTerm(termId);
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) {
        await refreshStats();
      }
    } finally {
      setActivatingTermId(null);
    }
  };

  const handleSaveDeadline = async (termId: string) => {
    if (savingDeadlineTermId) return;
    setSavingDeadlineTermId(termId);
    try {
      const result = await updateAcademicTermDeadline(termId, editingDeadlineValue || null);
      setFeedback({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) {
        setEditingDeadlineTermId(null);
      }
    } finally {
      setSavingDeadlineTermId(null);
    }
  };

  const handleRefreshAll = async () => {
    await Promise.all([refreshStats(), refreshPortalData()]);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#14532D] text-white p-6 rounded-xl border border-[#166534] shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-green-200">
            Administrative Control Panel
          </span>
          <h1 className="text-2xl font-bold text-white mt-1">
            Departmental Management Dashboard
          </h1>
          <p className="text-sm text-green-100 mt-1">
            Department of Computer Science •{' '}
            {currentSession?.id
              ? `Active Term: ${currentSession.session_name} (${currentSession.current_semester})`
              : 'No active semester term configured'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openAddCourseModal}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#F0FDF4] text-[#14532D] text-sm font-bold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            Add New Course
          </button>
          <button
            type="button"
            onClick={openAssignModal}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-green-300/40 bg-[#166534] hover:bg-[#15803D] text-white text-sm font-semibold transition"
          >
            <UserCheck className="w-4 h-4" />
            Assign Lecturer
          </button>
        </div>
      </div>

      {/* Feedback & Data Error Alerts */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-[#F0FDF4] border-[#22C55E] text-[#14532D]'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="underline font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {dataErrors.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            Some departmental tables reported permission or query issues:
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {dataErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Live Departmental Statistics Status Bar */}
      <div className="space-y-2">
        <div className="bg-white border border-[#14532D]/20 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#14532D]">
              <Activity className="w-3.5 h-3.5 text-[#166534]" />
              Departmental Live Statistics
            </span>

            {realtimeStatus === 'connected' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#14532D] font-semibold">
                <Wifi className="w-3 h-3" />
                Live Sync Active
              </span>
            ) : realtimeStatus === 'fallback' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                <WifiOff className="w-3 h-3" />
                Auto-Refresh (15s)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDF4] text-[#166534] font-semibold">
                Connecting...
              </span>
            )}

            {lastUpdated && (
              <span className="text-slate-500">
                Last synced: {lastUpdated.toLocaleTimeString()}
              </span>
            )}

            {!isStatsLoading && isConfigured && !hasAuthSession && (
              <span className="text-amber-700 font-medium">
                • Session verification pending
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleRefreshAll()}
            disabled={isStatsLoading || isStatsRefreshing || isDataLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#14532D]/30 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#14532D] text-xs font-semibold disabled:opacity-60 transition"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isStatsLoading || isStatsRefreshing || isDataLoading ? 'animate-spin' : ''
              }`}
            />
            {isStatsLoading || isStatsRefreshing || isDataLoading ? 'Syncing...' : 'Refresh All'}
          </button>
        </div>

        {statsError && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2.5 text-rose-900 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Statistics sync warning: </span>
                <span>{statsError}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refreshStats()}
              className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold shrink-0 transition"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Summary Stat Cards (Isolated per metric) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Courses */}
        <div className="bg-white p-5 rounded-xl border border-[#14532D]/20 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">Total Courses</span>
            <div className="p-2 rounded-lg bg-[#14532D] text-white">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          {isStatsLoading && !stats ? (
            <div className="mt-3 h-8 w-20 rounded bg-[#DCFCE7] animate-pulse" />
          ) : (
            <div className="mt-3 text-2xl font-bold text-[#14532D]">
              {stats?.totalCourses !== null && stats?.totalCourses !== undefined
                ? stats.totalCourses
                : '—'}
            </div>
          )}
          <p className={`text-xs mt-1 ${metricErrorMap.has('courses') ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>
            {metricErrorMap.get('courses')
              ? 'Permission or query error'
              : 'Active departmental courses'}
          </p>
        </div>

        {/* 2. Active Lecturers */}
        <div className="bg-white p-5 rounded-xl border border-[#14532D]/20 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">Active Lecturers</span>
            <div className="p-2 rounded-lg bg-[#166534] text-white">
              <Users className="w-5 h-5" />
            </div>
          </div>
          {isStatsLoading && !stats ? (
            <div className="mt-3 h-8 w-20 rounded bg-[#DCFCE7] animate-pulse" />
          ) : (
            <div className="mt-3 text-2xl font-bold text-[#14532D]">
              {stats?.activeLecturers !== null && stats?.activeLecturers !== undefined
                ? stats.activeLecturers
                : '—'}
            </div>
          )}
          <p className={`text-xs mt-1 ${metricErrorMap.has('lecturers') ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>
            {metricErrorMap.get('lecturers')
              ? 'Permission or query error'
              : 'Active lecturer accounts'}
          </p>
        </div>

        {/* 3. Allocated Courses */}
        <div className="bg-white p-5 rounded-xl border border-[#14532D]/20 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">Allocated Courses</span>
            <div className="p-2 rounded-lg bg-[#14532D] text-white">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          {isStatsLoading && !stats ? (
            <div className="mt-3 h-8 w-20 rounded bg-[#DCFCE7] animate-pulse" />
          ) : (
            <div className="mt-3 text-2xl font-bold text-[#14532D]">
              {stats?.allocatedCourses !== null && stats?.allocatedCourses !== undefined
                ? stats.allocatedCourses
                : '—'}
            </div>
          )}
          <p className={`text-xs mt-1 ${metricErrorMap.has('allocations') ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>
            {metricErrorMap.get('allocations')
              ? 'Unable to query active term'
              : stats?.activeTermStatus === 'found' && stats.activeTermLabel
                ? `Distinct courses • ${stats.activeTermLabel}`
                : stats?.activeTermStatus === 'none'
                  ? 'No active academic term configured'
                  : 'Checking active term...'}
          </p>
        </div>

        {/* 4. Total Registrations */}
        <div className="bg-white p-5 rounded-xl border border-[#14532D]/20 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">Total Registrations</span>
            <div className="p-2 rounded-lg bg-[#166534] text-white">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          {isStatsLoading && !stats ? (
            <div className="mt-3 h-8 w-20 rounded bg-[#DCFCE7] animate-pulse" />
          ) : (
            <div className="mt-3 text-2xl font-bold text-[#14532D]">
              {stats?.totalRegistrations !== null && stats?.totalRegistrations !== undefined
                ? stats.totalRegistrations
                : '—'}
            </div>
          )}
          <p className={`text-xs mt-1 ${metricErrorMap.has('registrations') ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>
            {metricErrorMap.get('registrations')
              ? 'Permission denied or query error'
              : 'Submitted course registrations'}
          </p>
        </div>
      </div>

      {/* Tab 1 & 2: Overview / Course Management */}
      {(currentTab === 'overview' || currentTab === 'courses') && (
        <div className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#14532D]">Departmental Course Directory</h2>
              <p className="text-xs text-slate-500">Official Computer Science syllabus modules, credit units, and lecturer allocations</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#166534] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search code or title..."
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white"
                />
              </div>

              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white"
              >
                <option value="all">All Academic Levels</option>
                <option value="100">100 Level</option>
                <option value="200">200 Level</option>
                <option value="300">300 Level</option>
                <option value="400">400 Level</option>
                <option value="500">500 Level</option>
              </select>

              <button
                type="button"
                onClick={openAddCourseModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Course
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#14532D] text-white text-xs uppercase tracking-wider border-b border-[#166534]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Course Code</th>
                  <th className="py-3 px-4 font-semibold">Course Title</th>
                  <th className="py-3 px-4 font-semibold">Units</th>
                  <th className="py-3 px-4 font-semibold">Level / Semester</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Assigned Lecturer</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                      {isDataLoading
                        ? 'Loading courses from database...'
                        : 'No courses found matching your search or filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((course) => {
                    const assignment = activeTerm
                      ? assignments.find(
                          (a) => a.course_id === course.id && a.term_id === activeTerm.id
                        )
                      : assignments.find((a) => a.course_id === course.id);

                    return (
                      <tr key={course.id} className="hover:bg-[#F0FDF4]/60 transition">
                        <td className="py-3 px-4 font-mono font-bold text-[#14532D]">
                          {course.code}
                          {course.is_active === false && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-sans">
                              Archived
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {course.title}
                          {course.department && (
                            <div className="text-[11px] text-slate-500 font-normal">
                              {course.department}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {course.credit_unit} Units
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {course.level}L • {course.semester}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                              course.status === 'core'
                                ? 'bg-[#14532D] text-white'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {course.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {assignment ? (
                            <div className="font-medium text-slate-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#166534] inline-block" />
                              {assignment.lecturer_name}
                            </div>
                          ) : (
                            <span className="text-amber-700 font-medium italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditCourseModal(course)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-[#14532D] hover:bg-[#F0FDF4] transition"
                              title="Edit course"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCourseToDelete(course)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition"
                              title="Delete or archive course"
                            >
                              <Trash2 className="w-4 h-4" />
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
      )}

      {/* Tab: User Accounts */}
      {currentTab === 'users' && <UserManagementSection />}

      {/* Tab: Lecturer Allocations */}
      {currentTab === 'assignments' && (
        <div className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#14532D]">Lecturer Course Allocations</h2>
              <p className="text-xs text-slate-500">
                {activeTerm
                  ? `Active Term: ${activeTerm.session_name} • ${activeTerm.semester_name}`
                  : 'Activate a semester term in Sessions & Semesters to manage term allocations'}
              </p>
            </div>
            <button
              type="button"
              onClick={openAssignModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              New Allocation
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#14532D] text-white text-xs uppercase tracking-wider border-b border-[#166534]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Units</th>
                  <th className="py-3 px-4 font-semibold">Allocated Lecturer</th>
                  <th className="py-3 px-4 font-semibold">Lecturer Email</th>
                  <th className="py-3 px-4 font-semibold">Academic Term</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                      {isDataLoading
                        ? 'Loading lecturer allocations...'
                        : 'No course allocations recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  assignments.map((asg) => (
                    <tr key={asg.id} className="hover:bg-[#F0FDF4]/60 transition">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        <span className="font-mono font-bold text-[#14532D] mr-2">
                          {asg.course_code}
                        </span>
                        {asg.course_title}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {asg.credit_unit} Units
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{asg.lecturer_name}</td>
                      <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                        {asg.lecturer_email || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {asg.session} • {asg.semester}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setAssignmentToRemove(asg.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition"
                          title="Remove allocation"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Student Registrations */}
      {currentTab === 'registrations' && (
        <div className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#14532D]">Departmental Student Registrations</h2>
              <p className="text-xs text-slate-500">
                Review, approve, or reject course registrations submitted by Computer Science students
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#166534] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student, matric or course..."
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white"
                />
              </div>

              <select
                value={regStatusFilter}
                onChange={(e) =>
                  setRegStatusFilter(e.target.value as 'all' | RegistrationStatus)
                }
                className="text-xs py-1.5 px-3 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#14532D] text-white text-xs uppercase tracking-wider border-b border-[#166534]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Matric No.</th>
                  <th className="py-3 px-4 font-semibold">Level</th>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Units</th>
                  <th className="py-3 px-4 font-semibold">Term</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-xs text-slate-500">
                      {isDataLoading
                        ? 'Loading student registrations...'
                        : 'No registrations match the current filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredRegistrations.map((reg) => {
                    const isReviewing = reviewingRegId === reg.id;
                    return (
                      <tr key={reg.id} className="hover:bg-[#F0FDF4]/60 transition">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {reg.student_name}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {reg.matric_no}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{reg.level}L</td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          <span className="font-mono font-bold text-[#14532D] mr-2">
                            {reg.course_code}
                          </span>
                          {reg.course_title}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {reg.credit_unit} Units
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {reg.session} • {reg.semester}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                              reg.status === 'Approved'
                                ? 'bg-[#DCFCE7] text-[#14532D]'
                                : reg.status === 'Rejected'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {reg.status !== 'Approved' && (
                              <button
                                type="button"
                                disabled={Boolean(reviewingRegId)}
                                onClick={() => void handleReviewRegistration(reg.id, 'Approved')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#14532D] hover:bg-[#166534] text-white text-[11px] font-semibold disabled:opacity-50 transition"
                              >
                                {isReviewing ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Check className="w-3 h-3" />
                                )}
                                Approve
                              </button>
                            )}
                            {reg.status !== 'Rejected' && (
                              <button
                                type="button"
                                disabled={Boolean(reviewingRegId)}
                                onClick={() => void handleReviewRegistration(reg.id, 'Rejected')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-300 text-rose-700 hover:bg-rose-50 text-[11px] font-semibold disabled:opacity-50 transition"
                              >
                                <X className="w-3 h-3" />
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
      )}

      {/* Tab: Sessions & Semesters */}
      {currentTab === 'sessions' && (
        <div className="space-y-6">
          {/* Creation Forms */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleCreateSessionSubmit}
              noValidate
              className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#14532D]">Create Academic Session</h3>
              <p className="text-xs text-slate-500">
                Add a new academic year (e.g. 2025/2026) before configuring semester terms.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  disabled={isCreatingSession}
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  placeholder="2025/2026"
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                />
                <button
                  type="submit"
                  disabled={isCreatingSession}
                  className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isCreatingSession && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Add Session
                </button>
              </div>
            </form>

            <form
              onSubmit={handleCreateTermSubmit}
              noValidate
              className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-[#14532D]">Create Semester Term</h3>
              <p className="text-xs text-slate-500">
                Create First or Second Semester under a session and optionally set a registration deadline.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={termSessionId}
                  required
                  disabled={isCreatingTerm || sessions.length === 0}
                  onChange={(e) => setTermSessionId(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                >
                  {sessions.length === 0 ? (
                    <option value="">No sessions yet</option>
                  ) : (
                    sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.session_name}
                      </option>
                    ))
                  )}
                </select>

                <select
                  value={termSemester}
                  disabled={isCreatingTerm}
                  onChange={(e) => setTermSemester(e.target.value as Semester)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                >
                  <option value="First Semester">First Semester</option>
                  <option value="Second Semester">Second Semester</option>
                </select>

                <input
                  type="date"
                  disabled={isCreatingTerm}
                  value={termDeadline}
                  onChange={(e) => setTermDeadline(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isCreatingTerm || sessions.length === 0}
                  className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isCreatingTerm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Add Semester Term
                </button>
              </div>
            </form>
          </div>

          {/* Existing Academic Terms Grid */}
          <div className="bg-white rounded-xl border border-[#14532D]/20 shadow-xs p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#14532D]">
                Configured Academic Terms & Semesters
              </h2>
              <p className="text-xs text-slate-500">
                Only one academic term may be active at a time for student registration and lecturer allocations
              </p>
            </div>

            {terms.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                No semester terms configured yet. Create an academic session and add a semester term above.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {terms.map((term) => (
                  <div
                    key={term.id}
                    className={`p-5 rounded-xl border transition ${
                      term.is_active
                        ? 'border-[#14532D] bg-[#F0FDF4] ring-1 ring-[#166534]'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-[#14532D]">
                          {term.session_name} • {term.semester_name}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Registration Deadline:{' '}
                          <span className="font-mono font-semibold">
                            {term.registration_deadline || 'Open (No cutoff)'}
                          </span>
                        </div>
                      </div>

                      {term.is_active ? (
                        <span className="text-xs font-bold px-2.5 py-1 rounded bg-[#14532D] text-white shrink-0">
                          Active Term
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(activatingTermId)}
                          onClick={() => void handleActivateTerm(term.id)}
                          className="text-xs font-semibold px-3 py-1.5 rounded border border-[#14532D] bg-white hover:bg-[#14532D] hover:text-white text-[#14532D] disabled:opacity-50 transition shrink-0"
                        >
                          {activatingTermId === term.id ? 'Activating...' : 'Make Active'}
                        </button>
                      )}
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                      {editingDeadlineTermId === term.id ? (
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="date"
                            disabled={savingDeadlineTermId === term.id}
                            value={editingDeadlineValue}
                            onChange={(e) => setEditingDeadlineValue(e.target.value)}
                            className="px-2.5 py-1 border border-slate-300 rounded text-xs bg-white disabled:opacity-60"
                          />
                          <button
                            type="button"
                            disabled={savingDeadlineTermId === term.id}
                            onClick={() => void handleSaveDeadline(term.id)}
                            className="px-2.5 py-1 rounded bg-[#14532D] hover:bg-[#166534] text-white font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                          >
                            {savingDeadlineTermId === term.id && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            {savingDeadlineTermId === term.id ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={savingDeadlineTermId === term.id}
                            onClick={() => setEditingDeadlineTermId(null)}
                            className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDeadlineTermId(term.id);
                            setEditingDeadlineValue(term.registration_deadline || '');
                          }}
                          className="text-[#166534] font-semibold hover:underline"
                        >
                          Update Registration Deadline
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Course */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-[#14532D]/20 w-full max-w-lg overflow-hidden">
            <div className="p-5 border-b border-[#166534] bg-[#14532D] text-white flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingCourse ? `Edit Course: ${editingCourse.code}` : 'Add New Departmental Course'}
              </h3>
              <button
                type="button"
                disabled={isCourseSubmitting}
                onClick={() => setShowCourseModal(false)}
                className="text-green-200 hover:text-white text-sm"
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleCourseSubmit} noValidate className="p-6 space-y-4 text-sm">
              {courseModalError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{courseModalError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">Course Code</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    disabled={isCourseSubmitting}
                    placeholder="e.g. CSC 421"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">Credit Units</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    required
                    disabled={isCourseSubmitting}
                    value={newUnits}
                    onChange={(e) => setNewUnits(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  disabled={isCourseSubmitting}
                  placeholder="e.g. Distributed Computing and Cloud Architectures"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white text-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">Level</label>
                  <select
                    value={newLevel}
                    disabled={isCourseSubmitting}
                    onChange={(e) => setNewLevel(e.target.value as AcademicLevel)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    <option value="100">100 Level</option>
                    <option value="200">200 Level</option>
                    <option value="300">300 Level</option>
                    <option value="400">400 Level</option>
                    <option value="500">500 Level</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">Semester</label>
                  <select
                    value={newSemester}
                    disabled={isCourseSubmitting}
                    onChange={(e) => setNewSemester(e.target.value as Semester)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    <option value="First Semester">First Semester</option>
                    <option value="Second Semester">Second Semester</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#14532D] mb-1">Course Type</label>
                  <select
                    value={newStatus}
                    disabled={isCourseSubmitting}
                    onChange={(e) => setNewStatus(e.target.value as CourseStatus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    <option value="core">Core Course</option>
                    <option value="elective">Elective</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">Department</label>
                <input
                  type="text"
                  required
                  disabled={isCourseSubmitting}
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] bg-white text-slate-900"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  disabled={isCourseSubmitting}
                  checked={newIsActive}
                  onChange={(e) => setNewIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#14532D]"
                />
                Course is active and open for registration
              </label>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isCourseSubmitting}
                  onClick={() => setShowCourseModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCourseSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition"
                >
                  {isCourseSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isCourseSubmitting ? 'Saving...' : editingCourse ? 'Update Course' : 'Save Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Assign Lecturer */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-xl border border-[#14532D]/20 w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-[#166534] bg-[#14532D] text-white flex justify-between items-center">
              <h3 className="font-bold text-base">Assign Course to Lecturer</h3>
              <button
                type="button"
                disabled={isAssignSubmitting}
                onClick={() => setShowAssignModal(false)}
                className="text-green-200 hover:text-white text-sm"
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleAssignSubmit} noValidate className="p-6 space-y-4 text-sm">
              {assignModalError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{assignModalError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">Select Course</label>
                <select
                  value={selectedCourseId}
                  required
                  disabled={isAssignSubmitting || activeCourses.length === 0}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                >
                  {activeCourses.length === 0 ? (
                    <option value="">No active courses available</option>
                  ) : (
                    activeCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.title} ({c.credit_unit} Units)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14532D] mb-1">
                  Select Department Lecturer
                </label>
                <select
                  value={selectedLecturerId}
                  required
                  disabled={isAssignSubmitting || activeLecturers.length === 0}
                  onChange={(e) => setSelectedLecturerId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
                >
                  {activeLecturers.length === 0 ? (
                    <option value="">No active lecturer accounts available</option>
                  ) : (
                    activeLecturers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.full_name} {l.staff_id ? `(${l.staff_id})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] text-xs text-[#14532D]">
                <span className="font-semibold">Target Term:</span>{' '}
                {activeTerm
                  ? `${activeTerm.session_name} (${activeTerm.semester_name})`
                  : 'No active term configured — activate a term first'}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isAssignSubmitting}
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isAssignSubmitting ||
                    !activeTerm ||
                    !selectedCourseId ||
                    !selectedLecturerId
                  }
                  className="px-4 py-2 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition"
                >
                  {isAssignSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmations */}
      <ConfirmDialog
        isOpen={Boolean(courseToDelete)}
        title="Delete / Archive Course"
        message={`Remove ${courseToDelete?.code} (${courseToDelete?.title})? If students or lecturers are already linked to it, the course will be safely archived (deactivated) instead.`}
        confirmLabel="Remove Course"
        isProcessing={isDeletingCourse}
        onConfirm={handleConfirmDeleteCourse}
        onCancel={() => setCourseToDelete(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(assignmentToRemove)}
        title="Remove Lecturer Allocation"
        message="Are you sure you want to remove this lecturer's course allocation for the term?"
        confirmLabel="Remove Allocation"
        isProcessing={isRemovingAssignment}
        onConfirm={handleConfirmRemoveAssignment}
        onCancel={() => setAssignmentToRemove(null)}
      />
    </div>
  );
};
