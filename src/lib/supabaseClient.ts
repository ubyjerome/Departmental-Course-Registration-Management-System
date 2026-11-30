import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_CONFIG } from './supabase-schema';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  SUPABASE_CONFIG.isConfigured &&
  isValidHttpUrl(SUPABASE_CONFIG.url) &&
  SUPABASE_CONFIG.anonKey.trim().length > 0;

/**
 * Shared Supabase browser client.
 * Returns null when VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are not yet configured,
 * allowing the UI to explicitly report the disconnected state without crashing or faking data.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
