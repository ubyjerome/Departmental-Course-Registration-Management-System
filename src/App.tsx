/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { LoginPage } from './components/auth/LoginPage';
import { PendingApprovalScreen } from './components/auth/PendingApprovalScreen';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LecturerDashboard } from './components/lecturer/LecturerDashboard';
import { StudentDashboard } from './components/student/StudentDashboard';
import { ProfileEditModal } from './components/common/ProfileEditModal';

const AppContent: React.FC = () => {
  const { currentUser, isAuthLoading } = useApp();
  const [currentTab, setCurrentTab] = useState<string>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    setCurrentTab('overview');
  }, [currentUser?.id, currentUser?.role]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F0FDF4] flex flex-col items-center justify-center p-6">
        <div className="bg-white border border-[#DCFCE7] rounded-2xl shadow-sm p-8 max-w-sm w-full text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#DCFCE7] border-t-[#14532D] rounded-full animate-spin mx-auto" />
          <h2 className="text-base font-bold text-[#14532D]">Verifying Departmental Session</h2>
          <p className="text-xs text-slate-600">
            Checking your authentication status and loading your portal profile...
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  if (
    currentUser.approval_status === 'pending' ||
    currentUser.approval_status === 'rejected' ||
    (currentUser.role !== 'admin' && currentUser.is_active === false)
  ) {
    return <PendingApprovalScreen />;
  }

  const getRoleCanvasClass = () => {
    switch (currentUser.role) {
      case 'admin':
        return 'bg-[#F8FAF9]';
      case 'lecturer':
        return 'bg-[#F0FDF4]/60';
      case 'student':
        return 'bg-[#F0FDF4]';
      default:
        return 'bg-[#F8FAF9]';
    }
  };

  return (
    <div className={`min-h-screen ${getRoleCanvasClass()} flex flex-col font-sans transition-colors duration-200`}>
      <Navbar
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        isMobileSidebarOpen={isMobileSidebarOpen}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={(tab) => setCurrentTab(tab)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {currentUser.role === 'admin' && currentUser.is_active !== false ? (
            <AdminDashboard currentTab={currentTab} />
          ) : currentUser.role === 'lecturer' && currentUser.is_active !== false ? (
            <LecturerDashboard currentTab={currentTab} />
          ) : currentUser.role === 'student' && currentUser.is_active !== false ? (
            <StudentDashboard
              currentTab={currentTab}
              onSelectTab={(tab) => setCurrentTab(tab)}
            />
          ) : (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-900">
              <h2 className="font-bold text-base">Access Denied</h2>
              <p className="text-sm mt-1">
                Your profile does not have an active role authorized to view this portal.
              </p>
            </div>
          )}
        </main>
      </div>

      <ProfileEditModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
