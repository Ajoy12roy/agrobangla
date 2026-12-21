import React, { useEffect, useMemo, useState } from 'react';
import { load, store, toast } from './lib/pro';
import { CROP_NAMES } from './ml/predict';
import type { Lang } from './V12';

const num = (v: number | string, lang: Lang) => lang === 'en' ? String(v) : String(v).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
const cropLabel = (c: string, lang: Lang) => CROP_NAMES[c] ? (lang === 'bn' ? CROP_NAMES[c].bn : CROP_NAMES[c].en) : c;
function seasonName(lang: Lang) {
  const m = new Date().getMonth() + 1;
  if (m >= 11 || m <= 3) return lang === 'bn' ? 'রবি' : 'Rabi';
  if (m >= 4 && m <= 6) return lang === 'bn' ? 'খরিফ-১' : 'Kharif-1';
  return lang === 'bn' ? 'খরিফ-২' : 'Kharif-2';
}
function useTick(events: string[]) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const upd = () => setTick((x) => x + 1);
    events.forEach((e) => addEventListener(e, upd));
    addEventListener('storage', upd);
    return () => { events.forEach((e) => removeEventListener(e, upd)); removeEventListener('storage', upd); };
  }, []);
  return tick;
}

interface FeedItem { id: string; icon: string; text: string; when: string; page: string; }
export function ActivityAndNext({ lang, go }: { lang: Lang; go: (p: string) => void }) {
  useTick(['ab-ml-updated', 'ab-profile-updated', 'ab-notif-updated']);
  const bn = lang === 'bn';
  const history = load<{ id: number; date: string; top: { crop: string; probability: number }[] }[]>('ab-ml-history', []);
  const listings = load<{ id: number; crop: string; price: number }[]>('ab-listings', []);
  const reminders = load<{ id: number; what: string; date: string; done: boolean }[]>('ab-reminders', []);
  const questions = load<{ id: number; title: string; answers: unknown[] }[]>('ab-community', []);
  const prices = load<{ product: string; price: number; perKg?: number; market: string; date: string }[]>('ab-prices', []);
  const plots = load<{ name: string }[]>('ab-plots', []);
  const profile = load<{ name?: string; phone?: string; village?: string }>('ab-profile', {});
  const today = new Date().toISOString().slice(0, 10);
  const due = reminders.filter((r) => !r.done && r.date <= today);
  const feed: FeedItem[] = [
    ...history.slice(0, 3).map((h) => ({ id: 'ml' + h.id, icon: '🤖', page: 'ml', when: h.date, text: bn ? `ফসল বাছাই: ${h.top[0] ? cropLabel(h.top[0].crop, lang) : ''} ${h.top[0] ? num((h.top[0].probability * 100).toFixed(0), lang) + '%' : ''}` : `Crop choice: ${h.top[0] ? cropLabel(h.top[0].crop, lang) : ''} ${h.top[0] ? (h.top[0].probability * 100).toFixed(0) + '%' : ''}` })),
    ...listings.slice(0, 3).map((l) => ({ id: 'li' + l.id, icon: '🧺', page: 'market', when: new Date(l.id).toISOString().slice(0, 10), text: bn ? `বিজ্ঞাপন: ${l.crop} — ${num(l.price, lang)} টাকা` : `Listing: ${l.crop} — ${l.price} taka` })),
    ...reminders.slice(0, 3).map((r) => ({ id: 're' + r.id, icon: r.done ? '✅' : '⏰', page: 'tools', when: r.date, text: bn ? `কাজ: ${r.what}` : `Task: ${r.what}` })),
    ...questions.slice(0, 3).map((q) => ({ id: 'q' + q.id, icon: '👨‍🌾', page: 'community', when: new Date(q.id).toISOString().slice(0, 10), text: bn ? `প্রশ্ন: ${q.title} (${num(q.answers.length, lang)} উত্তর)` : `Question: ${q.title} (${q.answers.length} answers)` })),
    ...prices.slice(0, 3).map((p, i) => ({ id: 'pr' + i + p.date, icon: '💰', page: 'market', when: p.date, text: bn ? `দাম: ${p.product} ${num(p.perKg ?? p.price, lang)} টাকা/কেজি · ${p.market}` : `Price: ${p.product} ${p.perKg ?? p.price} taka/kg · ${p.market}` })),
  ].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 6);
  const next: { icon: string; title: string; text: string; page: string; btn: string } =
    due.length ? { icon: '⏰', page: 'tools', title: bn ? 'আজকের কাজ বাকি আছে' : 'A task is due today', text: due.map((r) => r.what).join(', '), btn: bn ? 'কাজ দেখুন' : 'View tasks' }
    : !profile.name ? { icon: '👤', page: 'profile', title: bn ? 'প্রোফাইল সম্পূর্ণ করুন' : 'Complete your profile', text: bn ? 'নাম, গ্রাম ও মোবাইল দিলে পরামর্শ আরো ব্যক্তিগত হবে।' : 'Name, village and mobile make advice more personal.', btn: bn ? 'প্রোফাইলে যান' : 'Go to profile' }
    : plots.length === 0 ? { icon: '🌱', page: 'profile', title: bn ? 'প্রথম জমি যোগ করুন' : 'Add your first plot', text: bn ? `${seasonName(lang)} মৌসুম চলছে। জমি যোগ করলে ফসল পরিকল্পনা পাবেন।` : `${seasonName(lang)} season is on. Add a plot to get a crop plan.`, btn: bn ? 'জমি যোগ করুন' : 'Add plot' }
    : history.length === 0 ? { icon: '🤖', page: 'ml', title: bn ? 'মাটির জন্য ফসল বাছুন' : 'Choose a crop for your soil', text: bn ? 'সাতটি মান বসালেই সেরা ফসল জানা যাবে।' : 'Enter seven values to find the best crop.', btn: bn ? 'ফসল বাছাই' : 'Choose crop' }
    : prices.length === 0 ? { icon: '💰', page: 'market', title: bn ? 'আজকের বাজার দর লিখুন' : 'Record today’s market price', text: bn ? 'দাম লিখলে trend আর সেরা দাম দেখা যাবে।' : 'Recording prices shows trends and the best price.', btn: bn ? 'বাজারে যান' : 'Go to market' }
    : listings.length === 0 ? { icon: '🧺', page: 'market', title: bn ? 'ফসল বিক্রির বিজ্ঞাপন দিন' : 'Post a selling listing', text: bn ? 'ক্রেতা সরাসরি ফোনে যোগাযোগ করতে পারবে।' : 'Buyers can contact you directly by phone.', btn: bn ? 'বিজ্ঞাপন দিন' : 'Post listing' }
    : { icon: '🌟', page: 'community', title: bn ? 'অভিজ্ঞতা শেয়ার করুন' : 'Share your experience', text: bn ? `${seasonName(lang)} মৌসুমে আপনার চাষের গল্প অন্য কৃষককে সাহায্য করবে।` : `Your ${seasonName(lang)} story can help another farmer.`, btn: bn ? 'কৃষক সমাজ' : 'Community' };
  return (
    <div className="v15-grid">
      <div className="panel pro-panel v15-card">
        <h3>🎯 {bn ? 'পরবর্তী সেরা কাজ' : 'Next best action'}</h3>
        <p className="v15-next"><span aria-hidden="true">{next.icon}</span><strong>{next.title}</strong></p>
        <p className="lead small">{next.text}</p>
        <button className="primary" onClick={() => go(next.page)}>{next.btn}</button>
      </div>
      <div className="panel pro-panel v15-card">
        <h3>🕒 {bn ? 'সাম্প্রতিক কার্যক্রম' : 'Recent activity'}</h3>
        {feed.length === 0
          ? <p className="lead small">{bn ? 'ফসল বাছাই, জমি বা বিজ্ঞাপন যোগ করলেই এখানে দেখা যাবে।' : 'Predict a crop, add a plot or post a listing and it will appear here.'}</p>
          : <ul className="v15-feed">{feed.map((f) => (
            <li key={f.id}><button onClick={() => go(f.page)}><span aria-hidden="true">{f.icon}</span><span>{f.text}</span><small>{num(f.when, lang)}</small></button></li>))}</ul>}
      </div>
    </div>
  );
}

