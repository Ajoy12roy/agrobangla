export function load<T>(key: string, fb: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fb; } catch { return fb; } }
export function store(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { } }
export function toast(msg: string) { dispatchEvent(new CustomEvent('ab-toast', { detail: msg })); }
export function track(event: string) {
  const all = load<{ e: string; t: number }[]>('ab-analytics', []);
  store('ab-analytics', [...all, { e: event, t: Date.now() }].slice(-500));
}
export const validPhone = (s: string) => /^[+\d][\d\s-]{6,17}$/.test(s.trim());
export const validEmail = (s: string) => !s.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export function downloadCSV(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return false;
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
  return true;
}
export function referralCode() {
  let code = load<string>('ab-ref-code', '');
  if (!code) { code = 'AG' + Math.random().toString(36).slice(2, 8).toUpperCase(); store('ab-ref-code', code); }
  return code;
}
