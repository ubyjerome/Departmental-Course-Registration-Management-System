import React from 'react';
import { Printer, ArrowLeft, GraduationCap, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface Props {
  onBack: () => void;
}

export const CourseSlipView: React.FC<Props> = ({ onBack }) => {
  const {
    currentUser,
    registrations,
    activeTerm,
    currentSession,
    refreshPortalData,
    isDataLoading,
    dataErrors,
  } = useApp();

  const myRegistrations = registrations.filter((r) => {
    if (r.student_id !== currentUser?.id) return false;
    if (r.status !== 'Approved') return false;
    return activeTerm ? r.term_id === activeTerm.id : true;
  });

  const totalCredits = myRegistrations.reduce((acc, curr) => acc + curr.credit_unit, 0);
  const hasApprovedCourses = myRegistrations.length > 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Action controls (Hidden on print) */}
      <div className="no-print bg-white p-4 rounded-xl border border-[#22C55E]/40 shadow-xs flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-[#14532D] hover:bg-[#F0FDF4] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshPortalData()}
            disabled={isDataLoading}
            className="flex items-center gap-2 px-3 py-2 border border-[#22C55E] bg-white hover:bg-[#F0FDF4] text-[#14532D] rounded-lg text-sm font-semibold transition disabled:opacity-60"
          >
            {isDataLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Refresh Status
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!hasApprovedCourses || isDataLoading}
            className="flex items-center gap-2 px-4 py-2 bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] hover:text-white rounded-lg text-sm font-bold shadow-xs transition disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            Print Official Slip (CRF)
          </button>
        </div>
      </div>

      {(!hasApprovedCourses || dataErrors.length > 0) && (
        <div className="no-print p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <div className="leading-relaxed space-y-1">
            {!hasApprovedCourses && (
              <p className="font-semibold">
                Official slips are issued only for courses approved by the Department. Refresh this
                page after your registrations have been reviewed.
              </p>
            )}
            {dataErrors.length > 0 && <p>{dataErrors.join(' ')}</p>}
          </div>
        </div>
      )}

      {/* Printable Course Registration Form (CRF) */}
      <div className="print-slip-container bg-white rounded-xl border border-[#22C55E]/40 shadow-sm p-8 sm:p-12 max-w-4xl mx-auto text-slate-900">
        {/* University & Department Header */}
        <div className="text-center border-b-2 border-[#14532D] pb-6 mb-6">
          <div className="w-16 h-16 rounded-full border-2 border-[#14532D] bg-[#F0FDF4] mx-auto flex items-center justify-center mb-3">
            <GraduationCap className="w-10 h-10 text-[#14532D]" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-[#14532D]">
            Faculty of Physical & Applied Sciences
          </h1>
          <h2 className="text-base sm:text-lg font-bold uppercase text-[#166534] tracking-wide mt-1">
            Department of Computer Science
          </h2>
          <div className="inline-block mt-3 px-4 py-1 border border-[#14532D] bg-[#F0FDF4] text-[#14532D] text-xs font-bold uppercase tracking-wider">
            Official Course Registration Form (CRF)
          </div>
        </div>

        {/* Student Meta Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-6 text-xs border-b border-slate-200 pb-6 mb-6">
          <div>
            <span className="text-slate-500 uppercase block font-semibold text-[10px]">
              Student Full Name:
            </span>
            <span className="font-bold text-slate-900 text-sm uppercase">
              {currentUser?.full_name}
            </span>
          </div>

          <div>
            <span className="text-slate-500 uppercase block font-semibold text-[10px]">
              Matriculation Number:
            </span>
            <span className="font-mono font-bold text-[#14532D] text-sm">
              {currentUser?.matric_no || 'Pending Assignment'}
            </span>
          </div>

          <div>
            <span className="text-slate-500 uppercase block font-semibold text-[10px]">
              Academic Level:
            </span>
            <span className="font-bold text-slate-900 text-sm">
              {currentUser?.level || '—'} Level
            </span>
          </div>

          <div>
            <span className="text-slate-500 uppercase block font-semibold text-[10px]">
              Academic Session:
            </span>
            <span className="font-bold text-slate-900 text-sm">
              {currentSession?.session_name || '—'}
            </span>
          </div>

          <div>
            <span className="text-slate-500 uppercase block font-semibold text-[10px]">
              Semester:
            </span>
            <span className="font-bold text-slate-900 text-sm">
              {currentSession?.current_semester || '—'}
            </span>
          </div>

          <div>
            <span className="text-slate-500 uppercase block font-semibold text-[10px]">
              Department:
            </span>
            <span className="font-bold text-slate-900 text-sm">
              {currentUser?.department || 'Computer Science'}
            </span>
          </div>
        </div>

        {/* Registered Courses Table */}
        <div className="mb-6">
          <div className="text-xs font-bold uppercase tracking-wider text-[#14532D] mb-2">
            Registered Course Units ({currentSession?.current_semester || 'Active Term'})
          </div>

          <table className="w-full text-left text-xs border border-slate-300">
            <thead className="bg-[#F0FDF4] border-b border-slate-300 uppercase font-bold text-[#14532D]">
              <tr>
                <th className="py-2.5 px-3 border-r border-slate-300 w-12 text-center">S/N</th>
                <th className="py-2.5 px-3 border-r border-slate-300 w-28">Course Code</th>
                <th className="py-2.5 px-3 border-r border-slate-300">Course Title</th>
                <th className="py-2.5 px-3 border-r border-slate-300 w-24 text-center">
                  Credit Units
                </th>
                <th className="py-2.5 px-3 w-28 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {myRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 italic">
                    No approved course registrations recorded for this semester yet.
                  </td>
                </tr>
              ) : (
                myRegistrations.map((reg, idx) => (
                  <tr key={reg.id}>
                    <td className="py-2 px-3 border-r border-slate-300 text-center font-mono">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-300 font-mono font-bold text-[#14532D]">
                      {reg.course_code}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-300 font-medium">
                      {reg.course_title}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-300 text-center font-bold">
                      {reg.credit_unit}
                    </td>
                    <td className="py-2 px-3 text-center uppercase font-bold text-[10px]">
                      {reg.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-[#F0FDF4] font-bold border-t-2 border-[#14532D]">
              <tr>
                <td colSpan={3} className="py-2.5 px-3 text-right uppercase border-r border-slate-300">
                  Total Registered Credit Units:
                </td>
                <td className="py-2.5 px-3 text-center border-r border-slate-300 font-mono text-sm text-[#14532D]">
                  {totalCredits}
                </td>
                <td className="py-2.5 px-3 text-center text-[11px] text-[#166534]">
                  {totalCredits >= 15 && totalCredits <= 24 ? 'Within Limits' : 'Check Units'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Declaration & Attestation */}
        <div className="p-3 bg-[#F0FDF4] border border-[#DCFCE7] rounded text-[11px] text-slate-700 mb-12">
          <strong>Student Declaration:</strong> I hereby certify that the courses registered above
          have been verified with my departmental curriculum handbook and course advisor, and comply
          with the minimum (15) and maximum (24) credit load requirements of the Department of
          Computer Science.
        </div>

        {/* Official Signatures Section */}
        <div className="grid grid-cols-3 gap-8 pt-6 border-t border-slate-300 text-center text-xs">
          <div>
            <div className="border-b border-slate-800 pb-1 h-12 flex items-end justify-center font-serif italic text-slate-700">
              {currentUser?.full_name}
            </div>
            <div className="font-bold uppercase text-[10px] mt-2 text-slate-800">
              Student Signature & Date
            </div>
          </div>

          <div>
            <div className="border-b border-slate-800 pb-1 h-12 flex items-end justify-center text-slate-400 text-[11px]">
              &nbsp;
            </div>
            <div className="font-bold uppercase text-[10px] mt-2 text-slate-800">
              Course Adviser Signature & Date
            </div>
          </div>

          <div>
            <div className="border-b border-slate-800 pb-1 h-12 flex items-end justify-center text-slate-400 text-[11px]">
              &nbsp;
            </div>
            <div className="font-bold uppercase text-[10px] mt-2 text-slate-800">
              Head of Department (HOD)
            </div>
          </div>
        </div>

        {/* Security watermark footer */}
        <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>Generated: {new Date().toISOString().slice(0, 19).replace('T', ' ')}</span>
          <span>DCRMS Verification ID: DCRMS-CSC-{currentUser?.id?.slice(0, 8).toUpperCase()}</span>
          <span>Official Departmental Document</span>
        </div>
      </div>
    </div>
  );
};
