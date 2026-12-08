import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_ID = 'mhvzaqjsojwgueleyovj';
const DEFAULT_SUPABASE_URL = `https://${SUPABASE_PROJECT_ID}.supabase.co`;
const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_CxePmHSI0XF7NwmWIIOAUw_KYsbvhrI';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    DEFAULT_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    DEFAULT_PUBLISHABLE_KEY;

  return {
    url,
    key: serviceKey || publishableKey,
    hasServiceRoleKey: Boolean(serviceKey),
    configured: Boolean(url && (serviceKey || publishableKey)),
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;

  cachedClient = createClient(cfg.url, cfg.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cachedClient;
}

export async function checkSupabaseTablesReady(): Promise<{
  ready: boolean;
  reason?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { ready: false, reason: 'Supabase client is not configured.' };
  }

  const tables = ['users', 'lost_items', 'found_items', 'recovery_requests', 'notifications'];
  for (const table of tables) {
    const { error } = await client.from(table).select('id').limit(1);
    if (error) {
      return {
        ready: false,
        reason: `Table "${table}" is not accessible yet (${error.code || error.message}).`,
      };
    }
  }
  return { ready: true };
}
