import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useApp, sanitizeAvatarUrl } from '../../context/AppContext';
import { UserRole } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const ProfileEditModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { currentUser, updateUserProfile } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const wasOpenRef = React.useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current && currentUser) {
      setFullName(currentUser.full_name || '');
      setEmail(currentUser.email || '');
      setPhone(currentUser.phone || '');
      setAvatarUrl(currentUser.avatar_url || '');
      setAvatarLoadError(false);
      setFeedback(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, currentUser]);

  if (!isOpen || !currentUser) return null;

  const previewUrl = sanitizeAvatarUrl(avatarUrl);

  const getHeaderClass = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-[#14532D] border-[#166534] text-white';
      case 'lecturer':
        return 'bg-[#16A34A] border-[#15803D] text-white';
      case 'student':
        return 'bg-[#22C55E] border-[#16A34A] text-[#052E16]';
    }
  };

  const getPrimaryButtonClass = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-[#14532D] hover:bg-[#166534] text-white';
      case 'lecturer':
        return 'bg-[#16A34A] hover:bg-[#15803D] text-white';
      case 'student':
        return 'bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] hover:text-white font-bold';
    }
  };

  const getAvatarRingClass = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-[#14532D] text-white border-[#166534]';
      case 'lecturer':
        return 'bg-[#16A34A] text-white border-[#DCFCE7]';
      case 'student':
        return 'bg-[#F0FDF4] text-[#14532D] border-[#22C55E]';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedAvatar = avatarUrl.trim();

    if (trimmedName.length < 2) {
      setFeedback({
        type: 'error',
        text: 'Display / Full Name must be at least 2 characters long.',
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid contact email address.',
      });
      return;
    }

    if (trimmedPhone.length > 30) {
      setFeedback({
        type: 'error',
        text: 'Phone number must be 30 characters or fewer.',
      });
      return;
    }

    if (trimmedAvatar && !sanitizeAvatarUrl(trimmedAvatar)) {
      setFeedback({
        type: 'error',
        text: 'Profile picture URL must start with http:// or https:// and be a valid URL.',
      });
      return;
    }

    setFeedback(null);
    setIsSaving(true);

    try {
      const result = await updateUserProfile({
        full_name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        avatar_url: trimmedAvatar,
      });

      if (result.success) {
        setFeedback({ type: 'success', text: result.message });
      } else {
        setFeedback({ type: 'error', text: result.message });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while saving your profile.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#DCFCE7] w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${getHeaderClass(currentUser.role)}`}>
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5" />
            <div>
              <h2 className="text-base font-bold leading-tight">Edit Your Profile</h2>
              <p className={`text-[11px] ${currentUser.role === 'student' ? 'text-[#052E16]/80 font-medium' : 'text-green-100'}`}>
                Update your display name, contact details & profile picture
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className={`p-1.5 rounded-lg transition disabled:opacity-50 ${
              currentUser.role === 'student'
                ? 'hover:bg-[#16A34A]/20 text-[#052E16]'
                : 'hover:bg-white/15 text-white'
            }`}
            aria-label="Close profile modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Wrapping Scrollable Body + Pinned Footer */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0 text-sm">
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
            {/* Avatar Preview Row */}
            <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
              <div className={`w-16 h-16 rounded-full border-2 flex items-center justify-center font-bold text-lg overflow-hidden shrink-0 ${getAvatarRingClass(currentUser.role)}`}>
                {previewUrl && !avatarLoadError ? (
                  <img
                    src={previewUrl}
                    alt={fullName || currentUser.full_name}
                    className="w-full h-full object-cover"
                    onError={() => setAvatarLoadError(true)}
                  />
                ) : (
                  <span>{getInitials(fullName || currentUser.full_name)}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-900 truncate">{fullName || currentUser.full_name}</div>
                <div className="text-xs text-[#166534] capitalize font-medium">
                  {currentUser.role} • {currentUser.department}
                </div>
                {avatarLoadError && avatarUrl.trim() && (
                  <p className="text-[11px] text-amber-700 mt-1">
                    Could not load image preview from that URL.
                  </p>
                )}
              </div>
              {avatarUrl.trim() && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setAvatarUrl('');
                    setAvatarLoadError(false);
                  }}
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                  title="Remove profile picture"
                  aria-label="Remove profile picture"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Display Name */}
            <div>
              <label htmlFor="profile-full-name" className="block text-xs font-bold text-[#14532D] mb-1">
                Display / Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-full-name"
                  type="text"
                  required
                  minLength={2}
                  disabled={isSaving}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] focus:border-[#16A34A] bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Contact Email */}
            <div>
              <label htmlFor="profile-email" className="block text-xs font-bold text-[#14532D] mb-1">
                Contact Email (Directory Profile)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-email"
                  type="email"
                  required
                  disabled={isSaving}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@cs.edu.ng"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] focus:border-[#16A34A] bg-white text-slate-900"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Updates your departmental directory contact email (sign-in email resets are managed by the Department Administrator).
              </p>
            </div>

            {/* Phone Number */}
            <div>
              <label htmlFor="profile-phone" className="block text-xs font-bold text-[#14532D] mb-1">
                Phone Number <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-phone"
                  type="tel"
                  maxLength={30}
                  disabled={isSaving}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +234 800 123 4567"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] focus:border-[#16A34A] bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Profile Picture URL */}
            <div>
              <label htmlFor="profile-avatar-url" className="block text-xs font-bold text-[#14532D] mb-1">
                Profile Picture URL <span className="font-normal text-slate-400">(Optional HTTPS image link)</span>
              </label>
              <div className="relative">
                <ImageIcon className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-avatar-url"
                  type="url"
                  disabled={isSaving}
                  value={avatarUrl}
                  onChange={(e) => {
                    setAvatarUrl(e.target.value);
                    setAvatarLoadError(false);
                  }}
                  placeholder="https://example.com/your-photo.jpg"
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#16A34A] focus:border-[#16A34A] bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Read-Only Protected Academic Metadata */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-bold text-slate-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                Protected Departmental Fields (Admin-Managed)
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                <div>
                  <span className="text-slate-400">Role:</span>{' '}
                  <span className="font-semibold text-slate-800 capitalize">{currentUser.role}</span>
                </div>
                <div>
                  <span className="text-slate-400">Department:</span>{' '}
                  <span className="font-semibold text-slate-800">{currentUser.department}</span>
                </div>
                {currentUser.matric_no && (
                  <div>
                    <span className="text-slate-400">Matric No:</span>{' '}
                    <span className="font-mono font-semibold text-slate-800">{currentUser.matric_no}</span>
                  </div>
                )}
                {currentUser.staff_id && (
                  <div>
                    <span className="text-slate-400">Staff ID:</span>{' '}
                    <span className="font-mono font-semibold text-slate-800">{currentUser.staff_id}</span>
                  </div>
                )}
                {currentUser.level && (
                  <div>
                    <span className="text-slate-400">Level:</span>{' '}
                    <span className="font-semibold text-slate-800">{currentUser.level} Level</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pinned Feedback & Actions Footer */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 shrink-0 space-y-3">
            {feedback && (
              <div
                role="status"
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-[#F0FDF4] border-[#22C55E] text-[#14532D]'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 font-medium transition disabled:opacity-60"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className={`px-4 py-2 rounded-lg font-semibold inline-flex items-center gap-2 disabled:opacity-60 transition ${getPrimaryButtonClass(currentUser.role)}`}
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSaving ? 'Saving Changes...' : 'Save Profile'}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};
