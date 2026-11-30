import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type UserRole = 'admin' | 'lecturer' | 'student';
type AcademicLevel = '100' | '200' | '300' | '400' | '500';

interface AdminRequest extends Request {
  adminUser?: {
    id: string;
    email: string;
    role: UserRole;
  };
}

interface ProfileRecord {
  id: string;
  email: string;
  full_name?: string | null;
  role?: string | null;
  approval_status?: string | null;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  matric_no?: string | null;
  staff_id?: string | null;
  department?: string | null;
  level?: AcademicLevel | null;
  is_active?: boolean | null;
  phone?: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
}

type AuthMetadata = Record<string, unknown>;

interface MergedProfileRecord extends ProfileRecord {
  signup_source?: string | null;
  requested_role?: string | null;
}

const APPROVAL_STATUSES = new Set(['pending', 'approved', 'rejected']);

const VALID_ROLES = new Set<UserRole>(['admin', 'lecturer', 'student']);
const VALID_LEVELS = new Set<AcademicLevel>(['100', '200', '300', '400', '500']);

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  return {
    url,
    anonKey,
    serviceRoleKey,
    hasPublicConfig: Boolean(url && anonKey),
    hasAdminConfig: Boolean(url && serviceRoleKey),
  };
}

function createAdminSupabaseClient(): SupabaseClient | null {
  const { url, serviceRoleKey } = getSupabaseEnv();
  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function createCallerSupabaseClient(accessToken: string): SupabaseClient | null {
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return error.code === '42703' || error.code === 'PGRST204' || msg.includes('column') && msg.includes('does not exist');
}

async function upsertProfileResilient(
  client: SupabaseClient,
  payload: Record<string, unknown>
): Promise<{ data: ProfileRecord | null; error: { code?: string; message: string } | null }> {
  const currentPayload: Record<string, unknown> = { ...payload };

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const keys = Object.keys(currentPayload);
    if (keys.length === 0) break;

    const { data, error } = await client
      .from('profiles')
      .upsert(currentPayload, { onConflict: 'id' })
      .select('*')
      .single();

    if (!error) {
      return { data: data as ProfileRecord, error: null };
    }

    if (!isMissingColumnError(error)) {
      return { data: null, error: { code: error.code, message: error.message } };
    }

    const message = (error.message || '').toLowerCase();
    const offendingColumns = keys.filter((key) => message.includes(key.toLowerCase()));
    if (offendingColumns.length > 0) {
      for (const key of offendingColumns) delete currentPayload[key];
    } else {
      delete currentPayload[keys[keys.length - 1]];
    }
  }

  return {
    data: null,
    error: { message: 'No insertable profile columns remain on public.profiles.' },
  };
}

async function updateProfileResilient(
  client: SupabaseClient,
  userId: string,
  payload: Record<string, unknown>
): Promise<{ data: ProfileRecord | null; error: { code?: string; message: string } | null }> {
  const currentPayload: Record<string, unknown> = { ...payload };

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const keys = Object.keys(currentPayload);
    if (keys.length === 0) break;

    const { data, error } = await client
      .from('profiles')
      .update(currentPayload)
      .eq('id', userId)
      .select('*')
      .maybeSingle();

    if (!error) {
      return { data: (data as ProfileRecord | null) ?? null, error: null };
    }

    if (!isMissingColumnError(error)) {
      return { data: null, error: { code: error.code, message: error.message } };
    }

    const message = (error.message || '').toLowerCase();
    const offendingColumns = keys.filter((key) => message.includes(key.toLowerCase()));
    if (offendingColumns.length > 0) {
      for (const key of offendingColumns) delete currentPayload[key];
    } else {
      delete currentPayload[keys[keys.length - 1]];
    }
  }

  return {
    data: null,
    error: { message: 'No updatable profile columns remain on public.profiles.' },
  };
}

function normalizeApprovalStatus(value: unknown): 'pending' | 'approved' | 'rejected' | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().toLowerCase();
  return APPROVAL_STATUSES.has(cleaned)
    ? (cleaned as 'pending' | 'approved' | 'rejected')
    : null;
}

function resolveApprovalStatus(
  row: ProfileRecord,
  metadata?: AuthMetadata | null
): 'pending' | 'approved' | 'rejected' {
  const fromDb = normalizeApprovalStatus(row.approval_status);
  if (fromDb) return fromDb;

  const fromMetadata = normalizeApprovalStatus(metadata?.approval_status);
  if (fromMetadata) return fromMetadata;

  if (metadata?.signup_source === 'self_registration' && row.role !== 'admin') {
    return 'pending';
  }

  return 'approved';
}

