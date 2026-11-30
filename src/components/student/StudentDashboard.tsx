import React, { useState } from 'react';
import {
  BookOpen,
  FileText,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Check,
  Plus,
  Info,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CourseSlipView } from './CourseSlipView';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CourseRegistration } from '../../types';

interface Props {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const StudentDashboard: React.FC<Props> = ({ currentTab, onSelectTab }) => {
  const {
    currentUser,
    courses,
    registrations,
    activeTerm,
    currentSession,
    isDataLoading,
    dataErrors,
    refreshPortalData,
    registerCoursesForCurrentStudent,
    dropCourseRegistration,
  } = useApp();

  const studentLevel = currentUser?.level || '100';

  const myCurrentTermRegistrations = registrations.filter((r) => {
    if (r.student_id !== currentUser?.id) return false;
    return activeTerm ? r.term_id === activeTerm.id : true;
  });

  const activeNonRejectedRegistrations = myCurrentTermRegistrations.filter(
    (r) => r.status !== 'Rejected'
  );
  const registeredCourseIds = new Set(activeNonRejectedRegistrations.map((r) => r.course_id));
  const currentUnitsTotal = activeNonRejectedRegistrations.reduce(
    (acc, curr) => acc + curr.credit_unit,
    0
  );

  const availableCourses = courses.filter(
    (c) =>
      c.is_active !== false &&
      c.level === studentLevel &&
      (activeTerm ? c.semester === activeTerm.semester_name : true)
  );

  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [registrationToDrop, setRegistrationToDrop] = useState<CourseRegistration | null>(null);
  const [isDropping, setIsDropping] = useState(false);

  const isDeadlinePassed = Boolean(
    activeTerm?.registration_deadline &&
      new Date().toISOString().slice(0, 10) > activeTerm.registration_deadline
  );

  const toggleCourseSelect = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const newlySelectedCourses = availableCourses.filter((c) =>
    selectedCourseIds.includes(c.id)
  );
  const newUnits = newlySelectedCourses.reduce((sum, c) => sum + c.credit_unit, 0);
  const projectedTotalUnits = currentUnitsTotal + newUnits;

