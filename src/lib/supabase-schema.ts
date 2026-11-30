/**
 * Supabase Architecture & PostgreSQL Database Schema Definition
 * 
 * This file outlines the exact relational schema designed for the 
 * Departmental Course Registration Management System.
 * In Stage 2, these tables and RLS (Row Level Security) policies
 * will be executed in your Supabase SQL Editor.
 */

export const SUPABASE_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  isConfigured: Boolean(
    import.meta.env.VITE_SUPABASE_URL && 
    import.meta.env.VITE_SUPABASE_ANON_KEY &&
    !import.meta.env.VITE_SUPABASE_URL.includes('your-project')
  ),
};

export const SUPABASE_SQL_SCHEMA = `-- ====================================================================
-- DEPARTMENTAL COURSE REGISTRATION MANAGEMENT SYSTEM (DCRMS)
-- Complete Supabase PostgreSQL Schema, Triggers & Row-Level Security
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- --------------------------------------------------------------------
-- 1. USER PROFILES & ROLES (Linked to Supabase auth.users)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'lecturer', 'student')),
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  matric_no TEXT UNIQUE,
  staff_id TEXT UNIQUE,
  department TEXT NOT NULL DEFAULT 'Computer Science',
  level TEXT CHECK (level IN ('100', '200', '300', '400', '500')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_role_identifiers CHECK (
    (role = 'student' AND staff_id IS NULL) OR
    (role IN ('lecturer', 'admin') AND matric_no IS NULL AND level IS NULL)
  )
);

-- --------------------------------------------------------------------
-- 2. ACADEMIC SESSIONS (e.g. '2025/2026')
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.academic_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_name TEXT UNIQUE NOT NULL CHECK (session_name ~ '^\\d{4}/\\d{4}$'),
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_session
  ON public.academic_sessions (is_active)
  WHERE is_active = true;

-- --------------------------------------------------------------------
-- 3. ACADEMIC TERMS / SEMESTERS (First & Second Semester per Session)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.academic_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.academic_sessions(id) ON DELETE RESTRICT,
  semester_name TEXT NOT NULL CHECK (semester_name IN ('First Semester', 'Second Semester')),
  is_active BOOLEAN NOT NULL DEFAULT false,
  registration_deadline DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, semester_name)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_term
  ON public.academic_terms (is_active)
  WHERE is_active = true;

-- --------------------------------------------------------------------
-- 4. COURSES (Departmental Curriculum)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code TEXT UNIQUE NOT NULL CHECK (char_length(trim(course_code)) >= 3),
  course_title TEXT NOT NULL CHECK (char_length(trim(course_title)) >= 3),
  credit_unit INTEGER NOT NULL CHECK (credit_unit BETWEEN 1 AND 6),
  level TEXT NOT NULL CHECK (level IN ('100', '200', '300', '400', '500')),
  semester TEXT NOT NULL CHECK (semester IN ('First Semester', 'Second Semester')),
  course_type TEXT NOT NULL CHECK (course_type IN ('core', 'elective', 'Core', 'Elective')),
  department TEXT NOT NULL DEFAULT 'Computer Science',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 5. LECTURER COURSE ASSIGNMENTS (Per Course & Academic Term)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.course_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  lecturer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  term_id UUID NOT NULL REFERENCES public.academic_terms(id) ON DELETE RESTRICT,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, term_id)
);

-- --------------------------------------------------------------------
-- 6. STUDENT COURSE REGISTRATIONS (Per Student, Course & Academic Term)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.course_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  term_id UUID NOT NULL REFERENCES public.academic_terms(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id, term_id)
);

-- --------------------------------------------------------------------
-- 6B. IDEMPOTENT REPAIR FOR EXISTING PROJECTS
-- Safely adds columns/grants that earlier versions of this schema omitted.
-- --------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.course_registrations
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_reviewed_by_fkey'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_reviewed_by_fkey
      FOREIGN KEY (reviewed_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

UPDATE public.profiles p
SET approval_status = 'pending',
    is_active = false
FROM auth.users u
WHERE u.id = p.id
  AND COALESCE(p.approval_status, 'approved') = 'approved'
  AND COALESCE(p.role, 'student') <> 'admin'
  AND COALESCE(u.raw_user_meta_data->>'signup_source', '') = 'self_registration'
  AND COALESCE(u.raw_user_meta_data->>'approval_status', '') <> 'approved';

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.academic_sessions,
  public.academic_terms,
  public.courses,
  public.course_assignments,
  public.course_registrations
TO service_role;

INSERT INTO public.academic_sessions (session_name, is_active)
SELECT '2026/2027', true
WHERE NOT EXISTS (SELECT 1 FROM public.academic_sessions WHERE is_active = true)
ON CONFLICT (session_name) DO UPDATE SET is_active = true;

INSERT INTO public.academic_terms (session_id, semester_name, is_active, registration_deadline)
SELECT s.id, 'First Semester', true, NULL
FROM public.academic_sessions s
WHERE s.is_active = true
  AND NOT EXISTS (SELECT 1 FROM public.academic_terms WHERE is_active = true)
ON CONFLICT (session_id, semester_name) DO UPDATE SET is_active = true;

-- --------------------------------------------------------------------
-- 7. INDEXES FOR QUERY PERFORMANCE
-- --------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role_active ON public.profiles(role, is_active);
CREATE INDEX IF NOT EXISTS idx_academic_terms_session ON public.academic_terms(session_id);
CREATE INDEX IF NOT EXISTS idx_courses_level_semester ON public.courses(level, semester);
CREATE INDEX IF NOT EXISTS idx_assignments_lecturer_term ON public.course_assignments(lecturer_id, term_id);
CREATE INDEX IF NOT EXISTS idx_assignments_course_term ON public.course_assignments(course_id, term_id);
CREATE INDEX IF NOT EXISTS idx_registrations_student_term ON public.course_registrations(student_id, term_id);
CREATE INDEX IF NOT EXISTS idx_registrations_course_term ON public.course_registrations(course_id, term_id);

-- --------------------------------------------------------------------
-- 8. HELPER FUNCTIONS & TRIGGERS
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sessions_updated_at ON public.academic_sessions;
CREATE TRIGGER trg_sessions_updated_at
  BEFORE UPDATE ON public.academic_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_terms_updated_at ON public.academic_terms;
CREATE TRIGGER trg_terms_updated_at
  BEFORE UPDATE ON public.academic_terms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_courses_updated_at ON public.courses;
CREATE TRIGGER trg_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
      AND COALESCE(approval_status, 'approved') = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND COALESCE(approval_status, 'approved') = 'approved'
  );
$$;

-- Automatically create a pending student/lecturer profile when a user self-registers
-- Never allows public self-registration as 'admin'
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_requested_role TEXT;
  v_role TEXT;
  v_department TEXT;
  v_matric_no TEXT;
  v_staff_id TEXT;
  v_level TEXT;
BEGIN
  v_requested_role := lower(trim(COALESCE(NEW.raw_user_meta_data->>'requested_role', 'student')));
  IF v_requested_role IN ('student', 'lecturer') THEN
    v_role := v_requested_role;
  ELSE
    v_role := 'student';
  END IF;

  v_department := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'department'), ''),
    'Computer Science'
  );

  IF v_role = 'student' THEN
    v_matric_no := NULLIF(upper(trim(COALESCE(NEW.raw_user_meta_data->>'matric_no', ''))), '');
    v_staff_id := NULL;
    v_level := CASE
      WHEN (NEW.raw_user_meta_data->>'level') IN ('100', '200', '300', '400', '500')
        THEN NEW.raw_user_meta_data->>'level'
      ELSE '100'
    END;
  ELSE
    v_matric_no := NULL;
    v_staff_id := NULLIF(upper(trim(COALESCE(NEW.raw_user_meta_data->>'staff_id', ''))), '');
    v_level := NULL;
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    approval_status,
    department,
    matric_no,
    staff_id,
    level,
    is_active
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
    v_role,
    'pending',
    v_department,
    v_matric_no,
    v_staff_id,
    v_level,
    false
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-admins from changing roles, approval status, active flag, or official IDs
CREATE OR REPLACE FUNCTION public.protect_profile_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.approval_status IS DISTINCT FROM OLD.approval_status
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
       OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.matric_no IS DISTINCT FROM OLD.matric_no
       OR NEW.staff_id IS DISTINCT FROM OLD.staff_id
       OR NEW.level IS DISTINCT FROM OLD.level
       OR NEW.department IS DISTINCT FROM OLD.department THEN
      RAISE EXCEPTION 'Only administrators can modify roles, approval status, active status, level, or official IDs.';
    END IF;
  END IF;

  IF OLD.is_active = true AND NEW.is_active = false THEN
    NEW.deactivated_at = NOW();
  ELSIF NEW.is_active = true THEN
    NEW.deactivated_at = NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_updates ON public.profiles;
CREATE TRIGGER trg_protect_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_updates();

-- Validate course assignment points to an active lecturer and active course
CREATE OR REPLACE FUNCTION public.validate_course_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = NEW.lecturer_id AND role = 'lecturer' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Assigned user must be an active lecturer.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.courses
    WHERE id = NEW.course_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Assigned course must be active.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_course_assignment ON public.course_assignments;
CREATE TRIGGER trg_validate_course_assignment
  BEFORE INSERT OR UPDATE ON public.course_assignments
  FOR EACH ROW EXECUTE FUNCTION public.validate_course_assignment();

-- Validate student role, active course, and max 24 credit units per term
CREATE OR REPLACE FUNCTION public.validate_course_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_course_unit INTEGER;
  v_existing_units INTEGER;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = NEW.student_id AND role = 'student' AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Only active student profiles can hold course registrations.';
  END IF;

  SELECT credit_unit INTO v_course_unit
  FROM public.courses
  WHERE id = NEW.course_id AND is_active = true;

  IF v_course_unit IS NULL THEN
    RAISE EXCEPTION 'Course is invalid or inactive.';
  END IF;

  IF NEW.status <> 'Rejected' THEN
    SELECT COALESCE(SUM(c.credit_unit), 0) INTO v_existing_units
    FROM public.course_registrations cr
    JOIN public.courses c ON c.id = cr.course_id
    WHERE cr.student_id = NEW.student_id
      AND cr.term_id = NEW.term_id
      AND cr.status <> 'Rejected'
      AND (NEW.id IS NULL OR cr.id <> NEW.id);

    IF (v_existing_units + v_course_unit) > 24 THEN
      RAISE EXCEPTION 'Credit load limit exceeded: maximum 24 units allowed per term.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_course_registration ON public.course_registrations;
CREATE TRIGGER trg_validate_course_registration
  BEFORE INSERT OR UPDATE ON public.course_registrations
  FOR EACH ROW EXECUTE FUNCTION public.validate_course_registration();

-- --------------------------------------------------------------------
-- 9. AUTHENTICATED GRANTS & ROW-LEVEL SECURITY (RLS) POLICIES
-- --------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.academic_sessions,
  public.academic_terms,
  public.courses,
  public.course_assignments,
  public.course_registrations
TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_registrations ENABLE ROW LEVEL SECURITY;

-- [PROFILES]
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS "Lecturers view enrolled students profiles" ON public.profiles;
CREATE POLICY "Lecturers view enrolled students profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1
      FROM public.course_registrations cr
      JOIN public.course_assignments ca
        ON ca.course_id = cr.course_id AND ca.term_id = cr.term_id
      WHERE cr.student_id = profiles.id
        AND ca.lecturer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Active users update own non-privileged fields" ON public.profiles;
CREATE POLICY "Active users update own non-privileged fields" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() AND is_active = true AND COALESCE(approval_status, 'approved') = 'approved')
  WITH CHECK (id = auth.uid() AND is_active = true AND COALESCE(approval_status, 'approved') = 'approved');

DROP POLICY IF EXISTS "Admins manage all profiles" ON public.profiles;
CREATE POLICY "Admins manage all profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- [ACADEMIC SESSIONS]
DROP POLICY IF EXISTS "Active users view academic sessions" ON public.academic_sessions;
CREATE POLICY "Active users view academic sessions" ON public.academic_sessions
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins manage academic sessions" ON public.academic_sessions;
CREATE POLICY "Admins manage academic sessions" ON public.academic_sessions
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- [ACADEMIC TERMS]
DROP POLICY IF EXISTS "Active users view academic terms" ON public.academic_terms;
CREATE POLICY "Active users view academic terms" ON public.academic_terms
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins manage academic terms" ON public.academic_terms;
CREATE POLICY "Admins manage academic terms" ON public.academic_terms
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- [COURSES]
DROP POLICY IF EXISTS "Active users view courses" ON public.courses;
CREATE POLICY "Active users view courses" ON public.courses
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins manage courses" ON public.courses;
CREATE POLICY "Admins manage courses" ON public.courses
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- [COURSE ASSIGNMENTS]
DROP POLICY IF EXISTS "Active users view course assignments" ON public.course_assignments;
CREATE POLICY "Active users view course assignments" ON public.course_assignments
  FOR SELECT TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "Admins manage course assignments" ON public.course_assignments;
CREATE POLICY "Admins manage course assignments" ON public.course_assignments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- [COURSE REGISTRATIONS]
DROP POLICY IF EXISTS "Students view own registrations" ON public.course_registrations;
CREATE POLICY "Students view own registrations" ON public.course_registrations
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students insert own pending registrations" ON public.course_registrations;
CREATE POLICY "Students insert own pending registrations" ON public.course_registrations
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND status = 'Pending'
    AND reviewed_by IS NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'student' AND p.is_active = true
    )
    AND EXISTS (
      SELECT 1 FROM public.academic_terms t
      WHERE t.id = course_registrations.term_id
        AND t.is_active = true
        AND (t.registration_deadline IS NULL OR CURRENT_DATE <= t.registration_deadline)
    )
  );

DROP POLICY IF EXISTS "Students drop own pending registrations" ON public.course_registrations;
CREATE POLICY "Students drop own pending registrations" ON public.course_registrations
  FOR DELETE TO authenticated
  USING (
    student_id = auth.uid()
    AND status = 'Pending'
    AND public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.academic_terms t
      WHERE t.id = course_registrations.term_id
        AND t.is_active = true
        AND (t.registration_deadline IS NULL OR CURRENT_DATE <= t.registration_deadline)
    )
  );

DROP POLICY IF EXISTS "Lecturers view assigned course registrations" ON public.course_registrations;
CREATE POLICY "Lecturers view assigned course registrations" ON public.course_registrations
  FOR SELECT TO authenticated
  USING (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.course_assignments ca
      WHERE ca.course_id = course_registrations.course_id
        AND ca.term_id = course_registrations.term_id
        AND ca.lecturer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins manage all registrations" ON public.course_registrations;
CREATE POLICY "Admins manage all registrations" ON public.course_registrations
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
`;
