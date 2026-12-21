import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DISTRICTS } from './data';
import { load, store, toast, referralCode } from './lib/pro';
import { queueItems, flushQueue, pushRecent, NotifEvent, RecentItem } from './lib/queue';

export type Lang = 'bn' | 'en';
export type GoPage = (p: string) => void;

const L = {
  bn: {
    search: 'খুঁজুন', searchPh: 'ফসল, জেলা, পাতা বা পণ্য খুঁজুন…', noResult: 'কিছু পাওয়া যায়নি। অন্য শব্দে চেষ্টা করুন।',
    recent: 'সম্প্রতি দেখা', pages: 'পাতা', crops: 'ফসল', districts: 'জেলা', listings: 'বাজারের পণ্য',
    notif: 'বিজ্ঞপ্তি', noNotif: 'নতুন বিজ্ঞপ্তি নেই।', markRead: 'সব পড়া হয়েছে', dueToday: 'আজকের কাজ', overdue: 'বাকি কাজ',
    priceHit: 'দামের সতর্কতা মিলেছে', queued: 'টি তথ্য পাঠানোর অপেক্ষায়', dataTitle: 'আমার তথ্য, ব্যাকআপ ও শেয়ার',
    dataText: 'এই ডিভাইসে সেভ করা সব তথ্য এক ফাইলে নামিয়ে রাখুন, দরকারে আবার তুলুন।',
    exportBtn: '⬇️ ব্যাকআপ নামান', importBtn: '⬆️ ব্যাকআপ তুলুন', imported: 'ব্যাকআপ তোলা হয়েছে। পাতা নতুন করে লোড হচ্ছে…',
    badFile: 'এই ফাইলটি AgroBangla ব্যাকআপ নয়।', shareTitle: 'AgroBangla শেয়ার করুন', copyLink: 'লিংক কপি করুন', copied: 'লিংক কপি হয়েছে।',
    online: 'অনলাইন', offline: 'অফলাইন — তথ্য সারিতে থাকবে', syncNow: 'এখন পাঠান', synced: 'টি তথ্য পাঠানো হয়েছে।',
    queueEmpty: 'পাঠানোর অপেক্ষায় কিছু নেই।', recentTitle: 'সম্প্রতি দেখা', noRecent: 'এখনো কিছু দেখা হয়নি।',
    qrNote: 'QR স্ক্যান করলে এই ওয়েবসাইট খুলবে।', reminderPage: 'কাজের তালিকা',
  },
  en: {
    search: 'Search', searchPh: 'Search crops, districts, pages or products…', noResult: 'Nothing found. Try another word.',
    recent: 'Recently viewed', pages: 'Pages', crops: 'Crops', districts: 'Districts', listings: 'Marketplace listings',
    notif: 'Notifications', noNotif: 'No new notifications.', markRead: 'Mark all read', dueToday: 'Due today', overdue: 'Overdue task',
    priceHit: 'Price alert matched', queued: 'item(s) waiting to send', dataTitle: 'My data, backup and sharing',
    dataText: 'Download everything saved on this device as one file, and restore it when needed.',
    exportBtn: '⬇️ Download backup', importBtn: '⬆️ Restore backup', imported: 'Backup restored. Reloading…',
    badFile: 'This file is not an AgroBangla backup.', shareTitle: 'Share AgroBangla', copyLink: 'Copy link', copied: 'Link copied.',
    online: 'Online', offline: 'Offline — data will queue', syncNow: 'Send now', synced: 'item(s) sent.',
    queueEmpty: 'Nothing waiting to send.', recentTitle: 'Recently viewed', noRecent: 'Nothing viewed yet.',
    qrNote: 'Scanning the QR opens this website.', reminderPage: 'Task list',
  },
};

