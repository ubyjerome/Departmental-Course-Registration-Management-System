import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  LogOut,
  Menu,
  X,
  UserCheck,
  Pencil,
} from 'lucide-react';
import { useApp, sanitizeAvatarUrl } from '../../context/AppContext';
import { UserRole } from '../../types';

interface Props {
  onToggleMobileSidebar: () => void;
  isMobileSidebarOpen: boolean;
  onOpenProfile: () => void;
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Navbar: React.FC<Props> = ({
  onToggleMobileSidebar,
  isMobileSidebarOpen,
  onOpenProfile,
}) => {
  const { currentUser, currentSession, logout } = useApp();
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [currentUser?.avatar_url]);

  const safeAvatarUrl = sanitizeAvatarUrl(currentUser?.avatar_url);

  const getRoleBadgeStyle = (role?: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-[#14532D] text-white border-[#166534]';
      case 'lecturer':
        return 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A]/40';
      case 'student':
        return 'bg-[#F0FDF4] text-[#166534] border-[#22C55E]';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getHeaderBorderStyle = (role?: UserRole) => {
    switch (role) {
      case 'admin':
        return 'border-b-2 border-[#14532D]';
      case 'lecturer':
        return 'border-b-2 border-[#16A34A]';
      case 'student':
        return 'border-b-2 border-[#22C55E]';
      default:
        return 'border-b border-slate-200';
    }
  };

  const getCrestStyle = (role?: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-[#14532D] text-white';
      case 'lecturer':
        return 'bg-[#16A34A] text-white';
      case 'student':
        return 'bg-[#22C55E] text-[#052E16]';
      default:
        return 'bg-[#14532D] text-white';
    }
  };

  return (
    <header className={`no-print sticky top-0 z-30 bg-white ${getHeaderBorderStyle(currentUser?.role)} shadow-xs`}>
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left: Mobile Toggle & Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden p-2 rounded-lg text-[#14532D] hover:bg-[#F0FDF4] focus:outline-hidden"
            aria-label="Toggle navigation menu"
          >
            {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${getCrestStyle(currentUser?.role)} flex items-center justify-center font-bold shadow-xs transition-colors`}>
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base leading-tight">
                  Department of Computer Science
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded bg-[#F0FDF4] text-[#14532D] border border-[#DCFCE7]">
                  DCRMS
                </span>
              </div>
              <p className="text-xs text-slate-600 font-medium hidden sm:block">
                Course Registration Portal
                {currentSession
                  ? ` • ${currentSession.session_name} (${currentSession.current_semester})`
                  : ' • Academic Calendar Pending'}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Verified Session Indicator & Controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          {currentUser && (
            <div className="hidden md:flex items-center gap-1.5 bg-[#F0FDF4] px-3 py-1.5 rounded-lg border border-[#DCFCE7] text-xs font-semibold text-[#14532D]">
              <UserCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Verified Session:</span>
              <span className="capitalize font-bold text-[#166534]">{currentUser.role}</span>
            </div>
          )}

          {currentUser && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-[#F0FDF4] transition text-left group"
                title="Edit your profile"
                aria-label="Edit your profile"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold overflow-hidden border border-[#16A34A]/30 shrink-0 ${getCrestStyle(currentUser.role)}`}>
                  {safeAvatarUrl && !avatarLoadError ? (
                    <img
                      src={safeAvatarUrl}
                      alt={currentUser.full_name}
                      className="w-full h-full object-cover"
                      onError={() => setAvatarLoadError(true)}
                    />
                  ) : (
                    <span>{getInitials(currentUser.full_name)}</span>
                  )}
                </div>

                <div className="hidden sm:block text-right">
                  <div className="text-xs font-bold text-slate-900 leading-tight flex items-center justify-end gap-1 group-hover:text-[#14532D]">
                    <span>{currentUser.full_name}</span>
                    <Pencil className="w-3 h-3 text-[#16A34A] opacity-75 group-hover:opacity-100" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 capitalize">
                    {currentUser.role}{' '}
                    {currentUser.matric_no
                      ? `• ${currentUser.matric_no}`
                      : currentUser.staff_id
                        ? `• ${currentUser.staff_id}`
                        : ''}
                  </div>
                </div>
              </button>

              <div className={`hidden sm:block text-xs uppercase font-bold px-2 py-0.5 rounded border ${getRoleBadgeStyle(currentUser.role)}`}>
                {currentUser.role}
              </div>

              <button
                type="button"
                onClick={() => void logout()}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                title="Sign out of portal"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
