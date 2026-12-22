import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseReady = Boolean(url && anonKey && url.startsWith('https://'));
export const supabase: SupabaseClient | null = supabaseReady ? createClient(url!, anonKey!) : null;

function demoLogin(email: string, name: string) {
  try { localStorage.setItem('ab-demo-user', JSON.stringify({ email, name })); } catch { }
  dispatchEvent(new Event('ab-auth-updated'));
  return { error: null, session: true };
}

export type AuthErrorKind = 'invalid' | 'unconfirmed' | 'already' | 'weak' | 'rate' | 'network' | 'email' | 'other';
export function authErrorKind(raw: string | null | undefined): AuthErrorKind {
  const m = (raw || '').toLowerCase();
  if (!m) return 'other';
  if (m.includes('email not confirmed') || m.includes('not confirmed')) return 'unconfirmed';
  if (m.includes('already registered') || m.includes('already exists') || m.includes('user_already_exists')) return 'already';
  if (m.includes('invalid login credentials') || m.includes('invalid_credentials')) return 'invalid';
  if (m.includes('password') && (m.includes('weak') || m.includes('at least') || m.includes('too short'))) return 'weak';
  if (m.includes('rate limit') || m.includes('too many')) return 'rate';
  if (m.includes('failed to fetch') || m.includes('network') || m.includes('load failed')) return 'network';
  if (m.includes('invalid email') || m.includes('email address') && m.includes('invalid')) return 'email';
  return 'other';
}
export async function signUp(email: string, password: string, name: string) {
  if (!supabase) return { ...demoLogin(email, name), already: false };
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
  const already = !error && Boolean(data.user) && Array.isArray(data.user!.identities) && data.user!.identities!.length === 0;
  if (!error && data.user && !already) {
    await supabase.from('profiles').upsert({ id: data.user.id, name, email });
  }
  return { error: error?.message || (already ? 'User already registered' : null), session: Boolean(data.session), already };
}
export async function resendConfirmation(email: string) {
  if (!supabase) return { error: 'local-demo' };
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  return { error: error?.message || null };
}

export async function signIn(email: string, password: string) {
  if (!supabase) return demoLogin(email, '');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) dispatchEvent(new Event('ab-auth-updated'));
  return { error: error?.message || null, session: Boolean(data.session) };
}

export async function signInWithGoogle() {
  if (!supabase) return { error: 'local-demo' };
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  return { error: error?.message || null };
}

export async function resetPassword(email: string) {
  if (!supabase) return { error: 'local-demo' };
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  return { error: error?.message || null };
}

export async function signOut() {
  try { localStorage.removeItem('ab-demo-user'); } catch { }
  if (supabase) await supabase.auth.signOut();
  dispatchEvent(new Event('ab-auth-updated'));
}

export async function currentUserEmail(): Promise<string | null> {
  if (!supabase) {
    try { const d = JSON.parse(localStorage.getItem('ab-demo-user') || 'null'); return d?.email ?? null; } catch { return null; }
  }
  const { data } = await supabase.auth.getUser();
  return data.user?.email ?? null;
}

export async function pushRow(table: string, row: Record<string, unknown>) {
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { error } = await supabase.from(table).insert({ ...row, user_id: data.user.id });
  return !error;
}

export async function fetchPublicListings(): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('marketplace_listings').select('*').order('created_at', { ascending: false }).limit(60);
  return error || !data ? [] : data as Record<string, unknown>[];
}

export async function syncProfile(profile: Record<string, unknown>) {
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { error } = await supabase.from('profiles').upsert({ id: data.user.id, email: data.user.email, ...profile });
  return !error;
}

export async function fetchOwnRows(table: string): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase.from(table).select('*').eq('user_id', auth.user.id).order('created_at', { ascending: false }).limit(50);
  return error || !data ? [] : data as Record<string, unknown>[];
}

export async function insertPublic(table: string, row: Record<string, unknown>) {
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  const { error } = await supabase.from(table).insert({ ...row, user_id: data.user?.id ?? null });
  return !error;
}

export async function fetchPublic(table: string, limit = 30): Promise<Record<string, unknown>[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false }).limit(limit);
  return error || !data ? [] : data as Record<string, unknown>[];
}

export async function countTable(table: string): Promise<number | null> {
  if (!supabase) return null;
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  return error ? null : count;
}

export const adminEmails = ((import.meta.env.VITE_ADMIN_EMAILS as string | undefined) || '')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
