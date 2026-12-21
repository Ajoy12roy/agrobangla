import { insertPublic, supabaseReady } from './supabase';
import { load, store } from './pro';

export interface QueueItem { id: number; table: string; row: Record<string, unknown>; at: number; }

export function queueItems(): QueueItem[] { return load<QueueItem[]>('ab-sync-queue', []); }

function saveQueue(items: QueueItem[]) {
  store('ab-sync-queue', items);
  dispatchEvent(new Event('ab-queue-updated'));
}

export async function submitOrQueue(table: string, row: Record<string, unknown>): Promise<'sent' | 'queued' | 'local'> {
  if (!supabaseReady) return 'local';
  if (!navigator.onLine) {
    saveQueue([...queueItems(), { id: Date.now() + Math.random(), table, row, at: Date.now() }]);
    return 'queued';
  }
  const ok = await insertPublic(table, row).catch(() => false);
  if (ok) return 'sent';
  saveQueue([...queueItems(), { id: Date.now() + Math.random(), table, row, at: Date.now() }]);
  return 'queued';
}

export async function flushQueue(): Promise<number> {
  if (!supabaseReady || !navigator.onLine) return 0;
  const items = queueItems();
  if (!items.length) return 0;
  const left: QueueItem[] = [];
  let sent = 0;
  for (const item of items) {
    const ok = await insertPublic(item.table, item.row).catch(() => false);
    if (ok) sent += 1; else left.push(item);
  }
  saveQueue(left);
  return sent;
}

export interface NotifEvent { id: number; icon: string; bn: string; en: string; page: string; at: number; }

export function notifyEvent(icon: string, bn: string, en: string, page: string) {
  const all = load<NotifEvent[]>('ab-notif-events', []);
  store('ab-notif-events', [{ id: Date.now() + Math.random(), icon, bn, en, page, at: Date.now() }, ...all].slice(0, 30));
  dispatchEvent(new Event('ab-notif-updated'));
}

export interface RecentItem { label: string; page: string; at: number; }

export function pushRecent(label: string, page: string) {
  const all = load<RecentItem[]>('ab-recent', []);
  store('ab-recent', [{ label, page, at: Date.now() }, ...all.filter((r) => r.label !== label)].slice(0, 8));
}
