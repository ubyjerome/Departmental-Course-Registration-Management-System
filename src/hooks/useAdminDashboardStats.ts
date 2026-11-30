import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export type ActiveTermLookupStatus = 'found' | 'none' | 'error';

export interface StatMetricError {
  key: 'courses' | 'lecturers' | 'allocations' | 'registrations';
  label: string;
  message: string;
}

export interface AdminDashboardStats {
  totalCourses: number | null;
  activeLecturers: number | null;
  allocatedCourses: number | null;
  totalRegistrations: number | null;
  activeTermId: string | null;
  activeTermLabel: string | null;
  activeTermStatus: ActiveTermLookupStatus;
  metricErrors: StatMetricError[];
  schemaWarnings: string[];
}

export type RealtimeConnectionStatus =
  | 'unconfigured'
  | 'connecting'
  | 'connected'
  | 'fallback';

export interface UseAdminDashboardStatsResult {
  stats: AdminDashboardStats | null;
  isConfigured: boolean;
  hasAuthSession: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  realtimeStatus: RealtimeConnectionStatus;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

const REALTIME_FALLBACK_POLL_MS = 15_000;
const REALTIME_SAFETY_POLL_MS = 60_000;
const REALTIME_DEBOUNCE_MS = 300;

interface TermRow {
  id: string;
  session_id: string;
  semester_name: string;
  is_active: boolean;
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null,
  columnName: string
): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    (msg.includes(columnName.toLowerCase()) && msg.includes('does not exist'))
  );
}

function formatSupabaseQueryError(
  table: string,
  error: { code?: string; message?: string } | null
): string {
  if (!error) return `Unknown error querying ${table}.`;
  if (error.code === '42501') {
    return `Permission denied reading public.${table} (42501). Verify RLS SELECT policy and GRANT SELECT for authenticated Admins.`;
  }
  return error.message || `Query failed on public.${table}.`;
}

/**
 * Fetches live Admin dashboard statistics directly from Supabase PostgreSQL.
 * Each table query is isolated via Promise.allSettled so one failed query
 * never prevents the remaining dashboard statistics from rendering.
 */
