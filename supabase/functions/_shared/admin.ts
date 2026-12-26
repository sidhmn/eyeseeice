import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

export const PHOTO_BUCKET = 'report-photos';

function readSecretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  const key = keys ? JSON.parse(keys).default : undefined;
  // Projects that still use the older API keys only have this one.
  const secret = key ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret) throw new Error('No Supabase secret key is set.');
  return secret;
}

export const secretKey = readSecretKey();

/** Bypasses the access rules. Never return its raw results to a visitor. */
export const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