const PAGES: { page: string; bn: string; en: string; icon: string; keys: string }[] = [
  { page: 'home', bn: 'হোম', en: 'Home', icon: '🏠', keys: 'home weather আবহাওয়া' },
  { page: 'ml', bn: 'ফসল বাছাই', en: 'Crop choice', icon: '🌾', keys: 'ml model soil মাটি মডেল' },
  { page: 'training', bn: 'এমএল ট্রেনিং', en: 'ML training', icon: '🎬', keys: 'training video প্রশিক্ষণ' },
  { page: 'planner', bn: 'ফসল পরিকল্পনা', en: 'Crop planner', icon: '🗓️', keys: 'planner season মৌসুম calendar' },
  { page: 'market', bn: 'বাজার দর ও মার্কেটপ্লেস', en: 'Market and marketplace', icon: '🧺', keys: 'market price sell buy দাম বিক্রি' },
  { page: 'community', bn: 'কৃষক সমাজ', en: 'Farmer community', icon: '👨‍🌾', keys: 'community question expert story প্রশ্ন বিশেষজ্ঞ গল্প' },
  { page: 'tools', bn: 'স্মার্ট চাষের সরঞ্জাম', en: 'Smart farming tools', icon: '🛠️', keys: 'tools soil score fertilizer weather chart সার মাটির স্কোর' },
  { page: 'profile', bn: 'আমার প্রোফাইল', en: 'My profile', icon: '👤', keys: 'profile plot login প্রোফাইল জমি' },
  { page: 'more', bn: 'জেলা, মাটি ও সেবা', en: 'Districts, soil and services', icon: '🗺️', keys: 'district soil disease জেলা রোগ' },
  { page: 'business', bn: 'ব্যবসার জন্য', en: 'For business', icon: '🏢', keys: 'business demo client ব্যবসা' },
];

interface Hit { id: string; icon: string; label: string; sub: string; page: string; cropIndex?: number; }

export function GlobalSearch({ lang, go, crops, openCrop }: { lang: Lang; go: GoPage; crops: { bn: string; en: string; icon: string; page?: string; cropIndex?: number }[]; openCrop: (i: number) => void }) {
  const t = L[lang];
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); }
      if (e.key === 'Escape') setOpen(false);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => inputRef.current?.focus(), 60); } }, [open]);

  const hits = useMemo<Hit[]>(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    const out: Hit[] = [];
    PAGES.forEach((p) => {
      if (`${p.bn} ${p.en} ${p.keys}`.toLowerCase().includes(needle)) out.push({ id: `p-${p.page}`, icon: p.icon, label: lang === 'bn' ? p.bn : p.en, sub: t.pages, page: p.page });
    });
    crops.forEach((c, i) => {
      if (`${c.bn} ${c.en}`.toLowerCase().includes(needle)) out.push({ id: `c-${i}-${c.en}`, icon: c.icon, label: lang === 'bn' ? c.bn : c.en, sub: t.crops, page: c.page || 'planner', cropIndex: c.cropIndex });
    });
    DISTRICTS.forEach((d) => {
      if (`${d.bn} ${d.en}`.toLowerCase().includes(needle)) out.push({ id: `d-${d.en}`, icon: '📍', label: lang === 'bn' ? d.bn : d.en, sub: t.districts, page: 'more' });
    });
    load<{ crop: string; district: string; price: number }[]>('ab-listings', []).forEach((x, i) => {
      if (`${x.crop} ${x.district}`.toLowerCase().includes(needle)) out.push({ id: `l-${i}`, icon: '🧺', label: `${x.crop} · ${x.district}`, sub: `${t.listings} · ৳${x.price}/kg`, page: 'market' });
    });
    return out.slice(0, 14);
  }, [q, lang, crops, t]);

  const recent = load<RecentItem[]>('ab-recent', []);
  const recentSearches = load<string[]>('ab-recent-searches', []);
  const choose = (hit: Hit) => {
    if (q.trim()) store('ab-recent-searches', [q.trim(), ...recentSearches.filter((x) => x !== q.trim())].slice(0, 8));
    pushRecent(hit.label, hit.page);
    setOpen(false);
    if (hit.cropIndex !== undefined) openCrop(hit.cropIndex); else go(hit.page);
  };

  return (
    <>
      <button className="v12-icon-btn" onClick={() => setOpen(true)} aria-label={t.search} title={`${t.search} (Ctrl+K)`}>🔍</button>
      {open && (
        <div className="v12-overlay" onClick={() => setOpen(false)}>
          <div className="v12-search" role="dialog" aria-modal="true" aria-label={t.search} onClick={(e) => e.stopPropagation()}>
            <input ref={inputRef} type="search" value={q} placeholder={t.searchPh} aria-label={t.search}
              onChange={(e) => { setQ(e.target.value); setActive(0); }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                if (e.key === 'Enter' && hits[active]) choose(hits[active]);
              }} />
            {!q.trim() && recentSearches.length > 0 && (
              <div className="v12-hits"><p className="v12-hits-head">{lang === 'bn' ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent searches'}</p>
                {recentSearches.map((r) => <button key={r} onClick={() => setQ(r)}><span>🔎</span><strong>{r}</strong></button>)}
                <button onClick={() => { store('ab-recent-searches', []); setQ(' '); setTimeout(() => setQ(''), 0); }}><span>🧹</span><strong>{lang === 'bn' ? 'অনুসন্ধানের ইতিহাস মুছুন' : 'Clear search history'}</strong></button>
              </div>)}
            {!q.trim() && recent.length > 0 && (
              <div className="v12-hits"><p className="v12-hits-head">{t.recent}</p>
                {recent.map((r) => <button key={r.label + r.at} onClick={() => { setOpen(false); go(r.page); }}><span>🕘</span><strong>{r.label}</strong></button>)}
              </div>)}
            {q.trim() && (
              <div className="v12-hits" role="listbox">
                {hits.length === 0 && <p className="v12-empty">{t.noResult}</p>}
                {hits.map((h, i) => (
                  <button key={h.id} role="option" aria-selected={i === active} className={i === active ? 'on' : ''}
                    onMouseEnter={() => setActive(i)} onClick={() => choose(h)}>
                    <span>{h.icon}</span><strong>{h.label}</strong><small>{h.sub}</small>
                  </button>))}
              </div>)}
          </div>
        </div>)}
    </>
  );
}