export function PriceTrendCard({ lang }: { lang: Lang }) {
  const bn = lang === 'bn';
  const prices = load<{ product: string; price: number; perKg?: number; market: string; date: string }[]>('ab-prices', []);
  const products = useMemo(() => [...new Set(prices.map((p) => p.product))], []);
  const [sel, setSel] = useState(products[0] || '');
  const rows = prices.filter((p) => p.product === sel).slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  const vals = rows.map((r) => r.perKg ?? r.price);
  const best = rows.length ? rows.reduce((a, b) => ((b.perKg ?? b.price) > (a.perKg ?? a.price) ? b : a)) : null;
  const low = rows.length ? rows.reduce((a, b) => ((b.perKg ?? b.price) < (a.perKg ?? a.price) ? b : a)) : null;
  const min = Math.min(...vals, 0), max = Math.max(...vals, 1);
  const points = vals.map((v, i) => `${vals.length === 1 ? 150 : (i / (vals.length - 1)) * 300},${86 - ((v - min) / Math.max(1, max - min)) * 72}`).join(' ');
  return (
    <section className="section v15-section"><div className="panel pro-panel">
      <h3>📈 {bn ? 'দামের ধারা ও সেরা দাম' : 'Price trend and best price'}</h3>
      {products.length === 0
        ? <p className="lead small">{bn ? 'উপরে নিজের বাজারের দাম যোগ করলেই এখানে ধারা ও সেরা দাম দেখা যাবে।' : 'Add your market prices above and the trend with the best price will appear here.'}</p>
        : (<>
          <div className="row v15-chips">{products.map((p) => (
            <button key={p} className={sel === p ? 'chip on' : 'chip'} aria-pressed={sel === p} onClick={() => setSel(p)}>{p}</button>))}</div>
          <svg className="v15-spark" viewBox="0 0 300 96" role="img" aria-label={bn ? 'দামের ধারা' : 'Price trend'}>
            <polyline points={points} fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {vals.map((v, i) => <circle key={i} cx={vals.length === 1 ? 150 : (i / (vals.length - 1)) * 300} cy={86 - ((v - min) / Math.max(1, max - min)) * 72} r="4" />)}
          </svg>
          <div className="v15-price-grid">
            <p>🏆 <strong>{bn ? 'সেরা বিক্রির দাম' : 'Best selling price'}:</strong> {best ? `${num(best.perKg ?? best.price, lang)} ${bn ? 'টাকা/কেজি' : 'taka/kg'} · ${best.market} · ${num(best.date, lang)}` : '—'}</p>
            <p>🛒 <strong>{bn ? 'সবচেয়ে কম দাম' : 'Lowest price'}:</strong> {low ? `${num(low.perKg ?? low.price, lang)} ${bn ? 'টাকা/কেজি' : 'taka/kg'} · ${low.market} · ${num(low.date, lang)}` : '—'}</p>
          </div>
        </>)}
    </div></section>
  );
}

