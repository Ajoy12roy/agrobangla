import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseReady = Boolean(url && anonKey && url.startsWith('https://'));
export const supabase: SupabaseClient | null = supabaseReady ? createClient(url!, anonKey!) : null;

export async function signUp(email: string, password: string, name: string) {
  if (!supabase) return { error: 'local-demo' };
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
  if (!error && data.user) {
    await supabase.from('profiles').upsert({ id: data.user.id, name, email });
  }
  return { error: error?.message || null };
}

export async function signIn(email: string, password: string) {
  if (!supabase) return { error: 'local-demo' };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error: error?.message || null };
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut();
}

export async function currentUserEmail(): Promise<string | null> {
  if (!supabase) return null;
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