interface Notif { id: string; icon: string; text: string; page: string; }

export function NotificationBell({ lang, go, weatherWarn }: { lang: Lang; go: GoPage; weatherWarn: string | null }) {
  const t = L[lang];
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);
  useEffect(() => {
    const upd = () => setTick((x) => x + 1);
    const close = () => setOpen(false);
    addEventListener('ab-notif-updated', upd);
    addEventListener('ab-queue-updated', upd);
    addEventListener('hashchange', close);
    return () => { removeEventListener('ab-notif-updated', upd); removeEventListener('ab-queue-updated', upd); removeEventListener('hashchange', close); };
  }, []);

  const items = useMemo<Notif[]>(() => {
    const out: Notif[] = [];
    const today = new Date().toISOString().slice(0, 10);
    load<{ id: number; what: string; date: string; done: boolean }[]>('ab-reminders', [])
      .filter((r) => !r.done && r.date <= today)
      .forEach((r) => out.push({ id: `rem-${r.id}-${r.date}`, icon: '⏰', text: `${r.date === today ? t.dueToday : t.overdue}: ${r.what}`, page: 'home' }));
    const prices = load<{ product: string; perKg?: number; price: number }[]>('ab-prices', []);
    load<{ id: number; crop: string; above: number }[]>('ab-price-alerts', []).forEach((a) => {
      const hit = prices.find((p) => p.product.toLowerCase().includes(a.crop.toLowerCase()) && (p.perKg ?? p.price) >= a.above);
      if (hit) out.push({ id: `price-${a.id}-${hit.perKg ?? hit.price}`, icon: '💰', text: `${t.priceHit}: ${a.crop} ৳${hit.perKg ?? hit.price}/kg`, page: 'market' });
    });
    if (weatherWarn) out.push({ id: `wx-${today}-${weatherWarn}`, icon: '🌦️', text: weatherWarn, page: 'home' });
    load<NotifEvent[]>('ab-notif-events', []).slice(0, 10)
      .forEach((e) => out.push({ id: `ev-${e.id}`, icon: e.icon, text: lang === 'bn' ? e.bn : e.en, page: e.page }));
    const queued = queueItems().length;
    if (queued > 0) out.push({ id: `queue-${queued}`, icon: '📤', text: `${queued} ${t.queued}`, page: 'profile' });
    return out;
  }, [lang, weatherWarn, t]);

  const read = load<string[]>('ab-notif-read', []);
  const unread = items.filter((i) => !read.includes(i.id)).length;
  const markAll = () => { store('ab-notif-read', [...new Set([...read, ...items.map((i) => i.id)])].slice(-200)); setTick((x) => x + 1); };

  return (
    <span className="v12-bell-wrap">
      <button className="v12-icon-btn" onClick={() => setOpen(!open)} aria-label={t.notif} aria-expanded={open} title={t.notif}>
        🔔{unread > 0 && <span className="v12-badge">{unread}</span>}
      </button>
      {open && (
        <div className="v12-notif-panel" role="dialog" aria-label={t.notif}>
          <div className="v12-notif-head"><strong>{t.notif}</strong>
            {items.length > 0 && <button className="mini-btn" onClick={markAll}>{t.markRead}</button>}</div>
          {items.length === 0 && <p className="v12-empty">{t.noNotif}</p>}
          {items.map((i) => (
            <button key={i.id} className={`v12-notif-item${read.includes(i.id) ? ' read' : ''}`}
              onClick={() => { store('ab-notif-read', [...new Set([...read, i.id])].slice(-200)); setOpen(false); go(i.page); }}>
              <span>{i.icon}</span><span>{i.text}</span>
            </button>))}
        </div>)}
    </span>
  );
}

