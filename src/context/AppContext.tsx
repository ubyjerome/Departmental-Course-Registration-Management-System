import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  UserProfile,
  Course,
  AcademicSession,
  AcademicTerm,
  ActiveTermSummary,
  CourseAssignment,
  CourseRegistration,
  UserRole,
  ApprovalStatus,
  AcademicLevel,
  CourseStatus,
  Semester,
  RegistrationStatus,
  ActionResult,
  SelfRegistrationInput,
} from '../types';
import { SUPABASE_CONFIG } from '../lib/supabase-schema';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

interface LoginResult {
  success: boolean;
  error?: string;
}

export interface ProfileUpdateInput {
  full_name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
}

export interface CreateUserAccountInput {
  full_name: string;
  email: string;
  role: UserRole;
  department?: string;
  matric_no?: string;
  staff_id?: string;
  level?: AcademicLevel;
  is_active?: boolean;
  provisioningMode: 'password' | 'invite';
  password?: string;
}

export interface UpdateUserAccountInput {
  full_name: string;
  email: string;
  role: UserRole;
  department?: string;
  matric_no?: string;
  staff_id?: string;
  level?: AcademicLevel;
  is_active: boolean;
  password?: string;
}

export interface CourseMutationInput {
  code: string;
  title: string;
  credit_unit: number;
  level: AcademicLevel;
  semester: Semester;
  status: CourseStatus;
  description?: string;
  department?: string;
  is_active?: boolean;
}

interface AppContextType {
  currentUser: UserProfile | null;
  authSession: Session | null;
  isAuthLoading: boolean;
  authError: string | null;
  isDataLoading: boolean;
  dataErrors: string[];
  users: UserProfile[];
  courses: Course[];
  assignments: CourseAssignment[];
  registrations: CourseRegistration[];
  sessions: AcademicSession[];
  terms: AcademicTerm[];
  activeTerm: AcademicTerm | null;
  currentSession: ActiveTermSummary | null;
  supabaseConfig: typeof SUPABASE_CONFIG;
  login: (email: string, password: string) => Promise<LoginResult>;
  registerAccount: (
    input: SelfRegistrationInput
  ) => Promise<ActionResult<{ requiresEmailConfirmation: boolean }>>;
  refreshCurrentUserStatus: () => Promise<ActionResult<UserProfile>>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
  refreshPortalData: () => Promise<void>;
  updateUserProfile: (updates: ProfileUpdateInput) => Promise<ActionResult>;
  createUserAccount: (input: CreateUserAccountInput) => Promise<ActionResult<UserProfile>>;
  updateUserAccount: (userId: string, input: UpdateUserAccountInput) => Promise<ActionResult<UserProfile>>;
  reviewAccountApplication: (
    userId: string,
    decision: 'approved' | 'rejected',
    rejectionReason?: string
  ) => Promise<ActionResult<UserProfile>>;
  registerCoursesForCurrentStudent: (courseIds: string[]) => Promise<ActionResult>;
  dropCourseRegistration: (registrationId: string) => Promise<ActionResult>;
  addNewCourse: (course: CourseMutationInput) => Promise<ActionResult>;
  updateCourse: (courseId: string, updates: CourseMutationInput) => Promise<ActionResult>;
  deleteCourse: (courseId: string) => Promise<ActionResult>;
  assignCourseToLecturer: (courseId: string, lecturerId: string, termId?: string) => Promise<ActionResult>;
  removeCourseAssignment: (assignmentId: string) => Promise<ActionResult>;
  reviewCourseRegistration: (registrationId: string, status: 'Approved' | 'Rejected') => Promise<ActionResult>;
  createAcademicSession: (sessionName: string) => Promise<ActionResult>;
  createAcademicTerm: (
    sessionId: string,
    semesterName: Semester,
    registrationDeadline?: string | null
  ) => Promise<ActionResult>;
  updateAcademicTermDeadline: (termId: string, registrationDeadline: string | null) => Promise<ActionResult>;
  activateAcademicTerm: (termId: string) => Promise<ActionResult>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

interface ProfileRow {
  id: string;
  email: string;
  full_name?: string | null;
  role?: string | null;
  approval_status?: string | null;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  signup_source?: string | null;
  requested_role?: string | null;
  matric_no?: string | null;
  staff_id?: string | null;
  department?: string | null;
  level?: AcademicLevel | null;
  is_active?: boolean | null;
  phone?: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
}

interface CourseRow {
  id: string;
  course_code?: string | null;
  code?: string | null;
  course_title?: string | null;
  title?: string | null;
  credit_unit: number;
  level: AcademicLevel;
  semester: Semester;
  course_type?: string | null;
  status?: string | null;
  description?: string | null;
  department?: string | null;
  is_active?: boolean | null;
}

interface SessionRow {
  id: string;
  session_name: string;
  is_active: boolean;
  created_at?: string | null;
}

interface TermRow {
  id: string;
  session_id: string;
  semester_name: Semester;
  is_active: boolean;
  registration_deadline?: string | null;
  created_at?: string | null;
}

interface AssignmentRow {
  id: string;
  course_id: string;
  lecturer_id: string;
  term_id: string;
}

interface RegistrationRow {
  id: string;
  student_id: string;
  course_id: string;
  term_id: string;
  status: RegistrationStatus;
  registered_at?: string | null;
}

function normalizeUserRole(rawRole?: string | null): UserRole | null {
  if (!rawRole) return null;
  const cleaned = rawRole.trim().toLowerCase();
  if (cleaned === 'admin' || cleaned === 'lecturer' || cleaned === 'student') {
    return cleaned;
  }
  return null;
}

function normalizeApprovalStatus(rawStatus?: string | null): ApprovalStatus | null {
  if (!rawStatus) return null;
  const cleaned = rawStatus.trim().toLowerCase();
  if (cleaned === 'pending' || cleaned === 'approved' || cleaned === 'rejected') {
    return cleaned;
  }
  return null;
}

function isProfileApprovedAndActive(profile: UserProfile): boolean {
  const approval = profile.approval_status ?? 'approved';
  return approval === 'approved' && profile.is_active !== false;
}

export function sanitizeAvatarUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    (msg.includes('column') && msg.includes('does not exist'))
  );
}

