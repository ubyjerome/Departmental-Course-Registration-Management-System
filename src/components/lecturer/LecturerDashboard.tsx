import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Users,
  Search,
  Calendar,
  Printer,
  ChevronRight,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface Props {
  currentTab: string;
}

export const LecturerDashboard: React.FC<Props> = ({ currentTab }) => {
  const {
    currentUser,
    assignments,
    registrations,
    activeTerm,
    currentSession,
    isDataLoading,
    dataErrors,
    refreshPortalData,
  } = useApp();

  // Filter assignments for the logged-in lecturer (preferring active term if present)
  const myAssignments = assignments.filter((a) => {
    if (a.lecturer_id !== currentUser?.id) return false;
    return activeTerm ? a.term_id === activeTerm.id : true;
  });

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [studentSearch, setStudentSearch] = useState('');

  useEffect(() => {
    if (
      myAssignments.length > 0 &&
      !myAssignments.some((a) => a.course_id === selectedCourseId)
    ) {
      setSelectedCourseId(myAssignments[0].course_id);
    }
  }, [myAssignments, selectedCourseId]);

  const activeCourseId = selectedCourseId || myAssignments[0]?.course_id || '';
  const currentAssignedCourse = myAssignments.find((a) => a.course_id === activeCourseId);

  const enrolledStudents = registrations.filter((r) => {
    if (r.course_id !== activeCourseId) return false;
    if (r.status !== 'Approved') return false;
    return activeTerm ? r.term_id === activeTerm.id : true;
  });

  const allMyCourseIds = new Set(myAssignments.map((a) => a.course_id));
  const totalEnrolledAcrossAll = registrations.filter((r) => {
    if (!allMyCourseIds.has(r.course_id)) return false;
    if (r.status !== 'Approved') return false;
    return activeTerm ? r.term_id === activeTerm.id : true;
  }).length;

  const filteredStudents = enrolledStudents.filter(
    (s) =>
      s.student_name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.matric_no.toLowerCase().includes(studentSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-xl border border-[#16A34A]/30 border-l-4 border-l-[#16A34A] shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
            Faculty Teaching Portal
          </span>
          <h1 className="text-2xl font-bold text-[#14532D] mt-1">
            Lecturer Course Portal
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Welcome, {currentUser?.full_name}
            {currentUser?.staff_id ? ` (${currentUser.staff_id})` : ''} •{' '}
            {currentSession ? `${currentSession.session_name} Session` : 'No Active Session'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshPortalData()}
            disabled={isDataLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#16A34A]/30 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-xs font-semibold text-[#14532D] disabled:opacity-60 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isDataLoading ? 'animate-spin' : ''}`} />
            {isDataLoading ? 'Syncing...' : 'Refresh Data'}
          </button>
          <div className="px-3 py-1.5 rounded-lg bg-[#DCFCE7] border border-[#16A34A]/30 text-xs font-semibold text-[#14532D]">
            {currentUser?.department || 'Dept. of Computer Science'}
          </div>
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

      {/* Summary Stat Cards */}
      {currentTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#DCFCE7] border-t-4 border-t-[#16A34A] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
                Assigned Courses
              </span>
              <div className="p-2 rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-[#14532D]">{myAssignments.length}</div>
            <p className="text-xs text-slate-500 mt-1">
              {currentSession?.current_semester || 'No active semester'}
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#DCFCE7] border-t-4 border-t-[#16A34A] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
                Total Enrolled Students
              </span>
              <div className="p-2 rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-[#14532D]">
              {totalEnrolledAcrossAll}
            </div>
            <p className="text-xs text-slate-500 mt-1">Across all assigned modules</p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#DCFCE7] border-t-4 border-t-[#16A34A] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
                Current Term
              </span>
              <div className="p-2 rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <Calendar className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 text-lg font-bold text-[#14532D]">
              {currentSession?.session_name || 'Not Configured'}
            </div>
            <p className="text-xs text-[#16A34A] font-semibold mt-1">
              {currentSession?.id ? currentSession.current_semester : 'Awaiting active term'}
            </p>
          </div>
        </div>
      )}

      {/* Assigned Courses Section */}
      {currentTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#14532D]">
              Your Assigned Courses ({myAssignments.length})
            </h2>
            <span className="text-xs text-slate-500">
              Click a course card to view the approved student roster
            </span>
          </div>

          {isDataLoading && myAssignments.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-[#DCFCE7] text-slate-500 text-sm">
              Loading your assigned courses...
            </div>
          ) : myAssignments.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-[#DCFCE7] text-slate-500 text-sm">
              You do not currently have any assigned courses
              {currentSession ? ` for the ${currentSession.session_name} (${currentSession.current_semester}) term` : ''}.
              The Department Admin can allocate courses via the Admin Dashboard.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myAssignments.map((asg) => {
                const count = registrations.filter(
                  (r) =>
                    r.course_id === asg.course_id &&
                    r.status === 'Approved' &&
                    (activeTerm ? r.term_id === activeTerm.id : true)
                ).length;
                const isSelected = asg.course_id === activeCourseId;

                return (
                  <button
                    key={asg.id}
                    type="button"
                    onClick={() => setSelectedCourseId(asg.course_id)}
                    className={`cursor-pointer p-5 rounded-xl border transition text-left flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#16A34A] bg-[#DCFCE7]/50 ring-2 ring-[#16A34A] shadow-xs'
                        : 'border-[#DCFCE7] bg-white hover:border-[#16A34A] hover:bg-[#F0FDF4]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`font-mono text-sm font-bold px-2.5 py-0.5 rounded ${
                            isSelected
                              ? 'bg-[#16A34A] text-white'
                              : 'bg-[#DCFCE7] text-[#14532D]'
                          }`}
                        >
                          {asg.course_code}
                        </span>
                        <span className="text-xs font-semibold text-[#166534]">
                          {asg.credit_unit} Credit Units
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-base leading-snug">
                        {asg.course_title}
                      </h3>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#DCFCE7] flex items-center justify-between text-xs w-full">
                      <span className="text-slate-700 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#16A34A]" />
                        <strong>{count}</strong> approved students
                      </span>
                      <span className="text-[#16A34A] font-semibold flex items-center gap-0.5">
                        View Roster <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Student Roster Table (Visible in both Overview when a course is selected, and dedicated Students tab) */}
      {currentTab === 'students' && myAssignments.length === 0 && (
        <div className="p-8 text-center bg-white rounded-xl border border-[#DCFCE7] text-slate-500 text-sm">
          No assigned courses found for the active term, so no student rosters are available yet.
        </div>
      )}

      {currentAssignedCourse && (
        <div className="bg-white rounded-xl border border-[#16A34A]/25 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#DCFCE7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
                  Class Roster
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="font-mono font-bold text-[#14532D] text-sm">
                  {currentAssignedCourse.course_code}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                {currentAssignedCourse.course_title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {myAssignments.length > 1 && (
                <select
                  value={activeCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="no-print text-xs py-1.5 px-3 rounded-lg border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#16A34A]"
                >
                  {myAssignments.map((a) => (
                    <option key={a.id} value={a.course_id}>
                      {a.course_code} — {a.course_title}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative no-print">
                <Search className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search matric no or name..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] bg-white"
                />
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="no-print flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition shadow-xs"
                title="Print class attendance roster"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Roster
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#DCFCE7] text-[#14532D] text-xs uppercase tracking-wider border-b border-[#16A34A]/20">
                <tr>
                  <th className="py-3 px-4 font-semibold">#</th>
                  <th className="py-3 px-4 font-semibold">Matriculation No.</th>
                  <th className="py-3 px-4 font-semibold">Student Full Name</th>
                  <th className="py-3 px-4 font-semibold">Level</th>
                  <th className="py-3 px-4 font-semibold">Registration Date</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                      {enrolledStudents.length === 0
                        ? 'No students have registered for this course yet.'
                        : 'No students found matching your search.'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, idx) => (
                    <tr key={student.id} className="hover:bg-[#F0FDF4] transition">
                      <td className="py-3 px-4 text-xs font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#14532D]">
                        {student.matric_no}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {student.student_name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{student.level}L</td>
                      <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                        {student.registered_at}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                            student.status === 'Approved'
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : student.status === 'Rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