export function MlActionPlan({ lang }: { lang: Lang }) {
  useTick(['ab-ml-updated']);
  const bn = lang === 'bn';
  const history = load<{ top: { crop: string; probability: number }[] }[]>('ab-ml-history', []);
  const top = history[0]?.top[0];
  const key = top ? `ab-action-plan-${top.crop}` : 'ab-action-plan';
  const [done, setDone] = useState<boolean[]>(() => load(key, []));
  useEffect(() => { setDone(load(key, [])); }, [key]);
  if (!top) return (
    <section className="section v15-section"><div className="panel pro-panel">
      <h3>🗂️ {bn ? 'চাষের কর্মপরিকল্পনা' : 'Farming action plan'}</h3>
      <p className="lead small">{bn ? 'ফসল খুঁজলেই সেরা ফসলের ধাপে ধাপে কর্মপরিকল্পনা এখানে তৈরি হবে।' : 'Find a crop and a step-by-step action plan for the best crop will be created here.'}</p>
    </div></section>
  );
  const name = cropLabel(top.crop, lang);
  const steps = bn ? [
    `জমি প্রস্তুত করুন ও মাটি পরীক্ষার মান আবার যাচাই করুন (${name})`,
    'বীজ/চারা সংগ্রহ করুন, বপনের তারিখ ঠিক করুন',
    'সার পরিকল্পনা অনুযায়ী ভাগ করে প্রয়োগ করুন',
    'সেচের সময়সূচি ঠিক করুন, পানি জমতে দেবেন না',
    'প্রতি সপ্তাহে পাতা ও পোকা পরীক্ষা করুন',
    'ফসল তোলার আগে বাজার দর যাচাই করে বিক্রির পরিকল্পনা করুন',
  ] : [
    `Prepare the land and recheck soil values (${name})`,
    'Collect seed/seedlings and fix the sowing date',
    'Apply fertilizer in splits as planned',
    'Set an irrigation schedule; avoid waterlogging',
    'Check leaves and pests every week',
    'Check market prices before harvest and plan the sale',
  ];
  const toggle = (i: number) => { const next = steps.map((_, j) => j === i ? !done[j] : Boolean(done[j])); setDone(next); store(key, next); };
  const doneCount = steps.filter((_, i) => done[i]).length;
  return (
    <section className="section v15-section"><div className="panel pro-panel">
      <h3>🗂️ {bn ? 'চাষের কর্মপরিকল্পনা' : 'Farming action plan'} — {name}</h3>
      <p className="lead small">{bn ? `${num(doneCount, lang)}/${num(steps.length, lang)} ধাপ সম্পন্ন` : `${doneCount}/${steps.length} steps done`}</p>
      <div className="bar" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={steps.length}><i style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
      <ul className="v15-steps">{steps.map((s, i) => (
        <li key={s}><label className="check"><input type="checkbox" checked={Boolean(done[i])} onChange={() => toggle(i)} /> <span className={done[i] ? 'v15-done' : ''}>{s}</span></label></li>))}</ul>
      <div className="row action-row">
        <button className="ghost dark small-btn" onClick={() => { const next = steps.map(() => false); setDone(next); store(key, next); }}>{bn ? 'আবার শুরু করুন' : 'Reset plan'}</button>
        <button className="ghost dark small-btn" onClick={async () => { const text = `${name}\n` + steps.map((s, i) => `${done[i] ? '✅' : '⬜'} ${s}`).join('\n'); try { await navigator.clipboard.writeText(text); toast(bn ? 'কর্মপরিকল্পনা কপি হয়েছে ✓' : 'Action plan copied ✓'); } catch { toast(bn ? 'কপি হয়নি।' : 'Copy failed.'); } }}>{bn ? 'কপি করুন' : 'Copy'}</button>
      </div>
    </div></section>
  );
}