function mapProfileRow(
  row: ProfileRow,
  normalizedRole: UserRole,
  userMetadata?: Record<string, unknown>
): UserProfile {
  const isSelfRegisteredMeta =
    userMetadata?.signup_source === 'self_registration' || row.signup_source === 'self_registration';
  const dbApproval = normalizeApprovalStatus(row.approval_status);

  // Only allow 'student' or 'lecturer' from metadata if pre-migration trigger didn't store it yet
  let effectiveRole: UserRole = normalizedRole;
  if (
    !dbApproval &&
    isSelfRegisteredMeta &&
    normalizedRole === 'student' &&
    (userMetadata?.requested_role === 'lecturer' || row.requested_role === 'lecturer')
  ) {
    effectiveRole = 'lecturer';
  }

  let effectiveApproval: ApprovalStatus = 'approved';
  if (dbApproval) {
    effectiveApproval = dbApproval;
  } else if (isSelfRegisteredMeta && effectiveRole !== 'admin') {
    effectiveApproval = 'pending';
  } else if (row.is_active === false && effectiveRole !== 'admin') {
    effectiveApproval = 'approved';
  }

  const metaFullName =
    typeof userMetadata?.full_name === 'string' && userMetadata.full_name.trim()
      ? userMetadata.full_name.trim()
      : undefined;
  const metaDept =
    typeof userMetadata?.department === 'string' && userMetadata.department.trim()
      ? userMetadata.department.trim()
      : undefined;
  const metaMatric =
    effectiveRole === 'student' &&
    typeof userMetadata?.matric_no === 'string' &&
    userMetadata.matric_no.trim()
      ? userMetadata.matric_no.trim().toUpperCase()
      : undefined;
  const metaStaffId =
    effectiveRole === 'lecturer' &&
    typeof userMetadata?.staff_id === 'string' &&
    userMetadata.staff_id.trim()
      ? userMetadata.staff_id.trim().toUpperCase()
      : undefined;
  const metaLevel =
    effectiveRole === 'student' &&
    typeof userMetadata?.level === 'string' &&
    ['100', '200', '300', '400', '500'].includes(userMetadata.level)
      ? (userMetadata.level as AcademicLevel)
      : undefined;
  const metaPhone =
    typeof userMetadata?.phone === 'string' && userMetadata.phone.trim()
      ? userMetadata.phone.trim()
      : undefined;
  const metaAvatar =
    typeof userMetadata?.avatar_url === 'string'
      ? sanitizeAvatarUrl(userMetadata.avatar_url)
      : undefined;
  const metaReason =
    typeof userMetadata?.rejection_reason === 'string' && userMetadata.rejection_reason.trim()
      ? userMetadata.rejection_reason.trim()
      : undefined;
  const metaReviewedAt =
    typeof userMetadata?.reviewed_at === 'string' && userMetadata.reviewed_at.trim()
      ? userMetadata.reviewed_at.trim()
      : undefined;

  const rowPhone = typeof row.phone === 'string' && row.phone.trim() ? row.phone.trim() : undefined;
  const rowAvatar = typeof row.avatar_url === 'string' ? sanitizeAvatarUrl(row.avatar_url) : undefined;

  const effectiveIsActive =
    effectiveApproval === 'pending' || effectiveApproval === 'rejected'
      ? false
      : (row.is_active ?? true);

  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name?.trim() || metaFullName || row.email,
    role: effectiveRole,
    approval_status: effectiveApproval,
    rejection_reason: row.rejection_reason?.trim() || metaReason,
    reviewed_at: row.reviewed_at ?? metaReviewedAt,
    matric_no: row.matric_no ?? metaMatric,
    staff_id: row.staff_id ?? metaStaffId,
    department:
      (typeof row.department === 'string' && row.department.trim()
        ? row.department.trim()
        : metaDept) || 'Computer Science',
    level: row.level ?? metaLevel,
    is_active: effectiveIsActive,
    phone: rowPhone ?? metaPhone,
    avatar_url: rowAvatar ?? metaAvatar,
    created_at: row.created_at ?? undefined,
  };
}

function formatAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email address has not been confirmed yet. Please check your inbox or confirm the account in Supabase Auth.';
  }
  if (lower.includes('user is banned')) {
    return 'This account has been deactivated. Please contact the Department Administrator.';
  }
  if (lower.includes('too many requests')) {
    return 'Too many login attempts. Please wait a moment before trying again.';
  }
  return message;
}

function formatTimestamp(ts?: string | null): string {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toISOString().slice(0, 16).replace('T', ' ');
}

function formatTableLoadError(
  label: string,
  table: string,
  error: { code?: string; message: string }
): string {
  if (error.code === '42501') {
    return `${label}: Permission denied on public.${table} (42501). Ensure GRANT privileges and RLS policies are applied for authenticated users.`;
  }
  return `${label}: ${error.message}`;
}

