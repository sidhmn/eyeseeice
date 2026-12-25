// Everything the moderator page asks of the server. The database enforces who may do what;
// checks here only decide what to show.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Pin, ReportStatus } from './reports';
import { server } from './server';

const PHOTO_BUCKET = 'report-photos';
const PHOTO_LINK_SECONDS = 600;
const PAGE_SIZE = 50;

export type Access = 'signed-out' | 'not-moderator' | 'moderator';

export interface ReviewReport {
  id: string;
  location: string;
  description: string;
  status: ReportStatus;
  createdAt: number;
  expiresAt: number;
  pin: Pin | null;
  hasPhoto: boolean;
  /** Null when there is no photo or its link could not be created. */
  photoUrl: string | null;
}

/** An error whose message is safe to show to the user. */
export class SignInError extends Error {}

let client: SupabaseClient | undefined;

function supabase(): SupabaseClient {
  if (!server) throw new Error('No server is configured.');
  client ??= createClient(server.url, server.key, {
    // Closing the tab signs the moderator out, which is safer on a shared computer.
    auth: { storage: sessionStorage, detectSessionInUrl: false },
  });
  return client;
}

export async function getAccess(): Promise<Access> {
  const { data, error } = await supabase().auth.getSession();
  if (error) throw error;
  if (!data.session) return 'signed-out';

  const membership = await supabase().from('moderators').select('user_id').maybeSingle();
  if (membership.error) throw membership.error;
  return membership.data ? 'moderator' : 'not-moderator';
}

/** Calls back when the session ends, including when it expires. Returns a function to stop. */
export function onSignedOut(callback: () => void): () => void {
  const { data } = supabase().auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') callback();
  });
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  if (!error) return;
  if (error.code === 'invalid_credentials')
    throw new SignInError('That email or password is incorrect.');
  if (error.status === 429)
    throw new SignInError('Too many attempts. Wait a few minutes and try again.');
  throw new SignInError('We couldn’t sign you in. Check your connection and try again.');
}

export async function signOut(): Promise<void> {
  // "local" ends only this session, and clears it even if the server can't be reached.
  await supabase().auth.signOut({ scope: 'local' });
}

/** Unexpired reports with this status. Pending ones come oldest first, others newest first. */
export async function listReports(status: ReportStatus): Promise<ReviewReport[]> {
  const { data, error } = await supabase()
    .from('reports')
    .select('id, location, description, status, created_at, expires_at, photo_path, latitude, longitude')
    .eq('status', status)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: status === 'pending' })
    .limit(PAGE_SIZE);
  if (error) throw error;

  const links = await createPhotoLinks(data.flatMap((row) => row.photo_path ?? []));
  return data.map((row) => ({
    id: row.id,
    location: row.location,
    description: row.description,
    status: row.status,
    createdAt: Date.parse(row.created_at),
    expiresAt: Date.parse(row.expires_at),
    pin:
      row.latitude === null ? null : { latitude: row.latitude, longitude: row.longitude },
    hasPhoto: row.photo_path !== null,
    photoUrl: links.get(row.photo_path) ?? null,
  }));
}

/** Missing links are left out, so one bad photo does not hide the whole list. */
async function createPhotoLinks(paths: string[]): Promise<Map<string, string>> {
  const links = new Map<string, string>();
  if (paths.length === 0) return links;
  const { data } = await supabase()
    .storage.from(PHOTO_BUCKET)
    .createSignedUrls(paths, PHOTO_LINK_SECONDS);
  for (const { path, signedUrl } of data ?? []) if (path && signedUrl) links.set(path, signedUrl);
  return links;
}

/** Returns false if the report changed first, such as when another moderator reviewed it. */
export async function reviewReport(
  report: ReviewReport,
  status: 'approved' | 'rejected',
): Promise<boolean> {
  const { data, error } = await supabase()
    .from('reports')
    .update({ status })
    .eq('id', report.id)
    .eq('status', report.status)
    .select('id');
  if (error) throw error;
  return data.length > 0;
}