export function ProfileBadgesCard({ lang }: { lang: Lang }) {
  useTick(['ab-profile-updated', 'ab-ml-updated']);
  const bn = lang === 'bn';
  const profile = load<{ name?: string; village?: string; district?: string; phone?: string; photo?: string }>('ab-profile', {});
  const plots = load<unknown[]>('ab-plots', []);
  const history = load<unknown[]>('ab-ml-history', []);
  const listings = load<unknown[]>('ab-listings', []);
  const questions = load<unknown[]>('ab-community', []);
  const reviews = load<unknown[]>('ab-reviews', []);
  const fields = [profile.name, profile.village, profile.district, profile.phone, profile.photo];
  const pct = Math.round((fields.filter(Boolean).length / fields.length) * 100);
  const badges: [string, string, boolean][] = [
    ['🌱', bn ? 'প্রথম জমি' : 'First plot', plots.length > 0],
    ['🤖', bn ? 'ফসল বাছাই করেছেন' : 'Crop predicted', history.length > 0],
    ['🧺', bn ? 'বিক্রেতা' : 'Seller', listings.length > 0],
    ['👨‍🌾', bn ? 'সমাজে সক্রিয়' : 'Community active', questions.length > 0],
    ['⭐', bn ? 'মতামত দিয়েছেন' : 'Reviewer', reviews.length > 0],
    ['🏅', bn ? 'সম্পূর্ণ প্রোফাইল' : 'Complete profile', pct === 100],
  ];
  const cardText = `${bn ? 'এগ্রোবাংলা কৃষক কার্ড' : 'AgroBangla Farmer Card'}\n${profile.name || (bn ? 'কৃষক' : 'Farmer')}\n${profile.village ? profile.village + ', ' : ''}${profile.district || ''}\n${profile.phone || ''}\n${location.origin}${location.pathname}`;
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(cardText)}`;
  const printCard = () => {
    const w = window.open('', '_blank');
    if (!w) { toast(bn ? 'প্রিন্ট উইন্ডো খোলেনি।' : 'Print window did not open.'); return; }
    w.document.write(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${bn ? 'কৃষক কার্ড' : 'Farmer card'}</title><style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:90vh}.card{border:2px solid #1c7c43;border-radius:18px;padding:28px 34px;text-align:center;color:#14301f}h1{color:#14532d;margin:4px 0}</style></head><body><div class="card"><h1>🌾 ${bn ? 'এগ্রোবাংলা' : 'AgroBangla'}</h1><h2>${profile.name || (bn ? 'কৃষক' : 'Farmer')}</h2><p>${profile.village ? profile.village + ', ' : ''}${profile.district || ''}<br>${profile.phone || ''}</p><img src="${qr}" width="180" height="180" alt="QR"></div><script>setTimeout(()=>print(),500)<\/script></body></html>`);
    w.document.close();
  };
  const shareCard = async () => {
    if (navigator.share) { try { await navigator.share({ title: bn ? 'কৃষক কার্ড' : 'Farmer card', text: cardText }); return; } catch { } }
    try { await navigator.clipboard.writeText(cardText); toast(bn ? 'কার্ডের তথ্য কপি হয়েছে ✓' : 'Card details copied ✓'); } catch { toast(bn ? 'কপি হয়নি।' : 'Copy failed.'); }
  };
  return (
    <div className="v15-grid">
      <div className="panel pro-panel v15-card">
        <h3>🏅 {bn ? 'প্রোফাইল ও অর্জন' : 'Profile and badges'}</h3>
        <p className="lead small">{bn ? `প্রোফাইল সম্পূর্ণ: ${num(pct, lang)}%` : `Profile completeness: ${pct}%`}</p>
        <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
        <div className="row v15-badges">{badges.map(([icon, label, earned]) => (
          <span key={label} className={earned ? 'v15-badge earned' : 'v15-badge'} title={earned ? label : (bn ? 'এখনো অর্জন হয়নি' : 'Not earned yet')}>{icon} {label}</span>))}</div>
      </div>
      <div className="panel pro-panel v15-card v15-farmer-card">
        <h3>🪪 {bn ? 'কৃষক কার্ড' : 'Farmer card'}</h3>
        <div className="v15-card-body">
          <div><strong>{profile.name || (bn ? 'কৃষক' : 'Farmer')}</strong>
            <p>{profile.village ? profile.village + ', ' : ''}{profile.district || ''}{profile.phone ? <><br />{num(profile.phone, lang)}</> : null}</p></div>
          <img src={qr} width="96" height="96" alt="QR" loading="lazy" decoding="async" />
        </div>
        <div className="row action-row">
          <button className="primary" onClick={printCard}>🖨️ {bn ? 'প্রিন্ট করুন' : 'Print'}</button>
          <button className="ghost dark" onClick={shareCard}>↗ {bn ? 'শেয়ার করুন' : 'Share'}</button>
        </div>
      </div>
    </div>
  );
}