function mergeAuthMetadata(
  row: ProfileRecord,
  metadata?: AuthMetadata | null
): MergedProfileRecord {
  const merged: MergedProfileRecord = { ...row };

  if (metadata) {
    const metaString = (key: string): string | undefined => {
      const value = metadata[key];
      return typeof value === 'string' && value.trim() ? value.trim() : undefined;
    };

    merged.full_name = merged.full_name?.trim() || metaString('full_name') || merged.email;
    merged.matric_no = merged.matric_no || metaString('matric_no') || null;
    merged.staff_id = merged.staff_id || metaString('staff_id') || null;
    merged.department = merged.department?.trim() || metaString('department') || 'Computer Science';
    merged.level = merged.level || (metaString('level') as AcademicLevel | undefined) || null;
    merged.phone = merged.phone || metaString('phone') || null;
    merged.avatar_url = merged.avatar_url || metaString('avatar_url') || null;
    merged.signup_source = metaString('signup_source') || null;
    merged.requested_role = metaString('requested_role') || null;
    merged.rejection_reason = merged.rejection_reason || metaString('rejection_reason') || null;
    merged.reviewed_at = merged.reviewed_at || metaString('reviewed_at') || null;
  }

  merged.approval_status = resolveApprovalStatus(row, metadata);
  return merged;
}

async function fetchAuthMetadataMap(
  client: SupabaseClient
): Promise<Map<string, AuthMetadata>> {
  const metadataById = new Map<string, AuthMetadata>();
  let page = 1;

  while (page <= 50) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 200 });
    if (error) break;

    const users = data?.users ?? [];
    for (const authUser of users) {
      metadataById.set(
        authUser.id,
        (authUser.user_metadata ?? {}) as AuthMetadata
      );
    }

    if (users.length < 200) break;
    page += 1;
  }

  return metadataById;
}

async function requireAdminAuth(req: AdminRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Empty Bearer token.' });
    return;
  }

  const env = getSupabaseEnv();
  if (!env.hasPublicConfig) {
    res.status(503).json({ error: 'Supabase public environment configuration is missing on the server.' });
    return;
  }

  const callerClient = createCallerSupabaseClient(token);
  const adminClient = createAdminSupabaseClient();
  const verifier = callerClient ?? adminClient;

  if (!verifier) {
    res.status(503).json({ error: 'Unable to initialize Supabase verification client.' });
    return;
  }

  const { data: userData, error: userError } = await verifier.auth.getUser(token);
  if (userError || !userData?.user) {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
    return;
  }

  const profileReader = callerClient ?? adminClient;
  if (!profileReader) {
    res.status(503).json({ error: 'Unable to verify caller profile.' });
    return;
  }

  let profileQuery = await profileReader
    .from('profiles')
    .select('*')
    .eq('id', userData.user.id)
    .maybeSingle();

  if ((profileQuery.error || !profileQuery.data) && adminClient && adminClient !== profileReader) {
    const fallbackQuery = await adminClient
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .maybeSingle();
    if (!fallbackQuery.error && fallbackQuery.data) {
      profileQuery = fallbackQuery;
    }
  }

  if (profileQuery.error || !profileQuery.data) {
    res.status(403).json({ error: 'Unable to verify administrator profile permissions.' });
    return;
  }

  const profileData = profileQuery.data;

  const profile = profileData as ProfileRecord;
  const normalizedRole = (profile.role || '').trim().toLowerCase();

  if (normalizedRole !== 'admin' || profile.is_active === false) {
    res.status(403).json({ error: 'Forbidden: Only active Admin accounts can perform user management actions.' });
    return;
  }

  req.adminUser = {
    id: profile.id,
    email: profile.email,
    role: 'admin',
  };

  next();
}