async function adminApiFetch<T>(path: string, session: Session | null, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof payload?.error === 'string' ? payload.error : `Admin API request failed (${response.status}).`
    );
  }

  return payload as T;
}

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const [isDataLoading, setIsDataLoading] = useState<boolean>(false);
  const [dataErrors, setDataErrors] = useState<string[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<CourseAssignment[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [terms, setTerms] = useState<AcademicTerm[]>([]);

  const isManualLoginInProgressRef = useRef(false);
  const isProfileUpdateInProgressRef = useRef(false);
  const isMountedRef = useRef(true);
  const profileColumnsRef = useRef<Set<string>>(new Set());
  const courseTypeCaseRef = useRef<'lower' | 'title'>('lower');

  const activeTerm = terms.find((t) => t.is_active) ?? null;

  const currentSession: ActiveTermSummary | null = activeTerm
    ? {
        id: activeTerm.id,
        session_id: activeTerm.session_id,
        session_name: activeTerm.session_name,
        current_semester: activeTerm.semester_name,
        is_active: activeTerm.is_active,
        registration_deadline: activeTerm.registration_deadline ?? null,
      }
    : sessions.find((s) => s.is_active)
      ? {
          id: '',
          session_id: sessions.find((s) => s.is_active)!.id,
          session_name: sessions.find((s) => s.is_active)!.session_name,
          current_semester: 'First Semester',
          is_active: false,
          registration_deadline: null,
        }
      : null;

  const fetchUserProfile = useCallback(
    async (
      userId: string,
      userMetadata?: Record<string, unknown>
    ): Promise<{ profile: UserProfile | null; error?: string }> => {
      if (!supabase) {
        return { profile: null, error: 'Supabase client is not configured.' };
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        if (error.code === '42501') {
          return {
            profile: null,
            error:
              'Database permission denied when reading public.profiles (42501). Verify RLS policy "Users can view own profile" and authenticated table GRANTs.',
          };
        }
        return { profile: null, error: `Failed to load user profile: ${error.message}` };
      }

      if (!data) {
        return {
          profile: null,
          error: `Signed in successfully, but no matching row was found in public.profiles for Auth UID (${userId}).`,
        };
      }

      const row = data as ProfileRow;
      profileColumnsRef.current = new Set(Object.keys(row as unknown as Record<string, unknown>));

      const normalizedRole = normalizeUserRole(row.role);
      if (!normalizedRole) {
        return {
          profile: null,
          error: `Profile role "${String(row.role ?? '')}" is invalid. Expected "admin", "lecturer", or "student".`,
        };
      }

      const mappedProfile = mapProfileRow(row, normalizedRole, userMetadata);

      // Pending and rejected accounts are returned so App.tsx can render PendingApprovalScreen
      // without loading any dashboard or protected academic data.
      if (
        (mappedProfile.approval_status ?? 'approved') === 'approved' &&
        row.is_active === false
      ) {
        return {
          profile: null,
          error: 'This account has been deactivated. Please contact the Department Administrator.',
        };
      }

      return { profile: mappedProfile };
    },
    []
  );

  const loadPortalData = useCallback(async (user: UserProfile, session: Session | null) => {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return;

    if (isMountedRef.current) {
      setIsDataLoading(true);
      setDataErrors([]);
    }

    const errors: string[] = [];

    try {
      const [sessionsRes, termsRes, coursesRes, assignmentsRes, registrationsRes, profilesRes] =
        await Promise.allSettled([
          client.from('academic_sessions').select('*').order('session_name', { ascending: false }),
          client.from('academic_terms').select('*').order('created_at', { ascending: false }),
          client
            .from('courses')
            .select('*')
            .order('level', { ascending: true })
            .order('course_code', { ascending: true }),
          user.role === 'lecturer'
            ? client.from('course_assignments').select('*').eq('lecturer_id', user.id)
            : client.from('course_assignments').select('*'),
          user.role === 'student'
            ? client
                .from('course_registrations')
                .select('*')
                .eq('student_id', user.id)
                .order('registered_at', { ascending: false })
            : client
                .from('course_registrations')
                .select('*')
                .order('registered_at', { ascending: false }),
          user.role === 'lecturer'
            ? client.from('profiles').select('*').order('full_name', { ascending: true })
            : client.from('profiles').select('*').eq('id', user.id),
        ]);

      let adminProfilesResult: {
        data: ProfileRow[] | null;
        error: { code?: string; message: string } | null;
      } | null = null;

      if (user.role === 'admin') {
        try {
          const payload = await adminApiFetch<{ users?: ProfileRow[] }>('/api/admin/users', session);
          adminProfilesResult = { data: payload.users ?? [], error: null };
        } catch (err) {
          adminProfilesResult = {
            data: null,
            error: { message: err instanceof Error ? err.message : String(err) },
          };
        }
      }

      // Parse academic_sessions
      let mappedSessions: AcademicSession[] = [];
      if (sessionsRes.status === 'fulfilled') {
        if (sessionsRes.value.error) {
          errors.push(formatTableLoadError('Academic Sessions', 'academic_sessions', sessionsRes.value.error));
        } else {
          mappedSessions = ((sessionsRes.value.data ?? []) as SessionRow[]).map((s) => ({
            id: s.id,
            session_name: s.session_name,
            is_active: Boolean(s.is_active),
            created_at: s.created_at ?? undefined,
          }));
        }
      } else {
        errors.push('Academic Sessions: Unexpected fetch failure.');
      }

      const sessionNameById = new Map<string, string>(
        mappedSessions.map((s) => [s.id, s.session_name])
      );

      // Parse academic_terms
      let mappedTerms: AcademicTerm[] = [];
      if (termsRes.status === 'fulfilled') {
        if (termsRes.value.error) {
          errors.push(formatTableLoadError('Academic Terms', 'academic_terms', termsRes.value.error));
        } else {
          mappedTerms = ((termsRes.value.data ?? []) as TermRow[]).map((t) => ({
            id: t.id,
            session_id: t.session_id,
            session_name: sessionNameById.get(t.session_id) || 'Unknown Session',
            semester_name: t.semester_name,
            is_active: Boolean(t.is_active),
            registration_deadline: t.registration_deadline ?? null,
            created_at: t.created_at ?? undefined,
          }));
        }
      } else {
        errors.push('Academic Terms: Unexpected fetch failure.');
      }

      // Parse courses
      let mappedCourses: Course[] = [];
      if (coursesRes.status === 'fulfilled') {
        if (coursesRes.value.error) {
          errors.push(formatTableLoadError('Courses', 'courses', coursesRes.value.error));
        } else {
          mappedCourses = ((coursesRes.value.data ?? []) as CourseRow[]).map((c) => {
            const rawType = (c.course_type ?? c.status ?? 'core').trim();
            if (rawType === 'Core' || rawType === 'Elective') {
              courseTypeCaseRef.current = 'title';
            }
            const normalizedType: CourseStatus =
              rawType.toLowerCase() === 'elective' ? 'elective' : 'core';

            return {
              id: c.id,
              code: (c.course_code ?? c.code ?? '').trim(),
              title: (c.course_title ?? c.title ?? '').trim(),
              credit_unit: Number(c.credit_unit),
              level: c.level,
              semester: c.semester,
              status: normalizedType,
              description: c.description?.trim() || undefined,
              department: c.department?.trim() || 'Computer Science',
              is_active: c.is_active ?? true,
            };
          });
        }
      } else {
        errors.push('Courses: Unexpected fetch failure.');
      }

      // Parse profiles
      let mappedProfiles: UserProfile[] = [user];
      const profileRows: ProfileRow[] | null =
        user.role === 'admin'
          ? adminProfilesResult?.data ?? null
          : profilesRes.status === 'fulfilled' && !profilesRes.value.error
            ? ((profilesRes.value.data ?? []) as ProfileRow[])
            : null;
      const profileLoadError =
        user.role === 'admin'
          ? adminProfilesResult?.error
          : profilesRes.status === 'fulfilled'
            ? profilesRes.value.error
            : { message: 'Unexpected fetch failure.' };

      if (profileLoadError) {
        errors.push(formatTableLoadError('User Profiles', 'profiles', profileLoadError));
      } else if (profileRows) {
        const parsed = profileRows
          .map((r) => {
            const rRole = normalizeUserRole(r.role);
            if (!rRole) return null;
            return mapProfileRow(
              r,
              rRole,
              r.id === user.id ? session?.user?.user_metadata : undefined
            );
          })
          .filter((p): p is UserProfile => p !== null);

        if (parsed.length > 0) {
          mappedProfiles = parsed;
        }
      }

      const courseById = new Map<string, Course>(mappedCourses.map((c) => [c.id, c]));
      const profileById = new Map<string, UserProfile>(mappedProfiles.map((p) => [p.id, p]));
      const termById = new Map<string, AcademicTerm>(mappedTerms.map((t) => [t.id, t]));

      // Parse course_assignments
      let mappedAssignments: CourseAssignment[] = [];
      if (assignmentsRes.status === 'fulfilled') {
        if (assignmentsRes.value.error) {
          errors.push(formatTableLoadError('Course Allocations', 'course_assignments', assignmentsRes.value.error));
        } else {
          mappedAssignments = ((assignmentsRes.value.data ?? []) as AssignmentRow[]).map((a) => {
            const c = courseById.get(a.course_id);
            const l = profileById.get(a.lecturer_id);
            const t = termById.get(a.term_id);
            return {
              id: a.id,
              term_id: a.term_id,
              course_id: a.course_id,
              course_code: c?.code || 'N/A',
              course_title: c?.title || 'Departmental Course',
              credit_unit: c?.credit_unit ?? 0,
              lecturer_id: a.lecturer_id,
              lecturer_name: l?.full_name || 'Assigned Lecturer',
              lecturer_email: l?.email || '',
              session: t?.session_name || '—',
              semester: t?.semester_name || 'First Semester',
            };
          });
        }
      } else {
        errors.push('Course Allocations: Unexpected fetch failure.');
      }

      // Parse course_registrations
      let mappedRegistrations: CourseRegistration[] = [];
      if (registrationsRes.status === 'fulfilled') {
        if (registrationsRes.value.error) {
          errors.push(formatTableLoadError('Course Registrations', 'course_registrations', registrationsRes.value.error));
        } else {
          mappedRegistrations = ((registrationsRes.value.data ?? []) as RegistrationRow[]).map(
            (r) => {
              const c = courseById.get(r.course_id);
              const s = profileById.get(r.student_id);
              const t = termById.get(r.term_id);
              return {
                id: r.id,
                term_id: r.term_id,
                student_id: r.student_id,
                student_name: s?.full_name || (r.student_id === user.id ? user.full_name : 'Student'),
                matric_no: s?.matric_no || (r.student_id === user.id ? user.matric_no || '—' : '—'),
                level: s?.level || (r.student_id === user.id ? user.level || '—' : '—'),
                course_id: r.course_id,
                course_code: c?.code || 'N/A',
                course_title: c?.title || 'Departmental Course',
                credit_unit: c?.credit_unit ?? 0,
                semester: t?.semester_name || c?.semester || 'First Semester',
                session: t?.session_name || '—',
                status: r.status,
                registered_at: formatTimestamp(r.registered_at),
              };
            }
          );
        }
      } else {
        errors.push('Course Registrations: Unexpected fetch failure.');
      }

      if (!isMountedRef.current) return;
      setSessions(mappedSessions);
      setTerms(mappedTerms);
      setCourses(mappedCourses);
      setUsers(mappedProfiles);
      setAssignments(mappedAssignments);
      setRegistrations(mappedRegistrations);
      setDataErrors(errors);
    } finally {
      if (isMountedRef.current) {
        setIsDataLoading(false);
      }
    }
  }, []);

  const refreshPortalData = useCallback(async () => {
    if (!currentUser) return;
    await loadPortalData(currentUser, authSession);
  }, [currentUser, authSession, loadPortalData]);

  // Restore persisted session on mount and listen for auth state changes
  useEffect(() => {
    isMountedRef.current = true;
    const client = supabase;

    if (!isSupabaseConfigured || !client) {
      setIsAuthLoading(false);
      return () => {
        isMountedRef.current = false;
      };
    }

    const resolveSessionAndProfile = async (session: Session | null) => {
      if (!isMountedRef.current) return;

      if (!session?.user) {
        setAuthSession(null);
        setCurrentUser(null);
        setUsers([]);
        setCourses([]);
        setAssignments([]);
        setRegistrations([]);
        setSessions([]);
        setTerms([]);
        setIsAuthLoading(false);
        return;
      }

      setAuthSession(session);
      const { profile, error } = await fetchUserProfile(
        session.user.id,
        session.user.user_metadata
      );

      if (!isMountedRef.current) return;

      if (profile) {
        setCurrentUser(profile);
        setAuthError(null);
        setIsAuthLoading(false);
        if (isProfileApprovedAndActive(profile)) {
          void loadPortalData(profile, session);
        } else {
          setUsers([]);
          setCourses([]);
          setAssignments([]);
          setRegistrations([]);
          setSessions([]);
          setTerms([]);
          setDataErrors([]);
        }
      } else {
        setCurrentUser(null);
        setAuthError(error ?? 'Unable to verify your user profile.');
        await client.auth.signOut().catch(() => undefined);
        if (isMountedRef.current) {
          setAuthSession(null);
          setIsAuthLoading(false);
        }
      }
    };

    client.auth.getSession().then(({ data, error }) => {
      if (!isMountedRef.current) return;
      if (error) {
        setAuthError(`Session check failed: ${error.message}`);
        setAuthSession(null);
        setCurrentUser(null);
        setIsAuthLoading(false);
        return;
      }
      void resolveSessionAndProfile(data.session ?? null);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (!isMountedRef.current) return;

      if (isManualLoginInProgressRef.current && event === 'SIGNED_IN') {
        setAuthSession(session ?? null);
        return;
      }

      if (isProfileUpdateInProgressRef.current && event === 'USER_UPDATED') {
        if (session) {
          setAuthSession(session);
        }
        return;
      }

      if (event === 'SIGNED_OUT') {
        setAuthSession(null);
        setCurrentUser(null);
        setUsers([]);
        setCourses([]);
        setAssignments([]);
        setRegistrations([]);
        setSessions([]);
        setTerms([]);
        setIsAuthLoading(false);
        return;
      }

      if (event === 'TOKEN_REFRESHED' && session?.user) {
        setAuthSession(session);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        window.setTimeout(() => {
          if (
            isMountedRef.current &&
            !isManualLoginInProgressRef.current &&
            !isProfileUpdateInProgressRef.current
          ) {
            void resolveSessionAndProfile(session ?? null);
          }
        }, 0);
      }
    });

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [fetchUserProfile, loadPortalData]);

  const login = async (email: string, password: string): Promise<LoginResult> => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      return {
        success: false,
        error: 'Authentication service is not configured. Contact your administrator.',
      };
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      return {
        success: false,
        error: 'Please enter both your email address and password.',
      };
    }

    setAuthError(null);
    isManualLoginInProgressRef.current = true;

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const friendly = formatAuthErrorMessage(error.message);
        setAuthError(friendly);
        return { success: false, error: friendly };
      }

      if (!data.user || !data.session) {
        const msg = 'Authentication succeeded, but no active session was returned.';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      const { profile, error: profileError } = await fetchUserProfile(
        data.user.id,
        data.user.user_metadata
      );

      if (!profile) {
        const msg = profileError || 'Unable to load your departmental profile.';
        setAuthError(msg);
        setCurrentUser(null);
        setAuthSession(null);
        await client.auth.signOut().catch(() => undefined);
        return { success: false, error: msg };
      }

      setAuthSession(data.session);
      setCurrentUser(profile);
      setAuthError(null);
      if (isProfileApprovedAndActive(profile)) {
        void loadPortalData(profile, data.session);
      } else {
        setUsers([]);
        setCourses([]);
        setAssignments([]);
        setRegistrations([]);
        setSessions([]);
        setTerms([]);
        setDataErrors([]);
      }
      return { success: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected error during sign-in.';
      setAuthError(msg);
      return { success: false, error: msg };
    } finally {
      isManualLoginInProgressRef.current = false;
    }
  };

  const registerAccount = async (
    input: SelfRegistrationInput
  ): Promise<ActionResult<{ requiresEmailConfirmation: boolean }>> => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      return {
        success: false,
        message: 'Authentication service is not configured. Contact your administrator.',
      };
    }

    // Strict public role restriction: only student or lecturer allowed
    if (input.role !== 'student' && input.role !== 'lecturer') {
      return {
        success: false,
        message: 'Public registration is restricted to Student and Lecturer accounts only.',
      };
    }

    const cleanName = input.full_name.trim();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanDepartment = input.department.trim();
    const cleanMatricNo =
      input.role === 'student' ? (input.matric_no || '').trim().toUpperCase() : undefined;
    const cleanStaffId =
      input.role === 'lecturer' ? (input.staff_id || '').trim().toUpperCase() : undefined;
    const cleanLevel = input.role === 'student' ? input.level : undefined;

    if (cleanName.length < 2) {
      return { success: false, message: 'Full name must be at least 2 characters long.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, message: 'Please enter a valid departmental email address.' };
    }
    if (cleanDepartment.length < 2) {
      return { success: false, message: 'Please specify your academic department.' };
    }
    if (input.role === 'student') {
      if (!cleanMatricNo || cleanMatricNo.length < 3) {
        return {
          success: false,
          message: 'Matriculation number is required for student registration.',
        };
      }
      if (!cleanLevel || !['100', '200', '300', '400', '500'].includes(cleanLevel)) {
        return {
          success: false,
          message: 'Please select a valid academic level (100 to 500).',
        };
      }
    } else if (!cleanStaffId || cleanStaffId.length < 3) {
      return {
        success: false,
        message: 'Staff ID is required for lecturer registration.',
      };
    }

    if (input.password.length < 8) {
      return {
        success: false,
        message: 'Password must be at least 8 characters long.',
      };
    }
    if (input.password !== input.confirm_password) {
      return {
        success: false,
        message: 'Password and confirm password do not match.',
      };
    }

    setAuthError(null);
    isManualLoginInProgressRef.current = true;

    try {
      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password: input.password,
        options: {
          data: {
            full_name: cleanName,
            requested_role: input.role,
            department: cleanDepartment,
            matric_no: cleanMatricNo ?? null,
            staff_id: cleanStaffId ?? null,
            level: cleanLevel ?? null,
            signup_source: 'self_registration',
            approval_status: 'pending',
          },
        },
      });

      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes('already registered') || lower.includes('user already exists')) {
          return {
            success: false,
            message: 'An account with this email address already exists. Please sign in instead.',
          };
        }
        if (
          lower.includes('duplicate key') ||
          lower.includes('matric_no') ||
          lower.includes('staff_id') ||
          lower.includes('database error saving new user')
        ) {
          return {
            success: false,
            message:
              'Registration could not be completed. That email, matriculation number, or staff ID may already be registered.',
          };
        }
        return { success: false, message: formatAuthErrorMessage(error.message) };
      }

      // Supabase returns empty identities array when email already exists and confirmation is enabled
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          success: false,
          message: 'An account with this email address already exists. Please sign in instead.',
        };
      }

      if (data.session && data.user) {
        const { profile } = await fetchUserProfile(data.user.id, data.user.user_metadata);

        // Self-registrations are always pending until an Admin reviews them,
        // even when public.profiles has an approved default.
        const pendingProfile: UserProfile = profile
          ? {
              ...profile,
              role: profile.role === 'admin' ? input.role : profile.role,
              approval_status: 'pending',
              is_active: false,
              department: profile.department || cleanDepartment,
              matric_no: input.role === 'student' ? (profile.matric_no || cleanMatricNo) : undefined,
              staff_id: input.role === 'lecturer' ? (profile.staff_id || cleanStaffId) : undefined,
              level: input.role === 'student' ? (profile.level || cleanLevel) : undefined,
            }
          : {
              id: data.user.id,
              email: cleanEmail,
              full_name: cleanName,
              role: input.role,
              approval_status: 'pending',
              department: cleanDepartment,
              matric_no: cleanMatricNo,
              staff_id: cleanStaffId,
              level: cleanLevel,
              is_active: false,
            };

        setAuthSession(data.session);
        setCurrentUser(pendingProfile);
        setUsers([]);
        setCourses([]);
        setAssignments([]);
        setRegistrations([]);
        setSessions([]);
        setTerms([]);
        setDataErrors([]);

        return {
          success: true,
          message:
            'Your account application has been submitted and is pending Admin approval.',
          data: { requiresEmailConfirmation: false },
        };
      }

      return {
        success: true,
        message:
          'Account registration submitted! Please verify your email if prompted; an Administrator must approve your account before you can access the portal.',
        data: { requiresEmailConfirmation: true },
      };
    } catch (err) {
      return {
        success: false,
        message:
          err instanceof Error ? err.message : 'Unexpected error while creating your account.',
      };
    } finally {
      isManualLoginInProgressRef.current = false;
    }
  };

  const refreshCurrentUserStatus = async (): Promise<ActionResult<UserProfile>> => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      return { success: false, message: 'Authentication service is unavailable.' };
    }

    const { data: sessionData, error: sessionErr } = await client.auth.getSession();
    const activeSession = sessionData?.session ?? authSession;
    if (sessionErr || !activeSession?.user) {
      return { success: false, message: 'Your session has expired. Please sign in again.' };
    }

    const { profile, error } = await fetchUserProfile(
      activeSession.user.id,
      activeSession.user.user_metadata
    );

    if (!profile) {
      return {
        success: false,
        message: error || 'Unable to verify your approval status at the moment.',
      };
    }

    setAuthSession(activeSession);
    setCurrentUser(profile);

    if (isProfileApprovedAndActive(profile)) {
      await loadPortalData(profile, activeSession);
      return {
        success: true,
        message: 'Your account has been approved! Opening your portal...',
        data: profile,
      };
    }

    if (profile.approval_status === 'rejected') {
      return {
        success: false,
        message: profile.rejection_reason
          ? `Your application was declined: ${profile.rejection_reason}`
          : 'Your account application was declined by an Administrator.',
        data: profile,
      };
    }

    return {
      success: false,
      message: 'Your account is still awaiting Administrator approval.',
      data: profile,
    };
  };

  const logout = async (): Promise<void> => {
    setCurrentUser(null);
    setAuthSession(null);
    setAuthError(null);
    setUsers([]);
    setCourses([]);
    setAssignments([]);
    setRegistrations([]);
    setSessions([]);
    setTerms([]);
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  const updateUserProfile = async (updates: ProfileUpdateInput): Promise<ActionResult> => {
    const client = supabase;
    if (!isSupabaseConfigured || !client || !currentUser) {
      return {
        success: false,
        message: 'You must be signed in with an active session to update your profile.',
      };
    }

    const { data: sessionData, error: sessionErr } = await client.auth.getSession();
    const activeAuthUser = sessionData?.session?.user ?? authSession?.user ?? null;

    if (sessionErr || !activeAuthUser?.id) {
      return {
        success: false,
        message: 'Your authentication session has expired. Please sign in again.',
      };
    }

    if (activeAuthUser.id !== currentUser.id) {
      return {
        success: false,
        message: 'Session mismatch detected. Only your own profile can be updated.',
      };
    }

    const trimmedName = updates.full_name.trim();
    const trimmedEmail = updates.email.trim().toLowerCase();
    const trimmedPhone = (updates.phone ?? '').trim();
    const rawAvatar = (updates.avatar_url ?? '').trim();

    if (trimmedName.length < 2) {
      return { success: false, message: 'Display name must be at least 2 characters long.' };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { success: false, message: 'Please enter a valid contact email address.' };
    }

    if (trimmedPhone.length > 30) {
      return { success: false, message: 'Phone number must be 30 characters or fewer.' };
    }

    let validAvatarUrl: string | undefined;
    if (rawAvatar) {
      validAvatarUrl = sanitizeAvatarUrl(rawAvatar);
      if (!validAvatarUrl) {
        return {
          success: false,
          message: 'Profile picture must be a valid http:// or https:// image URL.',
        };
      }
    }

    isProfileUpdateInProgressRef.current = true;
    try {
      // Build update payload strictly from non-privileged editable columns verified in public.profiles
      const knownCols = profileColumnsRef.current;
      const profilePayload: Record<string, unknown> = {
        full_name: trimmedName,
      };
      if (knownCols.size === 0 || knownCols.has('email')) {
        profilePayload.email = trimmedEmail;
      }
      if (knownCols.has('phone')) {
        profilePayload.phone = trimmedPhone || null;
      }
      if (knownCols.has('avatar_url')) {
        profilePayload.avatar_url = validAvatarUrl || null;
      }

      const { data: updatedProfileRow, error: profileUpdateError } = await client
        .from('profiles')
        .update(profilePayload)
        .eq('id', activeAuthUser.id)
        .select('*')
        .maybeSingle();

      if (profileUpdateError) {
        if (profileUpdateError.code === '23505') {
          return {
            success: false,
            message: 'That contact email is already assigned to another profile.',
          };
        }
        if (profileUpdateError.code === '42501') {
          return {
            success: false,
            message:
              'Permission denied while updating your profile in public.profiles (42501). Verify your UPDATE RLS policy and GRANT UPDATE.',
          };
        }
        return {
          success: false,
          message: `Failed to update profile: ${profileUpdateError.message}`,
        };
      }

      if (!updatedProfileRow) {
        return {
          success: false,
          message:
            'Your profile update did not modify any rows in public.profiles. Check that an UPDATE RLS policy permits active users to update their own row (id = auth.uid()).',
        };
      }

      const typedRow = updatedProfileRow as ProfileRow;
      const normalizedRole = normalizeUserRole(typedRow.role) ?? currentUser.role;

      const existingMeta = activeAuthUser.user_metadata ?? {};
      const nextPhoneMeta = trimmedPhone || null;
      const nextAvatarMeta = validAvatarUrl || null;
      const metadataChanged =
        existingMeta.full_name !== trimmedName ||
        (existingMeta.phone ?? null) !== nextPhoneMeta ||
        (existingMeta.avatar_url ?? null) !== nextAvatarMeta;

      let latestMetadata: Record<string, unknown> = {
        ...existingMeta,
        full_name: trimmedName,
        phone: nextPhoneMeta,
        avatar_url: nextAvatarMeta,
      };
      let authMetaWarning: string | null = null;

      if (metadataChanged) {
        try {
          const { data: authUpdateData, error: authMetaError } = await client.auth.updateUser({
            data: {
              full_name: trimmedName,
              phone: nextPhoneMeta,
              avatar_url: nextAvatarMeta,
            },
          });
          if (authMetaError) {
            authMetaWarning = authMetaError.message;
          } else if (authUpdateData?.user?.user_metadata) {
            latestMetadata = authUpdateData.user.user_metadata;
          }
        } catch (metaErr) {
          authMetaWarning =
            metaErr instanceof Error ? metaErr.message : 'Unable to sync optional auth metadata.';
        }
      }

      const mapped = mapProfileRow(typedRow, normalizedRole, latestMetadata);
      setCurrentUser(mapped);
      setUsers((prev) => prev.map((u) => (u.id === mapped.id ? mapped : u)));

      if (authMetaWarning) {
        return {
          success: false,
          message: `Saved name and email to public.profiles, but optional phone/avatar sync failed: ${authMetaWarning}`,
        };
      }

      return {
        success: true,
        message: 'Your profile has been updated and saved.',
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Unexpected error while updating profile.',
      };
    } finally {
      window.setTimeout(() => {
        isProfileUpdateInProgressRef.current = false;
      }, 150);
    }
  };

  const createUserAccount = async (
    _input: CreateUserAccountInput
  ): Promise<ActionResult<UserProfile>> => {
    return {
      success: false,
      message: 'New user account creation is currently paused for this stage.',
    };
  };

  const updateUserAccount = async (
    userId: string,
    input: UpdateUserAccountInput
  ): Promise<ActionResult<UserProfile>> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can update departmental profiles.' };
    }

    if (currentUser.id === userId && (!input.is_active || input.role !== 'admin')) {
      return {
        success: false,
        message: 'You cannot deactivate or remove Admin privileges from your own active account.',
      };
    }

    const trimmedName = input.full_name.trim();
    const trimmedEmail = input.email.trim().toLowerCase();
    if (trimmedName.length < 2) {
      return { success: false, message: 'Full name must be at least 2 characters long.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { success: false, message: 'Please provide a valid email address.' };
    }

    const payload: Record<string, unknown> = {
      full_name: trimmedName,
      email: trimmedEmail,
      role: input.role,
      matric_no: input.role === 'student' ? (input.matric_no || '').trim().toUpperCase() || null : null,
      staff_id: input.role !== 'student' ? (input.staff_id || '').trim().toUpperCase() || null : null,
      level: input.role === 'student' ? input.level || '100' : null,
      is_active: input.is_active,
    };

    if (profileColumnsRef.current.has('approval_status') && input.is_active) {
      payload.approval_status = 'approved';
      payload.rejection_reason = null;
    }

    const { data, error } = await client
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        return {
          success: false,
          message: 'Duplicate email, matriculation number, or staff ID already exists.',
        };
      }
      if (error.code === '42501') {
        return {
          success: false,
          message:
            'Permission denied (42501): Verify Admin UPDATE RLS policy and GRANT UPDATE on public.profiles.',
        };
      }
      return { success: false, message: `Failed to update user profile: ${error.message}` };
    }

    if (!data) {
      return {
        success: false,
        message: 'Profile update did not affect any row. Verify Admin UPDATE RLS policy on public.profiles.',
      };
    }

    const row = data as ProfileRow;
    const role = normalizeUserRole(row.role) ?? input.role;
    const mapped = mapProfileRow(row, role);
    setUsers((prev) => prev.map((u) => (u.id === mapped.id ? mapped : u)));
    if (currentUser.id === mapped.id) {
      setCurrentUser(mapped);
    }

    return {
      success: true,
      message: `Updated profile for ${mapped.full_name}.`,
      data: mapped,
    };
  };

  const reviewAccountApplication = async (
    userId: string,
    decision: 'approved' | 'rejected',
    rejectionReason?: string
  ): Promise<ActionResult<UserProfile>> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin' || currentUser.is_active === false) {
      return {
        success: false,
        message: 'Only active Admins can approve or reject account applications.',
      };
    }

    if (userId === currentUser.id) {
      return {
        success: false,
        message: 'You cannot change the approval status of your own Admin account.',
      };
    }

    const target = users.find((u) => u.id === userId);
    if (target?.role === 'admin') {
      return {
        success: false,
        message: 'Administrator accounts cannot be reviewed through public application workflow.',
      };
    }

    const trimmedReason = (rejectionReason ?? '').trim();

    try {
      const result = await adminApiFetch<{ user?: ProfileRow; message?: string }>(
        `/api/admin/users/${encodeURIComponent(userId)}/review`,
        authSession,
        {
          method: 'POST',
          body: JSON.stringify({ decision, reason: trimmedReason || undefined }),
        }
      );

      const row = result.user as ProfileRow | undefined;
      const role =
        normalizeUserRole(row?.role) ?? normalizeUserRole(target?.role) ?? target?.role ?? 'student';
      const mapped = row
        ? mapProfileRow(row, role)
        : {
            ...(target as UserProfile),
            approval_status: decision,
            is_active: decision === 'approved',
            rejection_reason: decision === 'rejected' ? trimmedReason || undefined : undefined,
            reviewed_at: new Date().toISOString(),
          };

      setUsers((prev) => prev.map((u) => (u.id === mapped.id ? mapped : u)));

      return {
        success: true,
        message:
          result.message ||
          (decision === 'approved'
            ? `${mapped.full_name} has been approved and granted ${mapped.role} portal access.`
            : `${mapped.full_name}'s application has been marked as rejected.`),
        data: mapped,
      };
    } catch (err) {
      return {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : `Failed to ${decision === 'approved' ? 'approve' : 'reject'} application.`,
      };
    }
  };

  const registerCoursesForCurrentStudent = async (courseIds: string[]): Promise<ActionResult> => {
    const client = supabase;
    if (!client || !currentUser || currentUser.role !== 'student') {
      return { success: false, message: 'Only signed-in students can register courses.' };
    }
    if (!activeTerm) {
      return {
        success: false,
        message: 'No active academic term is currently open for registration.',
      };
    }

    if (activeTerm.registration_deadline) {
      const today = new Date().toISOString().slice(0, 10);
      if (today > activeTerm.registration_deadline) {
        return {
          success: false,
          message: `Registration closed on ${activeTerm.registration_deadline}.`,
        };
      }
    }

    const selectedCourses = courses.filter(
      (c) => courseIds.includes(c.id) && c.is_active !== false
    );
    if (selectedCourses.length === 0) {
      return { success: false, message: 'Please select at least one valid active course.' };
    }

    const existingForTerm = registrations.filter(
      (r) => r.student_id === currentUser.id && r.term_id === activeTerm.id
    );
    const activeExisting = existingForTerm.filter((r) => r.status !== 'Rejected');
    const existingCourseIds = new Set(activeExisting.map((r) => r.course_id));
    const currentUnits = activeExisting.reduce((sum, r) => sum + r.credit_unit, 0);

    const coursesToInsert = selectedCourses.filter((c) => !existingCourseIds.has(c.id));
    if (coursesToInsert.length === 0) {
      return {
        success: false,
        message:
          'Selected courses are already registered or awaiting approval for this term. Rejected courses can be selected again.',
      };
    }

    const addedUnits = coursesToInsert.reduce((sum, c) => sum + c.credit_unit, 0);
    const totalUnits = currentUnits + addedUnits;
    if (totalUnits > 24) {
      return {
        success: false,
        message: `Maximum credit load exceeded (${totalUnits} / 24 units allowed).`,
      };
    }
    if (totalUnits < 15) {
      return {
        success: false,
        message: `A minimum of 15 credit units is required (currently ${totalUnits} units).`,
      };
    }

    const rowsToInsert = coursesToInsert.map((course) => ({
      student_id: currentUser.id,
      course_id: course.id,
      term_id: activeTerm.id,
      status: 'Pending',
    }));

    const { error } = await client.from('course_registrations').insert(rowsToInsert);
    if (error) {
      return { success: false, message: `Registration failed: ${error.message}` };
    }

    await refreshPortalData();
    return {
      success: true,
      message: `Successfully submitted ${coursesToInsert.length} course(s) for departmental approval.`,
    };
  };

  const dropCourseRegistration = async (registrationId: string): Promise<ActionResult> => {
    const client = supabase;
    if (!client || !currentUser) {
      return { success: false, message: 'Active authentication required.' };
    }

    const { error } = await client
      .from('course_registrations')
      .delete()
      .eq('id', registrationId);

    if (error) {
      return { success: false, message: `Unable to drop course: ${error.message}` };
    }

    setRegistrations((prev) => prev.filter((r) => r.id !== registrationId));
    return { success: true, message: 'Course registration dropped successfully.' };
  };

  const formatCourseTypeValue = (status: CourseStatus, useTitleCase = courseTypeCaseRef.current === 'title') => {
    if (useTitleCase) {
      return status === 'elective' ? 'Elective' : 'Core';
    }
    return status;
  };

  const addNewCourse = async (courseData: CourseMutationInput): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin' || currentUser.is_active === false) {
      return { success: false, message: 'Only active Admins can create courses.' };
    }

    const cleanCode = courseData.code.toUpperCase().trim().replace(/\s+/g, ' ');
    const cleanTitle = courseData.title.trim();
    const cleanDepartment = courseData.department?.trim() || 'Computer Science';
    const creditUnit = Number(courseData.credit_unit);

    if (cleanCode.length < 3 || cleanTitle.length < 3) {
      return {
        success: false,
        message: 'Course code and course title must each be at least 3 characters long.',
      };
    }

    if (!Number.isInteger(creditUnit) || creditUnit < 1 || creditUnit > 6) {
      return {
        success: false,
        message: 'Credit units must be a whole number between 1 and 6.',
      };
    }

    const duplicateExists = courses.some(
      (c) => c.code.toUpperCase().trim().replace(/\s+/g, ' ') === cleanCode
    );
    if (duplicateExists) {
      return {
        success: false,
        message: `Course code "${cleanCode}" already exists in the course directory.`,
      };
    }

    const payload: Record<string, unknown> = {
      course_code: cleanCode,
      course_title: cleanTitle,
      credit_unit: creditUnit,
      level: courseData.level,
      semester: courseData.semester,
      course_type: formatCourseTypeValue(courseData.status),
      department: cleanDepartment,
      is_active: courseData.is_active ?? true,
    };

    let { data, error } = await client
      .from('courses')
      .insert(payload)
      .select('id, course_code')
      .single();

    if (error && error.code === '23514') {
      const toggledCase = courseTypeCaseRef.current === 'title' ? 'lower' : 'title';
      payload.course_type = formatCourseTypeValue(courseData.status, toggledCase === 'title');
      const retry = await client
        .from('courses')
        .insert(payload)
        .select('id, course_code')
        .single();
      data = retry.data;
      error = retry.error;
      if (!error) {
        courseTypeCaseRef.current = toggledCase;
      }
    }

    if (error) {
      if (error.code === '23505') {
        return { success: false, message: `Course code "${cleanCode}" already exists.` };
      }
      if (error.code === '42501') {
        return {
          success: false,
          message:
            'Permission denied (42501): Only active Admins with INSERT privileges and RLS policy on public.courses can add courses.',
        };
      }
      return { success: false, message: `Failed to add course: ${error.message}` };
    }

    if (!data) {
      return {
        success: false,
        message: 'Course insertion did not return a saved record. Check RLS policies on public.courses.',
      };
    }

    await refreshPortalData();
    return { success: true, message: `Course ${cleanCode} added successfully.` };
  };

  const updateCourse = async (
    courseId: string,
    updates: CourseMutationInput
  ): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin' || currentUser.is_active === false) {
      return { success: false, message: 'Only active Admins can edit courses.' };
    }

    const cleanCode = updates.code.toUpperCase().trim().replace(/\s+/g, ' ');
    const cleanTitle = updates.title.trim();
    const cleanDepartment = updates.department?.trim() || 'Computer Science';
    const creditUnit = Number(updates.credit_unit);

    if (cleanCode.length < 3 || cleanTitle.length < 3) {
      return {
        success: false,
        message: 'Course code and course title must each be at least 3 characters long.',
      };
    }

    if (!Number.isInteger(creditUnit) || creditUnit < 1 || creditUnit > 6) {
      return {
        success: false,
        message: 'Credit units must be a whole number between 1 and 6.',
      };
    }

    const duplicateExists = courses.some(
      (c) => c.id !== courseId && c.code.toUpperCase().trim().replace(/\s+/g, ' ') === cleanCode
    );
    if (duplicateExists) {
      return {
        success: false,
        message: `Course code "${cleanCode}" already exists in the course directory.`,
      };
    }

    const payload: Record<string, unknown> = {
      course_code: cleanCode,
      course_title: cleanTitle,
      credit_unit: creditUnit,
      level: updates.level,
      semester: updates.semester,
      course_type: formatCourseTypeValue(updates.status),
      department: cleanDepartment,
      is_active: updates.is_active ?? true,
    };

    let { data, error } = await client
      .from('courses')
      .update(payload)
      .eq('id', courseId)
      .select('id')
      .maybeSingle();

    if (error && error.code === '23514') {
      const toggledCase = courseTypeCaseRef.current === 'title' ? 'lower' : 'title';
      payload.course_type = formatCourseTypeValue(updates.status, toggledCase === 'title');
      const retry = await client
        .from('courses')
        .update(payload)
        .eq('id', courseId)
        .select('id')
        .maybeSingle();
      data = retry.data;
      error = retry.error;
      if (!error) {
        courseTypeCaseRef.current = toggledCase;
      }
    }

    if (error) {
      if (error.code === '23505') {
        return { success: false, message: `Course code "${cleanCode}" already exists.` };
      }
      if (error.code === '42501') {
        return {
          success: false,
          message:
            'Permission denied (42501): Only active Admins with UPDATE privileges and RLS policy on public.courses can edit courses.',
        };
      }
      return { success: false, message: `Failed to update course: ${error.message}` };
    }

    if (!data) {
      return { success: false, message: 'Course not found or update denied by RLS.' };
    }

    await refreshPortalData();
    return { success: true, message: `Course ${cleanCode} updated successfully.` };
  };

  const deleteCourse = async (courseId: string): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin' || currentUser.is_active === false) {
      return { success: false, message: 'Only active Admins can delete courses.' };
    }

    const { data, error } = await client
      .from('courses')
      .delete()
      .eq('id', courseId)
      .select('id');

    if (error) {
      // If referenced by existing registrations/assignments, deactivate instead
      if (error.code === '23503') {
        const { data: archivedRow, error: deactivateErr } = await client
          .from('courses')
          .update({ is_active: false })
          .eq('id', courseId)
          .select('id')
          .maybeSingle();
        if (!deactivateErr && archivedRow) {
          await refreshPortalData();
          return {
            success: true,
            message:
              'Course has existing enrollments/allocations and was deactivated (archived) instead of permanently deleted.',
          };
        }
      }
      if (error.code === '42501') {
        return {
          success: false,
          message:
            'Permission denied (42501): Only active Admins with DELETE privileges and RLS policy on public.courses can delete courses.',
        };
      }
      return { success: false, message: `Failed to delete course: ${error.message}` };
    }

    if (!data || data.length === 0) {
      return {
        success: false,
        message: 'Course could not be deleted (record not found or DELETE denied by RLS).',
      };
    }

    await refreshPortalData();
    return { success: true, message: 'Course removed successfully.' };
  };

  const assignCourseToLecturer = async (
    courseId: string,
    lecturerId: string,
    termId?: string
  ): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can allocate courses.' };
    }

    const targetTermId = termId || activeTerm?.id;
    if (!targetTermId) {
      return {
        success: false,
        message: 'No active academic term found. Activate a semester term before allocating courses.',
      };
    }

    // Check if an assignment already exists for (course_id, term_id)
    const existing = assignments.find(
      (a) => a.course_id === courseId && a.term_id === targetTermId
    );

    if (existing) {
      const { error } = await client
        .from('course_assignments')
        .update({
          lecturer_id: lecturerId,
          assigned_by: currentUser.id,
        })
        .eq('id', existing.id);

      if (error) {
        return { success: false, message: `Failed to reassign lecturer: ${error.message}` };
      }
    } else {
      const payload: Record<string, unknown> = {
        course_id: courseId,
        lecturer_id: lecturerId,
        term_id: targetTermId,
        assigned_by: currentUser.id,
      };
      let { error } = await client.from('course_assignments').insert(payload);
      if (error && isMissingColumnError(error)) {
        delete payload.assigned_by;
        const retry = await client.from('course_assignments').insert(payload);
        error = retry.error;
      }
      if (error) {
        return { success: false, message: `Failed to allocate course: ${error.message}` };
      }
    }

    await refreshPortalData();
    return { success: true, message: 'Lecturer course allocation saved.' };
  };

  const removeCourseAssignment = async (assignmentId: string): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can remove allocations.' };
    }

    const { error } = await client.from('course_assignments').delete().eq('id', assignmentId);
    if (error) {
      return { success: false, message: `Failed to remove allocation: ${error.message}` };
    }

    setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    return { success: true, message: 'Course allocation removed.' };
  };

  const reviewCourseRegistration = async (
    registrationId: string,
    status: 'Approved' | 'Rejected'
  ): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can approve or reject registrations.' };
    }

    const payload: Record<string, unknown> = {
      status,
      reviewed_by: currentUser.id,
    };

    let { error } = await client
      .from('course_registrations')
      .update(payload)
      .eq('id', registrationId);

    if (error && isMissingColumnError(error)) {
      delete payload.reviewed_by;
      const retry = await client
        .from('course_registrations')
        .update(payload)
        .eq('id', registrationId);
      error = retry.error;
    }

    if (error) {
      return { success: false, message: `Failed to update registration status: ${error.message}` };
    }

    await refreshPortalData();
    return { success: true, message: `Registration marked as ${status}.` };
  };

  const createAcademicSession = async (sessionName: string): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can create academic sessions.' };
    }

    const trimmed = sessionName.trim();
    if (!/^\d{4}\/\d{4}$/.test(trimmed)) {
      return {
        success: false,
        message: 'Academic session must follow YYYY/YYYY format (e.g. 2025/2026).',
      };
    }

    const { error } = await client.from('academic_sessions').insert({
      session_name: trimmed,
      is_active: false,
    });

    if (error) {
      if (error.code === '23505') {
        return { success: false, message: `Session ${trimmed} already exists.` };
      }
      return { success: false, message: `Failed to create session: ${error.message}` };
    }

    await refreshPortalData();
    return { success: true, message: `Academic session ${trimmed} created.` };
  };

  const createAcademicTerm = async (
    sessionId: string,
    semesterName: Semester,
    registrationDeadline?: string | null
  ): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can create academic terms.' };
    }

    const { error } = await client.from('academic_terms').insert({
      session_id: sessionId,
      semester_name: semesterName,
      is_active: false,
      registration_deadline: registrationDeadline || null,
    });

    if (error) {
      if (error.code === '23505') {
        return {
          success: false,
          message: `${semesterName} already exists for the selected academic session.`,
        };
      }
      return { success: false, message: `Failed to create academic term: ${error.message}` };
    }

    await refreshPortalData();
    return { success: true, message: `${semesterName} created successfully.` };
  };

  const updateAcademicTermDeadline = async (
    termId: string,
    registrationDeadline: string | null
  ): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can update term deadlines.' };
    }

    const { error } = await client
      .from('academic_terms')
      .update({ registration_deadline: registrationDeadline || null })
      .eq('id', termId);

    if (error) {
      return { success: false, message: `Failed to update deadline: ${error.message}` };
    }

    await refreshPortalData();
    return { success: true, message: 'Registration deadline updated.' };
  };

  const activateAcademicTerm = async (termId: string): Promise<ActionResult> => {
    const client = supabase;
    if (!client || currentUser?.role !== 'admin') {
      return { success: false, message: 'Only active Admins can activate academic terms.' };
    }

    const targetTerm = terms.find((t) => t.id === termId);
    if (!targetTerm) {
      return { success: false, message: 'Selected academic term could not be found.' };
    }

    // 1. Deactivate all active terms first (respects uq_one_active_term unique partial index)
    const { error: clearTermsErr } = await client
      .from('academic_terms')
      .update({ is_active: false })
      .eq('is_active', true);

    if (clearTermsErr) {
      return {
        success: false,
        message: `Failed to deactivate current term: ${clearTermsErr.message}`,
      };
    }

    // 2. Activate target term
    const { error: activateTermErr } = await client
      .from('academic_terms')
      .update({ is_active: true })
      .eq('id', termId);

    if (activateTermErr) {
      return {
        success: false,
        message: `Failed to activate term: ${activateTermErr.message}`,
      };
    }

    // 3. Synchronize parent academic_session active flag cleanly
    await client
      .from('academic_sessions')
      .update({ is_active: false })
      .eq('is_active', true)
      .neq('id', targetTerm.session_id);

    await client
      .from('academic_sessions')
      .update({ is_active: true })
      .eq('id', targetTerm.session_id);

    await refreshPortalData();
    return {
      success: true,
      message: `${targetTerm.session_name} • ${targetTerm.semester_name} is now the active academic term.`,
    };
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        authSession,
        isAuthLoading,
        authError,
        isDataLoading,
        dataErrors,
        users,
        courses,
        assignments,
        registrations,
        sessions,
        terms,
        activeTerm,
        currentSession,
        supabaseConfig: SUPABASE_CONFIG,
        login,
        registerAccount,
        refreshCurrentUserStatus,
        logout,
        clearAuthError,
        refreshPortalData,
        updateUserProfile,
        createUserAccount,
        updateUserAccount,
        reviewAccountApplication,
        registerCoursesForCurrentStudent,
        dropCourseRegistration,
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
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