export function ShortcutsAndQuick({ lang, go }: { lang: Lang; go: (p: string) => void }) {
  const bn = lang === 'bn';
  const [help, setHelp] = useState(false);
  const [quick, setQuick] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (typing) return;
      if (e.key === '?') { e.preventDefault(); setHelp((v) => !v); return; }
      if (e.key === 'Escape') { setHelp(false); setQuick(false); return; }
      if (e.altKey) {
        const map: Record<string, string> = { h: 'home', m: 'ml', p: 'planner', b: 'market', c: 'community', t: 'tools', u: 'profile' };
        const page = map[e.key.toLowerCase()];
        if (page) { e.preventDefault(); go(page); }
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [go]);
  const rows: [string, string][] = bn ? [
    ['Ctrl + K', 'অনুসন্ধান'], ['?', 'এই সাহায্য'], ['Alt + H', 'হোম'], ['Alt + M', 'ফসল বাছাই'],
    ['Alt + P', 'ফসল পরিকল্পনা'], ['Alt + B', 'বাজার দর'], ['Alt + C', 'কৃষক সমাজ'], ['Alt + T', 'স্মার্ট সরঞ্জাম'], ['Alt + U', 'আমার প্রোফাইল'], ['Esc', 'বন্ধ করুন'],
  ] : [
    ['Ctrl + K', 'Search'], ['?', 'This help'], ['Alt + H', 'Home'], ['Alt + M', 'Crop choice'],
    ['Alt + P', 'Crop planner'], ['Alt + B', 'Market prices'], ['Alt + C', 'Community'], ['Alt + T', 'Smart tools'], ['Alt + U', 'My profile'], ['Esc', 'Close'],
  ];
  const actions: [string, string, string][] = bn ? [
    ['🌾', 'ফসল বাছাই', 'ml'], ['💰', 'বাজার দর', 'market'], ['👨‍🌾', 'কৃষক সমাজ', 'community'], ['🧰', 'স্মার্ট সরঞ্জাম', 'tools'], ['👤', 'আমার প্রোফাইল', 'profile'],
  ] : [
    ['🌾', 'Crop choice', 'ml'], ['💰', 'Market prices', 'market'], ['👨‍🌾', 'Community', 'community'], ['🧰', 'Smart tools', 'tools'], ['👤', 'My profile', 'profile'],
  ];
  return (<>
    {help && (
      <div className="modal-backdrop" onClick={() => setHelp(false)}>
        <div className="crop-modal v15-help" role="dialog" aria-modal="true" aria-label={bn ? 'কীবোর্ড শর্টকাট' : 'Keyboard shortcuts'} onClick={(e) => e.stopPropagation()}>
          <button className="modal-close" aria-label={bn ? 'বন্ধ করুন' : 'Close'} onClick={() => setHelp(false)}>✕</button>
          <h3>⌨️ {bn ? 'কীবোর্ড শর্টকাট' : 'Keyboard shortcuts'}</h3>
          <table className="profile-table"><tbody>{rows.map(([k, v]) => <tr key={k}><td><kbd>{k}</kbd></td><td>{v}</td></tr>)}</tbody></table>
          <button className="primary" onClick={() => setHelp(false)}>{bn ? 'বুঝেছি' : 'Got it'}</button>
        </div>
      </div>)}
    <div className="v15-quick">
      {quick && <div className="v15-quick-menu" role="menu">{actions.map(([icon, label, page]) => (
        <button key={page} role="menuitem" onClick={() => { setQuick(false); go(page); }}><span aria-hidden="true">{icon}</span> {label}</button>))}</div>}
      <button className="v15-quick-btn" aria-expanded={quick} aria-haspopup="menu" aria-label={bn ? 'দ্রুত কাজ' : 'Quick actions'} title={bn ? 'দ্রুত কাজ' : 'Quick actions'} onClick={() => setQuick(!quick)}>{quick ? '✕' : '＋'}</button>
    </div>
  </>);
}
