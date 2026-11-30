import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  UserCheck,
  Users,
  Calendar,
  FileText,
  ClipboardCheck,
  GraduationCap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface Props {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<Props> = ({
  currentTab,
  onSelectTab,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, currentSession } = useApp();

  const handleTabClick = (tab: string) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const renderNavLinks = () => {
    if (!currentUser) return null;

    if (currentUser.role === 'admin') {
      return (
        <div className="space-y-1">
          <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-green-200/80 mb-2">
            Admin Administration
          </div>
          <button
            type="button"
            onClick={() => handleTabClick('overview')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
              currentTab === 'overview'
                ? 'bg-white text-[#14532D] font-bold shadow-xs'
                : 'text-green-50 font-medium hover:bg-[#166534] hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Admin Overview
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('users')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
              currentTab === 'users'
                ? 'bg-white text-[#14532D] font-bold shadow-xs'
                : 'text-green-50 font-medium hover:bg-[#166534] hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            User Accounts
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('courses')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
              currentTab === 'courses'
                ? 'bg-white text-[#14532D] font-bold shadow-xs'
                : 'text-green-50 font-medium hover:bg-[#166534] hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Course Management
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('assignments')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
              currentTab === 'assignments'
                ? 'bg-white text-[#14532D] font-bold shadow-xs'
                : 'text-green-50 font-medium hover:bg-[#166534] hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Lecturer Allocation
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('registrations')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
              currentTab === 'registrations'
                ? 'bg-white text-[#14532D] font-bold shadow-xs'
                : 'text-green-50 font-medium hover:bg-[#166534] hover:text-white'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            Student Registrations
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('sessions')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
              currentTab === 'sessions'
                ? 'bg-white text-[#14532D] font-bold shadow-xs'
                : 'text-green-50 font-medium hover:bg-[#166534] hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Sessions & Semesters
          </button>
        </div>
      );
    }

    if (currentUser.role === 'lecturer') {
      return (
        <div className="space-y-1">
          <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#166534] mb-2">
            Lecturer Portal
          </div>
          <button
            type="button"
            onClick={() => handleTabClick('overview')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition text-left ${
              currentTab === 'overview'
                ? 'bg-[#16A34A] text-white shadow-xs'
                : 'text-slate-700 hover:bg-[#DCFCE7] hover:text-[#14532D]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Assigned Courses
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('students')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition text-left ${
              currentTab === 'students'
                ? 'bg-[#16A34A] text-white shadow-xs'
                : 'text-slate-700 hover:bg-[#DCFCE7] hover:text-[#14532D]'
            }`}
          >
            <Users className="w-4 h-4" />
            Enrolled Student Rosters
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-1">
        <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#16A34A] mb-2">
          Student Portal
        </div>
        <button
          type="button"
          onClick={() => handleTabClick('overview')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
            currentTab === 'overview'
              ? 'bg-[#22C55E] text-[#052E16] font-bold shadow-xs'
              : 'text-slate-700 font-medium hover:bg-[#F0FDF4] hover:text-[#166534]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard Overview
        </button>

        <button
          type="button"
          onClick={() => handleTabClick('register')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
            currentTab === 'register'
              ? 'bg-[#22C55E] text-[#052E16] font-bold shadow-xs'
              : 'text-slate-700 font-medium hover:bg-[#F0FDF4] hover:text-[#166534]'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          Register Courses
        </button>

        <button
          type="button"
          onClick={() => handleTabClick('history')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
            currentTab === 'history'
              ? 'bg-[#22C55E] text-[#052E16] font-bold shadow-xs'
              : 'text-slate-700 font-medium hover:bg-[#F0FDF4] hover:text-[#166534]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Registration History
        </button>

        <button
          type="button"
          onClick={() => handleTabClick('slip')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition text-left ${
            currentTab === 'slip'
              ? 'bg-[#22C55E] text-[#052E16] font-bold shadow-xs'
              : 'text-slate-700 font-medium hover:bg-[#F0FDF4] hover:text-[#166534]'
          }`}
        >
          <FileText className="w-4 h-4" />
          Registration Slip
        </button>
      </div>
    );
  };

  const isAdmin = currentUser?.role === 'admin';
  const isLecturer = currentUser?.role === 'lecturer';

  const sidebarThemeClass = isAdmin
    ? 'bg-[#14532D] border-r border-[#166534] text-white'
    : isLecturer
      ? 'bg-white border-r border-[#DCFCE7] text-slate-900'
      : 'bg-white border-r border-[#22C55E]/25 text-slate-900';

  const sessionCardClass = isAdmin
    ? 'p-3 rounded-lg bg-[#166534] border border-green-700/60 text-white'
    : isLecturer
      ? 'p-3 rounded-lg bg-[#DCFCE7] border border-[#16A34A]/30 text-[#14532D]'
      : 'p-3 rounded-lg bg-[#F0FDF4] border border-[#22C55E]/40 text-[#14532D]';

  const footerClass = isAdmin
    ? 'p-4 border-t border-[#166534] bg-[#166534]/50 text-xs text-green-100 space-y-2'
    : isLecturer
      ? 'p-4 border-t border-[#DCFCE7] bg-[#DCFCE7]/40 text-xs text-slate-600 space-y-2'
      : 'p-4 border-t border-green-100 bg-[#F0FDF4] text-xs text-slate-600 space-y-2';

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-64 ${sidebarThemeClass} flex flex-col justify-between transform transition-all duration-200 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 space-y-6 overflow-y-auto">
          <div className={sessionCardClass}>
            <div
              className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
                isAdmin ? 'text-green-200' : isLecturer ? 'text-[#166534]' : 'text-[#16A34A]'
              }`}
            >
              Active Term
            </div>
            <div className="font-bold text-sm">
              {currentSession?.session_name || 'No Active Session'}
            </div>
            <div
              className={`text-xs font-semibold ${
                isAdmin ? 'text-[#DCFCE7]' : isLecturer ? 'text-[#16A34A]' : 'text-[#15803D]'
              }`}
            >
              {currentSession?.id ? currentSession.current_semester : 'Configure in Sessions'}
            </div>
          </div>

          <nav>{renderNavLinks()}</nav>
        </div>

        <div className={footerClass}>
          <div className={`flex items-center gap-1.5 font-semibold ${isAdmin ? 'text-white' : 'text-[#14532D]'}`}>
            <GraduationCap className={`w-4 h-4 ${isAdmin ? 'text-[#DCFCE7]' : isLecturer ? 'text-[#16A34A]' : 'text-[#22C55E]'}`} />
            Department of Computer Science
          </div>
          <p className="text-[11px] leading-relaxed">
            Faculty of Physical & Applied Sciences • Official Course Registration Portal
          </p>
        </div>
      </aside>
    </>
  );
};