  const handleRegisterSubmit = async () => {
    if (isSubmitting) return;
    if (!activeTerm) {
      setSubmissionFeedback({
        type: 'error',
        text: 'Registration is currently unavailable because no academic term is active.',
      });
      return;
    }

    if (selectedCourseIds.length === 0) {
      setSubmissionFeedback({
        type: 'error',
        text: 'Please select at least one course to register.',
      });
      return;
    }

    if (projectedTotalUnits > 24) {
      setSubmissionFeedback({
        type: 'error',
        text: `Cannot register: Total load of ${projectedTotalUnits} units exceeds the maximum limit of 24 units.`,
      });
      return;
    }

    if (projectedTotalUnits < 15) {
      setSubmissionFeedback({
        type: 'error',
        text: `Cannot register: A minimum of 15 credit units is required (currently ${projectedTotalUnits} units).`,
      });
      return;
    }

    setIsSubmitting(true);
    setSubmissionFeedback(null);
    try {
      const result = await registerCoursesForCurrentStudent(selectedCourseIds);
      if (result.success) {
        setSelectedCourseIds([]);
        setSubmissionFeedback({ type: 'success', text: result.message });
      } else {
        setSubmissionFeedback({ type: 'error', text: result.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDrop = async () => {
    if (!registrationToDrop || isDropping) return;
    setIsDropping(true);
    try {
      const result = await dropCourseRegistration(registrationToDrop.id);
      setSubmissionFeedback({
        type: result.success ? 'success' : 'error',
        text: result.message,
      });
      setRegistrationToDrop(null);
    } finally {
      setIsDropping(false);
    }
  };

  if (currentTab === 'slip') {
    return <CourseSlipView onBack={() => onSelectTab('overview')} />;
  }

  return (
    <div className="space-y-6">
      {/* Student Banner */}
      <div className="bg-white p-6 rounded-xl border border-[#22C55E]/40 border-l-4 border-l-[#22C55E] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
            Student Academic Portal
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Welcome, {currentUser?.full_name}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Matric No:{' '}
            <span className="font-mono font-bold text-[#14532D]">
              {currentUser?.matric_no || 'Pending Assignment'}
            </span>{' '}
            • Level: <span className="font-semibold text-slate-700">{studentLevel}L</span> •{' '}
            {currentUser?.department || 'Dept. of Computer Science'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refreshPortalData()}
            disabled={isDataLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#22C55E]/40 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#14532D] text-xs font-semibold disabled:opacity-60 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isDataLoading ? 'animate-spin' : ''}`} />
            {isDataLoading ? 'Syncing...' : 'Refresh'}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('slip')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] hover:text-white text-sm font-bold shadow-xs transition"
          >
            <FileText className="w-4 h-4" />
            Generate Course Slip
          </button>
        </div>
      </div>

      {dataErrors.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            Some portal records could not be retrieved:
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {dataErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {submissionFeedback && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-sm ${
            submissionFeedback.type === 'success'
              ? 'bg-[#F0FDF4] border-[#22C55E] text-[#14532D]'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {submissionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{submissionFeedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setSubmissionFeedback(null)}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#22C55E]/30 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
              Registered Units
            </span>
            <div className="p-2 rounded-lg bg-[#F0FDF4] text-[#22C55E] border border-[#22C55E]/30">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{currentUnitsTotal}</span>
            <span className="text-xs text-slate-500">/ 24 Max Allowed Units</span>
          </div>
          <div className="w-full bg-[#F0FDF4] rounded-full h-2 mt-3 overflow-hidden border border-[#DCFCE7]">
            <div
              className={`h-full transition-all ${
                currentUnitsTotal >= 15 && currentUnitsTotal <= 24 ? 'bg-[#22C55E]' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min((currentUnitsTotal / 24) * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#22C55E]/30 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
              Registered Courses
            </span>
            <div className="p-2 rounded-lg bg-[#F0FDF4] text-[#22C55E] border border-[#22C55E]/30">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {activeNonRejectedRegistrations.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {currentSession?.id
              ? `Submitted for ${currentSession.current_semester}`
              : 'No active semester'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#22C55E]/30 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
              Session & Term
            </span>
            <div className="p-2 rounded-lg bg-[#F0FDF4] text-[#22C55E] border border-[#22C55E]/30">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-lg font-bold text-slate-900">
            {currentSession?.session_name || 'No Active Session'}
          </div>
          <p
            className={`text-xs font-semibold mt-1 ${
              !activeTerm || isDeadlinePassed ? 'text-amber-700' : 'text-[#16A34A]'
            }`}
          >
            {!activeTerm
              ? 'Status: Registration Closed (No Active Term)'
              : isDeadlinePassed
                ? `Status: Closed (${activeTerm.registration_deadline})`
                : activeTerm.registration_deadline
                  ? `Open until ${activeTerm.registration_deadline}`
                  : 'Status: Registration Open'}
          </p>
        </div>
      </div>

      {/* Overview Tab */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#22C55E]/30 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-green-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Current Semester Registered Courses
                </h2>
                <p className="text-xs text-slate-500">
                  {currentSession?.id
                    ? `${currentSession.session_name} • ${currentSession.current_semester}`
                    : 'No active academic term configured'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('register')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] hover:text-white text-xs font-bold transition"
              >
                <Plus className="w-4 h-4" />
                Register More Courses
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F0FDF4] text-[#166534] text-xs uppercase tracking-wider border-b border-[#BBF7D0]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Course Code</th>
                    <th className="py-3 px-4 font-semibold">Course Title</th>
                    <th className="py-3 px-4 font-semibold text-center">Units</th>
                    <th className="py-3 px-4 font-semibold">Date Registered</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-green-100">
                  {activeNonRejectedRegistrations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500 text-xs">
                        {isDataLoading
                          ? 'Loading your registered courses...'
                          : 'You have not registered any courses for this semester yet.'}
                      </td>
                    </tr>
                  ) : (
                    activeNonRejectedRegistrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-[#F0FDF4]/80 transition">
                        <td className="py-3 px-4 font-mono font-bold text-[#16A34A]">
                          {reg.course_code}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{reg.course_title}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700 text-center">
                          {reg.credit_unit}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                          {reg.registered_at}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase border ${
                              reg.status === 'Approved'
                                ? 'bg-[#F0FDF4] text-[#166534] border-[#22C55E]/40'
                                : reg.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Register Courses Tab */}
      {currentTab === 'register' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-white border border-[#22C55E]/40 flex items-start gap-3 text-xs text-slate-700">
            <Info className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-bold text-[#14532D]">Academic Regulations:</span> Department of
              Computer Science students must register a minimum of <strong>15 credit units</strong>{' '}
              and a maximum of <strong>24 credit units</strong> per semester. Core courses are mandatory
              for graduation.
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#22C55E]/30 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-green-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Available Courses for {studentLevel}L (
                  {activeTerm?.semester_name || 'No Active Semester'})
                </h2>
                <p className="text-xs text-slate-500">
                  Select the courses you wish to register for departmental approval
                </p>
              </div>

              <div className="bg-[#F0FDF4] px-4 py-2 rounded-lg border border-[#22C55E]/40 text-xs flex items-center gap-3">
                <div>
                  <span className="text-[#166534] block">Projected Total:</span>
                  <span
                    className={`font-mono text-sm font-bold ${
                      projectedTotalUnits > 24 || projectedTotalUnits < 15
                        ? 'text-rose-600'
                        : 'text-[#14532D]'
                    }`}
                  >
                    {projectedTotalUnits} / 24 Units
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRegisterSubmit()}
                  disabled={
                    isSubmitting ||
                    !activeTerm ||
                    isDeadlinePassed ||
                    selectedCourseIds.length === 0 ||
                    projectedTotalUnits > 24 ||
                    projectedTotalUnits < 15
                  }
                  className="px-4 py-2 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] disabled:opacity-50 text-[#052E16] hover:text-white font-bold inline-flex items-center gap-1.5 transition"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isSubmitting ? 'Submitting...' : 'Submit Registration'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F0FDF4] text-[#166534] text-xs uppercase tracking-wider border-b border-[#BBF7D0]">
                  <tr>
                    <th className="py-3 px-4 font-semibold w-12 text-center">Select</th>
                    <th className="py-3 px-4 font-semibold">Course Code</th>
                    <th className="py-3 px-4 font-semibold">Course Title</th>
                    <th className="py-3 px-4 font-semibold text-center">Units</th>
                    <th className="py-3 px-4 font-semibold">Classification</th>
                    <th className="py-3 px-4 font-semibold">Registration Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-green-100">
                  {availableCourses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                        {isDataLoading
                          ? 'Loading available courses...'
                          : `No active ${studentLevel}L courses are listed for ${activeTerm?.semester_name || 'the current term'}.`}
                      </td>
                    </tr>
                  ) : (
                    availableCourses.map((course) => {
                      const existingRegistration = activeNonRejectedRegistrations.find(
                        (r) => r.course_id === course.id
                      );
                      const isAlreadyRegistered = registeredCourseIds.has(course.id);
                      const isSelected = selectedCourseIds.includes(course.id);

                      return (
                        <tr
                          key={course.id}
                          className={`transition ${
                            isAlreadyRegistered
                              ? 'bg-slate-50/70 text-slate-500'
                              : isSelected
                                ? 'bg-[#F0FDF4]'
                                : 'hover:bg-[#F0FDF4]/60'
                          }`}
                        >
                          <td className="py-3 px-4 text-center">
                            {isAlreadyRegistered ? (
                              <Check className="w-4 h-4 text-[#22C55E] mx-auto" />
                            ) : (
                              <input
                                type="checkbox"
                                disabled={!activeTerm || isDeadlinePassed || isSubmitting}
                                checked={isSelected}
                                onChange={() => toggleCourseSelect(course.id)}
                                className="w-4 h-4 accent-[#22C55E] rounded border-slate-300 focus:ring-[#22C55E]"
                              />
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-[#14532D]">
                            {course.code}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {course.title}
                            {course.description && (
                              <div className="text-[11px] text-slate-500 font-normal truncate max-w-sm">
                                {course.description}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-700 text-center">
                            {course.credit_unit}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                                course.status === 'core'
                                  ? 'bg-[#DCFCE7] text-[#14532D]'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {course.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs font-medium">
                            {isAlreadyRegistered ? (
                              <span className="text-[#166534] font-semibold">
                                {existingRegistration?.status === 'Pending'
                                  ? 'Awaiting Approval'
                                  : 'Registered'}
                              </span>
                            ) : isSelected ? (
                              <span className="text-[#16A34A] font-semibold">Selected to Add</span>
                            ) : (
                              <span className="text-slate-400">Available</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Registration History Tab */}
      {currentTab === 'history' && (
        <div className="bg-white rounded-xl border border-[#22C55E]/30 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-green-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Registration History & Course Management
              </h2>
              <p className="text-xs text-slate-500">
                View all course registrations across semesters and drop pending courses before deadline
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('slip')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-xs font-bold text-[#14532D] transition"
            >
              <FileText className="w-4 h-4 text-[#16A34A]" />
              View Official Slip
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F0FDF4] text-[#166534] text-xs uppercase tracking-wider border-b border-[#BBF7D0]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold text-center">Units</th>
                  <th className="py-3 px-4 font-semibold">Session</th>
                  <th className="py-3 px-4 font-semibold">Semester</th>
                  <th className="py-3 px-4 font-semibold">Date Registered</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-100">
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                      No course registrations on record.
                    </td>
                  </tr>
                ) : (
                  registrations.map((reg) => {
                    const canDrop =
                      reg.status === 'Pending' &&
                      Boolean(activeTerm && reg.term_id === activeTerm.id) &&
                      !isDeadlinePassed;

                    return (
                      <tr key={reg.id} className="hover:bg-[#F0FDF4]/80 transition">
                        <td className="py-3 px-4 font-medium text-slate-900">
                          <span className="font-mono font-bold text-[#16A34A] mr-2">
                            {reg.course_code}
                          </span>
                          {reg.course_title}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700 text-center">
                          {reg.credit_unit}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{reg.session}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{reg.semester}</td>
                        <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                          {reg.registered_at}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase border ${
                              reg.status === 'Approved'
                                ? 'bg-[#F0FDF4] text-[#166534] border-[#22C55E]/40'
                                : reg.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {reg.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {canDrop ? (
                            <button
                              type="button"
                              onClick={() => setRegistrationToDrop(reg)}
                              className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-1 rounded transition"
                              title="Drop pending course"
                            >
                              Drop Course
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              {reg.status === 'Approved' ? 'Locked (Approved)' : 'Closed'}
                            </span>
                          )}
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

      <ConfirmDialog
        isOpen={Boolean(registrationToDrop)}
        title="Drop Pending Course"
        message={`Drop ${registrationToDrop?.course_code} (${registrationToDrop?.course_title}) from your active semester registration?`}
        confirmLabel="Drop Course"
        isProcessing={isDropping}
        onConfirm={handleConfirmDrop}
        onCancel={() => setRegistrationToDrop(null)}
      />
    </div>
  );
};