const BACKUP_KEYS = ['ab-profile', 'ab-plots', 'ab-ml-history', 'ab-listings', 'ab-prices', 'ab-price-alerts', 'ab-reminders', 'ab-reviews', 'ab-feedback', 'ab-inquiries', 'ab-community', 'ab-stories', 'ab-fav-crops', 'ab-fav-districts', 'ab-fav-listings', 'ab-settings', 'ab-recent'];

export function DataSection({ lang, go }: { lang: Lang; go: GoPage }) {
  const t = L[lang];
  const [online, setOnline] = useState(navigator.onLine);
  const [queued, setQueued] = useState(queueItems().length);
  const fileRef = useRef<HTMLInputElement>(null);
  const shareUrl = `${location.origin}${location.pathname}?ref=${referralCode()}`;

  useEffect(() => {
    const on = () => { setOnline(true); flushQueue().then(() => setQueued(queueItems().length)); };
    const off = () => setOnline(false);
    const upd = () => setQueued(queueItems().length);
    addEventListener('online', on); addEventListener('offline', off); addEventListener('ab-queue-updated', upd);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); removeEventListener('ab-queue-updated', upd); };
  }, []);

  const exportBackup = () => {
    const data: Record<string, unknown> = { app: 'AgroBangla', version: '12.0.0', exportedAt: new Date().toISOString() };
    BACKUP_KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v) { try { data[k] = JSON.parse(v); } catch { data[k] = v; } } });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'agrobangla-backup.json'; a.click(); URL.revokeObjectURL(a.href);
  };

  const importBackup = (file: File) => {
    file.text().then((text) => {
      try {
        const data = JSON.parse(text) as Record<string, unknown>;
        if (data.app !== 'AgroBangla') { toast(t.badFile); return; }
        BACKUP_KEYS.forEach((k) => { if (k in data) store(k, data[k]); });
        toast(t.imported);
        setTimeout(() => location.reload(), 900);
      } catch { toast(t.badFile); }
    }).catch(() => toast(t.badFile));
  };

  const recent = load<RecentItem[]>('ab-recent', []);

  return (
    <section className="section">
      <div className="panel pro-panel v12-data">
        <h3>💾 {t.dataTitle}</h3>
        <p className="lead small">{t.dataText}</p>
        <p className="v12-sync"><span className={online ? 'v12-dot on' : 'v12-dot'} /> {online ? t.online : t.offline}
          {' · '}{queued > 0 ? `${queued} ${t.queued}` : t.queueEmpty}
          {queued > 0 && <button className="mini-btn" onClick={() => flushQueue().then((n) => { setQueued(queueItems().length); toast(`${n} ${t.synced}`); })}>{t.syncNow}</button>}</p>
        <div className="row action-row">
          <button className="primary" onClick={exportBackup}>{t.exportBtn}</button>
          <button className="ghost dark" onClick={() => fileRef.current?.click()}>{t.importBtn}</button>
          <input ref={fileRef} type="file" accept="application/json" hidden aria-label={t.importBtn}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ''; }} />
        </div>
        <div className="v12-share">
          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(shareUrl)}`} alt="QR" loading="lazy" width={120} height={120} />
          <div>
            <h4>{t.shareTitle}</h4>
            <p className="v12-share-url">{shareUrl}</p>
            <small>{t.qrNote}</small>
            <div className="row action-row">
              <button className="ghost dark small-btn" onClick={() => { navigator.clipboard?.writeText(shareUrl).then(() => toast(t.copied)).catch(() => toast(shareUrl)); }}>{t.copyLink}</button>
              <a className="ghost dark small-btn v12-share-a" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(shareUrl)}`}>WhatsApp</a>
              <a className="ghost dark small-btn v12-share-a" target="_blank" rel="noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}>Facebook</a>
            </div>
          </div>
        </div>
        <h4>🕘 {t.recentTitle}</h4>
        {recent.length === 0 ? <p className="v12-empty">{t.noRecent}</p> : (
          <div className="v12-recent">{recent.map((r) => <button key={r.label + r.at} className="crop-chip" onClick={() => go(r.page)}>{r.label}</button>)}</div>)}
      </div>
    </section>
  );
}