function validateUserPayload(
  body: Record<string, unknown>,
  options: { requirePasswordOrInvite: boolean }
): {
  valid: boolean;
  error?: string;
  parsed?: {
    email: string;
    full_name: string;
    role: UserRole;
    department: string;
    matric_no: string | null;
    staff_id: string | null;
    level: AcademicLevel | null;
    is_active: boolean;
    provisioningMode: 'password' | 'invite';
    password?: string;
  };
} {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const rawRole = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';
  const department =
    typeof body.department === 'string' && body.department.trim()
      ? body.department.trim()
      : 'Computer Science';
  const rawMatric = typeof body.matric_no === 'string' ? body.matric_no.trim().toUpperCase() : '';
  const rawStaffId = typeof body.staff_id === 'string' ? body.staff_id.trim().toUpperCase() : '';
  const rawLevel = typeof body.level === 'string' ? body.level.trim() : '';
  const isActive = typeof body.is_active === 'boolean' ? body.is_active : true;
  const provisioningMode = body.provisioningMode === 'invite' ? 'invite' : 'password';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Please provide a valid institutional email address.' };
  }

  if (fullName.length < 2) {
    return { valid: false, error: 'Full name must be at least 2 characters long.' };
  }

  if (!VALID_ROLES.has(rawRole as UserRole)) {
    return { valid: false, error: 'Role must be one of: student, lecturer, or admin.' };
  }

  const role = rawRole as UserRole;

  if (options.requirePasswordOrInvite && provisioningMode === 'password') {
    if (password.length < 8) {
      return { valid: false, error: 'Initial password must be at least 8 characters long.' };
    }
  }

  let matricNo: string | null = null;
  let staffId: string | null = null;
  let level: AcademicLevel | null = null;

  if (role === 'student') {
    if (!rawMatric) {
      return { valid: false, error: 'Students must have a Matriculation Number.' };
    }
    if (!VALID_LEVELS.has(rawLevel as AcademicLevel)) {
      return { valid: false, error: 'Students must be assigned a valid academic level (100–500).' };
    }
    matricNo = rawMatric;
    level = rawLevel as AcademicLevel;
    staffId = null;
  } else if (role === 'lecturer') {
    if (!rawStaffId) {
      return { valid: false, error: 'Lecturers must have a Staff ID.' };
    }
    staffId = rawStaffId;
    matricNo = null;
    level = null;
  } else {
    staffId = rawStaffId || null;
    matricNo = null;
    level = null;
  }

  return {
    valid: true,
    parsed: {
      email,
      full_name: fullName,
      role,
      department,
      matric_no: matricNo,
      staff_id: staffId,
      level,
      is_active: isActive,
      provisioningMode,
      password: password || undefined,
    },
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    const env = getSupabaseEnv();
    res.json({
      ok: true,
      supabaseConfigured: env.hasPublicConfig,
      adminProvisioningConfigured: env.hasAdminConfig,
    });
  });

  app.get('/api/admin/users', requireAdminAuth, async (req: AdminRequest, res: Response) => {
    const adminClient = createAdminSupabaseClient();
    const token = (req.headers.authorization || '').slice('Bearer '.length).trim();
    const callerClient = createCallerSupabaseClient(token);
    const reader = callerClient ?? adminClient;

    if (!reader) {
      res.status(503).json({ error: 'Database client is unavailable.' });
      return;
    }

    let query = await reader
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (query.error && adminClient && adminClient !== reader) {
      query = await adminClient
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
    }

    if (query.error) {
      res.status(400).json({ error: query.error.message });
      return;
    }

    const metadataById = adminClient
      ? await fetchAuthMetadataMap(adminClient)
      : new Map<string, AuthMetadata>();
    const rows = (query.data ?? []) as ProfileRecord[];
    const users = rows.map((row) => mergeAuthMetadata(row, metadataById.get(row.id)));

    res.json({
      users,
      adminProvisioningConfigured: Boolean(adminClient),
      authMetadataAvailable: adminClient && metadataById.size > 0,
    });
  });

  app.post('/api/admin/users', requireAdminAuth, async (req: AdminRequest, res: Response) => {
    const adminClient = createAdminSupabaseClient();
    if (!adminClient) {
      res.status(503).json({
        error:
          'Account creation requires SUPABASE_SERVICE_ROLE_KEY on the server. Add SUPABASE_SERVICE_ROLE_KEY to your server environment / Secrets and restart the server.',
      });
      return;
    }

    const validation = validateUserPayload(req.body ?? {}, { requirePasswordOrInvite: true });
    if (!validation.valid || !validation.parsed) {
      res.status(400).json({ error: validation.error || 'Invalid user data.' });
      return;
    }

    const input = validation.parsed;

    // Step 1: Create user in Supabase Auth via Admin API
    let createdAuthUserId: string | null = null;

    if (input.provisioningMode === 'invite') {
      const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
        input.email,
        {
          data: {
            full_name: input.full_name,
            role: input.role,
          },
        }
      );

      if (inviteError || !inviteData?.user) {
        res.status(400).json({
          error: inviteError?.message || 'Failed to send invitation via Supabase Auth.',
        });
        return;
      }

      createdAuthUserId = inviteData.user.id;
    } else {
      const { data: createData, error: createError } = await adminClient.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: {
          full_name: input.full_name,
          role: input.role,
        },
        ban_duration: input.is_active ? 'none' : '876000h',
      });

      if (createError || !createData?.user) {
        res.status(400).json({
          error: createError?.message || 'Failed to create user in Supabase Auth.',
        });
        return;
      }

      createdAuthUserId = createData.user.id;
    }

    // Step 2: Sync matching public.profiles record with role & identifiers
    const token = (req.headers.authorization || '').slice('Bearer '.length).trim();
    const callerClient = createCallerSupabaseClient(token);
    const dbClient = callerClient ?? adminClient;
    const profilePayload: Record<string, unknown> = {
      id: createdAuthUserId,
      email: input.email,
      full_name: input.full_name,
      role: input.role,
      matric_no: input.matric_no,
      staff_id: input.staff_id,
      department: input.department,
      level: input.level,
      is_active: input.is_active,
      approval_status: 'approved',
    };

    let profileResult = await upsertProfileResilient(dbClient, profilePayload);
    if (profileResult.error && adminClient && adminClient !== dbClient) {
      profileResult = await upsertProfileResilient(adminClient, profilePayload);
    }
    const { data: profileData, error: profileError } = profileResult;

    if (profileError || !profileData) {
      // Roll back Auth user so we don't leave an orphaned auth account without matching profile
      await adminClient.auth.admin.deleteUser(createdAuthUserId).catch(() => undefined);

      const errMsg = profileError?.message || 'Failed to save user profile in public.profiles.';
      if (profileError?.code === '23505') {
        res.status(409).json({
          error: 'Duplicate email, matriculation number, or staff ID already exists.',
        });
        return;
      }

      res.status(400).json({ error: errMsg });
      return;
    }

    res.status(201).json({
      user: profileData,
      provisioningMode: input.provisioningMode,
      message:
        input.provisioningMode === 'invite'
          ? `Invitation sent to ${input.email} and ${input.role} profile created.`
          : `Account created for ${input.full_name} (${input.role}).`,
    });
  });

  app.patch('/api/admin/users/:id', requireAdminAuth, async (req: AdminRequest, res: Response) => {
    const targetId = String(req.params.id || '').trim();
    if (!targetId) {
      res.status(400).json({ error: 'Target user ID is required.' });
      return;
    }

    const validation = validateUserPayload(req.body ?? {}, { requirePasswordOrInvite: false });
    if (!validation.valid || !validation.parsed) {
      res.status(400).json({ error: validation.error || 'Invalid user update payload.' });
      return;
    }

    const input = validation.parsed;

    if (req.adminUser?.id === targetId && (!input.is_active || input.role !== 'admin')) {
      res.status(400).json({
        error: 'You cannot deactivate or remove Admin privileges from your own active account.',
      });
      return;
    }

    const adminClient = createAdminSupabaseClient();
    const token = (req.headers.authorization || '').slice('Bearer '.length).trim();
    const callerClient = createCallerSupabaseClient(token);
    const dbClient = callerClient ?? adminClient;

    if (!dbClient) {
      res.status(503).json({ error: 'Database client is unavailable.' });
      return;
    }

    // Sync Supabase Auth user when service role is configured
    if (adminClient) {
      const { data: authData, error: authFetchError } = await adminClient.auth.admin.getUserById(
        targetId
      );

      if (authFetchError || !authData?.user) {
        res.status(404).json({ error: 'Supabase Auth user could not be found.' });
        return;
      }

      const existingMetadata = (authData.user.user_metadata ?? {}) as AuthMetadata;
      const authUpdate: {
        email: string;
        ban_duration: string;
        user_metadata: AuthMetadata;
        password?: string;
      } = {
        email: input.email,
        ban_duration: input.is_active ? 'none' : '876000h',
        user_metadata: {
          ...existingMetadata,
          full_name: input.full_name,
          role: input.role,
        },
      };

      if (input.password && input.password.length >= 8) {
        authUpdate.password = input.password;
      }

      const { error: authErr } = await adminClient.auth.admin.updateUserById(targetId, authUpdate);
      if (authErr) {
        res.status(400).json({ error: `Failed to update Auth account: ${authErr.message}` });
        return;
      }
    }

    const profilePayload: Record<string, unknown> = {
      email: input.email,
      full_name: input.full_name,
      role: input.role,
      matric_no: input.matric_no,
      staff_id: input.staff_id,
      department: input.department,
      level: input.level,
      is_active: input.is_active,
    };

    let profileResult = await updateProfileResilient(dbClient, targetId, profilePayload);
    if (profileResult.error && adminClient && adminClient !== dbClient) {
      profileResult = await updateProfileResilient(adminClient, targetId, profilePayload);
    }

    const { data: updatedProfile, error: updateError } = profileResult;

    if (updateError) {
      if (updateError.code === '23505') {
        res.status(409).json({
          error: 'Duplicate email, matriculation number, or staff ID is already in use.',
        });
        return;
      }
      res.status(400).json({ error: updateError.message });
      return;
    }

    if (!updatedProfile) {
      res.status(404).json({ error: 'User profile not found or permission denied by RLS.' });
      return;
    }

    res.json({
      user: updatedProfile,
      authSynced: Boolean(adminClient),
      message: `Updated profile for ${updatedProfile.full_name || input.full_name}.`,
    });
  });

  app.post('/api/admin/users/:id/review', requireAdminAuth, async (req: AdminRequest, res: Response) => {
    const targetId = String(req.params.id || '').trim();
    if (!targetId) {
      res.status(400).json({ error: 'Target user ID is required.' });
      return;
    }

    if (req.adminUser?.id === targetId) {
      res.status(400).json({ error: 'You cannot review your own application.' });
      return;
    }

    const decision = normalizeApprovalStatus(req.body?.decision);
    if (!decision || decision === 'pending') {
      res.status(400).json({ error: 'Decision must be either "approved" or "rejected".' });
      return;
    }

    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim()
        : 'Application was not approved.';

    const adminClient = createAdminSupabaseClient();
    if (!adminClient) {
      res.status(503).json({
        error:
          'Reviewing applications requires SUPABASE_SERVICE_ROLE_KEY on the server so approval status can be synced to Supabase Auth metadata.',
      });
      return;
    }

    const token = (req.headers.authorization || '').slice('Bearer '.length).trim();
    const callerClient = createCallerSupabaseClient(token);
    const dbClient = callerClient ?? adminClient;

    const { data: authData, error: authFetchError } = await adminClient.auth.admin.getUserById(
      targetId
    );
    if (authFetchError || !authData?.user) {
      res.status(404).json({ error: 'Supabase Auth user could not be found.' });
      return;
    }

    const metadata: AuthMetadata = { ...((authData.user.user_metadata ?? {}) as AuthMetadata) };
    const reviewedAt = new Date().toISOString();
    metadata.approval_status = decision;
    metadata.reviewed_by = req.adminUser?.id ?? null;
    metadata.reviewed_at = reviewedAt;

    if (decision === 'rejected') {
      metadata.rejection_reason = reason;
    } else {
      delete metadata.rejection_reason;
    }

    const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(targetId, {
      user_metadata: metadata,
    });
    if (authUpdateError) {
      res.status(400).json({ error: `Failed to sync review to Auth: ${authUpdateError.message}` });
      return;
    }

    const profilePayload: Record<string, unknown> = {
      approval_status: decision,
      is_active: decision === 'approved',
      rejection_reason: decision === 'rejected' ? reason : null,
      reviewed_by: req.adminUser?.id ?? null,
      reviewed_at: reviewedAt,
    };

    let profileResult = await updateProfileResilient(dbClient, targetId, profilePayload);
    if (profileResult.error && adminClient !== dbClient) {
      profileResult = await updateProfileResilient(adminClient, targetId, profilePayload);
    }

    if (profileResult.error) {
      res.status(400).json({ error: profileResult.error.message });
      return;
    }

    const fallbackRow: ProfileRecord = {
      id: targetId,
      email: authData.user.email ?? '',
      full_name: metadata.full_name as string | undefined,
      role: metadata.requested_role as string | undefined,
    };
    const user = mergeAuthMetadata(profileResult.data ?? fallbackRow, metadata);

    res.json({
      success: true,
      user,
      message:
        decision === 'approved'
          ? `${user.full_name || user.email} has been approved and can now register courses.`
          : `${user.full_name || user.email} has been rejected.`,
    });
  });

  // Catch-all for unknown /api routes so they never return HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.info(`[DCRMS Server] Listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[DCRMS Server] Fatal startup error:', err);
  process.exit(1);
});