export function useAdminDashboardStats(): UseAdminDashboardStatsResult {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [hasAuthSession, setHasAuthSession] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeConnectionStatus>(
    isSupabaseConfigured ? 'connecting' : 'unconfigured'
  );
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isMountedRef = useRef(true);
  const debounceTimerRef = useRef<number | null>(null);

  const fetchStats = useCallback(async (options?: { silent?: boolean }) => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      if (!isMountedRef.current) return;
      setStats(null);
      setIsLoading(false);
      setIsRefreshing(false);
      setError(null);
      setRealtimeStatus('unconfigured');
      return;
    }

    const silent = options?.silent ?? false;
    if (isMountedRef.current) {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
    }

    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) {
        throw new Error(`Authentication check failed: ${sessionError.message}`);
      }

      const sessionExists = Boolean(sessionData.session);
      const metricErrors: StatMetricError[] = [];
      const schemaWarnings: string[] = [];

      // 1. Registrations count (independent)
      const countRegistrations = async (): Promise<number | null> => {
        const res = await client
          .from('course_registrations')
          .select('id', { count: 'exact', head: true });
        if (res.error) {
          metricErrors.push({
            key: 'registrations',
            label: 'Total Registrations',
            message: formatSupabaseQueryError('course_registrations', res.error),
          });
          return null;
        }
        return res.count ?? 0;
      };

      // 2. Active lecturers count (with fallback if is_active column is missing)
      const countActiveLecturers = async (): Promise<number | null> => {
        const res = await client
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'lecturer')
          .eq('is_active', true);

        if (res.error && isMissingColumnError(res.error, 'is_active')) {
          schemaWarnings.push('public.profiles.is_active column not found; counting all lecturer profiles.');
          const fallback = await client
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .eq('role', 'lecturer');
          if (fallback.error) {
            metricErrors.push({
              key: 'lecturers',
              label: 'Active Lecturers',
              message: formatSupabaseQueryError('profiles', fallback.error),
            });
            return null;
          }
          return fallback.count ?? 0;
        }

        if (res.error) {
          metricErrors.push({
            key: 'lecturers',
            label: 'Active Lecturers',
            message: formatSupabaseQueryError('profiles', res.error),
          });
          return null;
        }
        return res.count ?? 0;
      };

      // 3. Active courses count (with fallback if is_active column is missing)
      const countActiveCourses = async (): Promise<number | null> => {
        const res = await client
          .from('courses')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true);

        if (res.error && isMissingColumnError(res.error, 'is_active')) {
          schemaWarnings.push('public.courses.is_active column not found; counting all course rows.');
          const fallback = await client
            .from('courses')
            .select('id', { count: 'exact', head: true });
          if (fallback.error) {
            metricErrors.push({
              key: 'courses',
              label: 'Total Courses',
              message: formatSupabaseQueryError('courses', fallback.error),
            });
            return null;
          }
          return fallback.count ?? 0;
        }

        if (res.error) {
          metricErrors.push({
            key: 'courses',
            label: 'Total Courses',
            message: formatSupabaseQueryError('courses', res.error),
          });
          return null;
        }
        return res.count ?? 0;
      };

      // 4. Active academic term + allocated distinct courses
      const fetchAllocationsAndTerm = async (): Promise<{
        allocatedCourses: number | null;
        activeTermId: string | null;
        activeTermLabel: string | null;
        activeTermStatus: ActiveTermLookupStatus;
      }> => {
        const termsRes = await client
          .from('academic_terms')
          .select('id, session_id, semester_name, is_active')
          .eq('is_active', true)
          .limit(1);

        if (termsRes.error) {
          metricErrors.push({
            key: 'allocations',
            label: 'Allocated Courses',
            message: formatSupabaseQueryError('academic_terms', termsRes.error),
          });
          return {
            allocatedCourses: null,
            activeTermId: null,
            activeTermLabel: null,
            activeTermStatus: 'error',
          };
        }

        const activeTerm = ((termsRes.data ?? [])[0] as TermRow | undefined) ?? null;
        if (!activeTerm) {
          return {
            allocatedCourses: 0,
            activeTermId: null,
            activeTermLabel: null,
            activeTermStatus: 'none',
          };
        }

        // Resolve session name independently so missing FK embed never breaks term loading
        let sessionName: string | null = null;
        if (activeTerm.session_id) {
          const sessionLookup = await client
            .from('academic_sessions')
            .select('session_name')
            .eq('id', activeTerm.session_id)
            .limit(1);
          if (!sessionLookup.error && sessionLookup.data?.[0]) {
            sessionName = (sessionLookup.data[0] as { session_name?: string }).session_name ?? null;
          }
        }

        const termLabel = sessionName
          ? `${sessionName} • ${activeTerm.semester_name}`
          : activeTerm.semester_name;

        const assignmentsRes = await client
          .from('course_assignments')
          .select('course_id')
          .eq('term_id', activeTerm.id);

        if (assignmentsRes.error) {
          metricErrors.push({
            key: 'allocations',
            label: 'Allocated Courses',
            message: formatSupabaseQueryError('course_assignments', assignmentsRes.error),
          });
          return {
            allocatedCourses: null,
            activeTermId: activeTerm.id,
            activeTermLabel: termLabel,
            activeTermStatus: 'found',
          };
        }

        const distinctCourseIds = new Set(
          (assignmentsRes.data ?? []).map((row: { course_id: string }) => row.course_id)
        );

        return {
          allocatedCourses: distinctCourseIds.size,
          activeTermId: activeTerm.id,
          activeTermLabel: termLabel,
          activeTermStatus: 'found',
        };
      };

      const [registrationsSettled, lecturersSettled, coursesSettled, allocationsSettled] =
        await Promise.allSettled([
          countRegistrations(),
          countActiveLecturers(),
          countActiveCourses(),
          fetchAllocationsAndTerm(),
        ]);

      const totalRegistrations =
        registrationsSettled.status === 'fulfilled' ? registrationsSettled.value : null;
      const activeLecturers =
        lecturersSettled.status === 'fulfilled' ? lecturersSettled.value : null;
      const totalCourses =
        coursesSettled.status === 'fulfilled' ? coursesSettled.value : null;
      const allocationsInfo =
        allocationsSettled.status === 'fulfilled'
          ? allocationsSettled.value
          : {
              allocatedCourses: null,
              activeTermId: null,
              activeTermLabel: null,
              activeTermStatus: 'error' as ActiveTermLookupStatus,
            };

      if (!isMountedRef.current) return;

      setHasAuthSession(sessionExists);
      setStats({
        totalCourses,
        activeLecturers,
        allocatedCourses: allocationsInfo.allocatedCourses,
        totalRegistrations,
        activeTermId: allocationsInfo.activeTermId,
        activeTermLabel: allocationsInfo.activeTermLabel,
        activeTermStatus: allocationsInfo.activeTermStatus,
        metricErrors,
        schemaWarnings,
      });
      setLastUpdated(new Date());

      if (metricErrors.length > 0) {
        setError(metricErrors.map((e) => `${e.label}: ${e.message}`).join(' | '));
      } else {
        setError(null);
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to fetch live statistics from Supabase.';
      setError(message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const client = supabase;

    if (!isSupabaseConfigured || !client) {
      setIsLoading(false);
      setRealtimeStatus('unconfigured');
      return () => {
        isMountedRef.current = false;
      };
    }

    fetchStats();

    const scheduleRealtimeRefresh = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        fetchStats({ silent: true });
      }, REALTIME_DEBOUNCE_MS);
    };

    const channel = client
      .channel('admin-dashboard-live-stats')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'course_registrations' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'course_assignments' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'academic_terms' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        scheduleRealtimeRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'courses' },
        scheduleRealtimeRefresh
      )
      .subscribe((status) => {
        if (!isMountedRef.current) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          setRealtimeStatus('fallback');
        }
      });

    const { data: authSubscription } = client.auth.onAuthStateChange(() => {
      fetchStats({ silent: true });
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchStats({ silent: true });
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      client.removeChannel(channel);
      authSubscription.subscription.unsubscribe();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchStats]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const intervalMs =
      realtimeStatus === 'connected'
        ? REALTIME_SAFETY_POLL_MS
        : REALTIME_FALLBACK_POLL_MS;

    const timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchStats({ silent: true });
      }
    }, intervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [realtimeStatus, fetchStats]);

  const refresh = useCallback(async () => {
    await fetchStats({ silent: stats !== null });
  }, [fetchStats, stats]);

  return {
    stats,
    isConfigured: isSupabaseConfigured,
    hasAuthSession,
    isLoading,
    isRefreshing,
    error,
    realtimeStatus,
    lastUpdated,
    refresh,
  };
}
