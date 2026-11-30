export type UserRole = 'admin' | 'lecturer' | 'student';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type AcademicLevel = '100' | '200' | '300' | '400' | '500';
export type CourseStatus = 'core' | 'elective';
export type Semester = 'First Semester' | 'Second Semester';
export type RegistrationStatus = 'Pending' | 'Approved' | 'Rejected';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  approval_status?: ApprovalStatus;
  rejection_reason?: string;
  reviewed_at?: string;
  matric_no?: string;
  staff_id?: string;
  department: string;
  level?: AcademicLevel;
  is_active?: boolean;
  phone?: string;
  avatar_url?: string;
  created_at?: string;
}

export interface SelfRegistrationInput {
  full_name: string;
  email: string;
  password: string;
  confirm_password: string;
  role: 'student' | 'lecturer';
  department: string;
  matric_no?: string;
  staff_id?: string;
  level?: AcademicLevel;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  credit_unit: number;
  level: AcademicLevel;
  semester: Semester;
  status: CourseStatus;
  description?: string;
  department: string;
  is_active?: boolean;
}

export interface AcademicSession {
  id: string;
  session_name: string; // e.g. "2025/2026"
  is_active: boolean;
  created_at?: string;
}

export interface AcademicTerm {
  id: string;
  session_id: string;
  session_name: string;
  semester_name: Semester;
  is_active: boolean;
  registration_deadline?: string | null;
  created_at?: string;
}

/**
 * Unified active session/term display shape used across navigation, dashboards, and registration slips.
 */
export interface ActiveTermSummary {
  id: string; // term id
  session_id: string;
  session_name: string;
  current_semester: Semester;
  is_active: boolean;
  registration_deadline?: string | null;
}

export interface CourseAssignment {
  id: string;
  term_id: string;
  course_id: string;
  course_code: string;
  course_title: string;
  credit_unit: number;
  lecturer_id: string;
  lecturer_name: string;
  lecturer_email: string;
  session: string;
  semester: Semester;
}

export interface CourseRegistration {
  id: string;
  term_id: string;
  student_id: string;
  student_name: string;
  matric_no: string;
  level: string;
  course_id: string;
  course_code: string;
  course_title: string;
  credit_unit: number;
  semester: Semester;
  session: string;
  status: RegistrationStatus;
  registered_at: string;
  reviewed_at?: string | null;
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  missingVars: string[];
  projectUrlProvided: boolean;
  anonKeyProvided: boolean;
}
