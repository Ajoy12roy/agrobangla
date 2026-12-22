import React, { useEffect, useRef, useState } from 'react';
import { signIn, signUp, signOut, currentUserEmail, pushRow, syncProfile, fetchOwnRows } from './lib/supabase';
import { CROP_NAMES } from './ml/predict';
import { DashboardSection } from './Pro';
import { PlotCropPlan } from './V14';

type Lang = 'bn' | 'en';
interface Profile { name: string; village: string; district: string; phone: string; photo: string; }
interface Plot { id: number; name: string; crop: string; area: number; district: string; season: string; n: number; p: number; k: number; ph: number; }
interface Hist { id: number; date: string; values: number[]; top: { crop: string; probability: number }[]; }
type Tab = 'plots' | 'history' | 'favs' | 'account';

const L = {
  bn: { title: 'আমার প্রোফাইল', farmer: 'কৃষক', edit: 'প্রোফাইল সম্পাদনা', demo: '', live: '', name: 'নাম', village: 'গ্রাম', district: 'জেলা', phone: 'মোবাইল', photo: 'প্রোফাইল ছবি', photoHint: 'ছবি না দিলে নামের অক্ষর দেখা যাবে।', save: 'সংরক্ষণ করুন', cancel: 'বাতিল', saved: 'সংরক্ষণ হয়েছে ✓', plots: 'আমার জমি', addPlot: 'নতুন জমি যোগ করুন', plotName: 'জমির নাম', crop: 'ফসল', area: 'আয়তন (শতাংশ)', season: 'মৌসুম', del: 'মুছুন', history: 'ফসল বাছাইয়ের ইতিহাস', noHist: 'এখনো কোনো ফলাফল নেই। ফসল বাছাই পাতায় খুঁজলেই এখানে থাকবে।', noPlots: 'এখনো জমি যোগ হয়নি। উপরের ফর্ম থেকে প্রথম জমি যোগ করুন।', favs: 'পছন্দের ফসল', account: 'অ্যাকাউন্ট', notif: 'বৃষ্টি ও বাজার দরের সতর্কতা', login: 'লগইন', signup: 'নতুন অ্যাকাউন্ট', email: 'ইমেইল', pass: 'পাসওয়ার্ড', logout: 'লগআউট', loggedIn: 'লগইন করা আছে', authErr: 'লগইন হয়নি। অ্যাকাউন্ট না থাকলে আগে নতুন অ্যাকাউন্ট খুলুন, ইমেইল নিশ্চিত না হলে ইমেইলের লিংকে ক্লিক করুন।', authOk: 'সফল হয়েছে ✓', checkMail: 'ইমেইলে নিশ্চিতকরণ লিংক পাঠানো হয়েছে, সেটিতে ক্লিক করে আবার লগইন করুন।', loginPrompt: 'লগইন করলে আপনার জমি, ইতিহাস আর বিজ্ঞাপন সব ডিভাইসে থাকবে।', loginNow: '🔐 এখনই লগইন করুন', stats: ['জমি', 'আয়তন (শতাংশ)', 'ফলাফল', 'পছন্দ'], soil: 'মাটি', rabi: 'রবি', kharif1: 'খরিফ-১', kharif2: 'খরিফ-২' },
  en: { title: 'My Profile', farmer: 'Farmer', edit: 'Edit profile', demo: '', live: '', name: 'Name', village: 'Village', district: 'District', phone: 'Mobile', photo: 'Profile photo', photoHint: 'Without a photo, your initials will be shown.', save: 'Save', cancel: 'Cancel', saved: 'Saved ✓', plots: 'My plots', addPlot: 'Add a new plot', plotName: 'Plot name', crop: 'Crop', area: 'Area (shotangsho)', season: 'Season', del: 'Delete', history: 'ML history', noHist: 'No predictions yet. Predict on the crop choice page and it will appear here.', noPlots: 'No plots yet. Add your first plot using the form above.', favs: 'Favourite crops', account: 'Account', notif: 'Rain and market price alerts', login: 'Login', signup: 'Create account', email: 'Email', pass: 'Password', logout: 'Logout', loggedIn: 'Logged in as', authErr: 'Login failed. Create an account first if you have none, or confirm your email from the link we sent.', authOk: 'Done ✓', checkMail: 'A confirmation link was sent to your email. Click it, then log in.', loginPrompt: 'Log in to save your plots, ML history and listings across devices.', loginNow: '🔐 Log in now', stats: ['Plots', 'Area (shotangsho)', 'Predictions', 'Favourites'], soil: 'Soil', rabi: 'Rabi', kharif1: 'Kharif-1', kharif2: 'Kharif-2' },
};

function load<T>(key: string, fb: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fb; } catch { return fb; } }
function store(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { } }
function initials(name: string, lang: Lang) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return lang === 'bn' ? 'কৃ' : 'AG';
  return parts.slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
}

export default function ProfilePage({ lang, onOpenLogin }: { lang: Lang; onOpenLogin?: () => void }) {
  const t = L[lang];
  const [profile, setProfile] = useState<Profile>(() => ({ name: '', village: '', district: 'Mymensingh', phone: '', photo: '', ...load('ab-profile', {}) }));
  const [draft, setDraft] = useState<Profile>(profile);
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('plots');
  const [plots, setPlots] = useState<Plot[]>(() => load('ab-plots', []));
  const [history] = useState<Hist[]>(() => load('ab-ml-history', []));
  const [favs, setFavs] = useState<string[]>(() => load('ab-fav-crops', []));
  const [notif, setNotif] = useState(() => load('ab-notif', true));
  const [form, setForm] = useState({ name: '', crop: 'rice', area: 33, district: 'Mymensingh', season: 'rabi', n: 90, p: 42, k: 43, ph: 6.5 });
  const [auth, setAuth] = useState({ email: '', pass: '', mode: 'login' as 'login' | 'signup' });
  const [user, setUser] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { const refreshUser = () => currentUserEmail().then(async (email) => {
    setUser(email);
    if (!email) return;
    const remote = await fetchOwnRows('plots');
    if (remote.length) {
      const mapped: Plot[] = remote.map((r) => ({ id: Number(r.id), name: String(r.name || ''), crop: String(r.crop || 'rice'), area: Number(r.area_shotangsho || 0), district: String(r.district || ''), season: String(r.season || 'rabi'), n: Number(r.n || 0), p: Number(r.p || 0), k: Number(r.k || 0), ph: Number(r.ph || 0) }));
      setPlots((cur) => { const localOnly = cur.filter((x) => !mapped.some((m) => m.name === x.name)); const next = [...mapped, ...localOnly]; store('ab-plots', next); return next; });
    }
  }); refreshUser(); addEventListener('ab-auth-updated', refreshUser); return () => removeEventListener('ab-auth-updated', refreshUser); }, []);

  useEffect(() => {
    if (!editOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeEdit(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [editOpen, draft, profile]);

  const cropLabel = (c: string) => CROP_NAMES[c] ? (lang === 'bn' ? CROP_NAMES[c].bn : CROP_NAMES[c].en) : c;

  const openEdit = () => { setDraft(profile); setEditOpen(true); };
  const closeEdit = () => { if (JSON.stringify(draft) !== JSON.stringify(profile) && !confirm(lang === 'bn' ? 'সংরক্ষণ না করা পরিবর্তন আছে। বন্ধ করবেন?' : 'You have unsaved changes. Close anyway?')) return; setEditOpen(false); };
  const onPhoto = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setDraft((d) => ({ ...d, photo: String(reader.result || '') }));
    reader.readAsDataURL(f);
  };
  const saveProfile = async () => {
    if (draft.phone.trim() && !/^(\+?880|0)1[3-9]\d{8}$/.test(draft.phone.replace(/[\s-]/g, ''))) { setMsg(lang === 'bn' ? 'সঠিক মোবাইল নম্বর দিন।' : 'Enter a valid mobile number.'); return; }
    setProfile(draft);
    store('ab-profile', draft);
    dispatchEvent(new Event('ab-profile-updated'));
    await syncProfile({ name: draft.name, village: draft.village, district: draft.district, phone: draft.phone });
    setEditOpen(false);
    setMsg(t.saved);
  };

  const addPlot = async () => {
    if (!form.name.trim()) { setMsg(lang === 'bn' ? 'জমির নাম দিন।' : 'Enter a plot name.'); return; }
    if (!(form.area > 0)) { setMsg(lang === 'bn' ? 'জমির আয়তন ঠিক করে দিন।' : 'Enter a valid plot area.'); return; }
    const plot: Plot = { id: Date.now(), ...form };
    const next = [plot, ...plots]; setPlots(next); store('ab-plots', next);
    await pushRow('plots', { name: plot.name, crop: plot.crop, area_shotangsho: plot.area, district: plot.district, season: plot.season, n: plot.n, p: plot.p, k: plot.k, ph: plot.ph });
    setForm({ ...form, name: '' }); setMsg(t.saved);
  };
  const removePlot = (id: number) => { if (!confirm(lang === 'bn' ? 'এই জমিটি মুছবেন?' : 'Delete this plot?')) return; const next = plots.filter((x) => x.id !== id); setPlots(next); store('ab-plots', next); };
  const toggleFav = (c: string) => { const next = favs.includes(c) ? favs.filter((x) => x !== c) : [...favs, c]; setFavs(next); store('ab-fav-crops', next); };
  const doAuth = async () => {
    const r = auth.mode === 'signup' ? await signUp(auth.email, auth.pass, profile.name) : await signIn(auth.email, auth.pass);
    if (r.error) { setMsg(t.authErr); return; }
    setUser(await currentUserEmail());
    setMsg(auth.mode === 'signup' ? t.checkMail : t.authOk);
  };

  const stats = [plots.length, plots.reduce((s, x) => s + x.area, 0), history.length, favs.length];
  const tabs: [Tab, string][] = [['plots', `🌱 ${t.plots}`], ['history', `🤖 ${t.history}`], ['favs', `⭐ ${t.favs}`], ['account', `👤 ${t.account}`]];

  return (
    <section className="pv2-wrap">
      <div className="panel pv2-head">
        <div className="pv2-avatar">{profile.photo ? <img loading="lazy" decoding="async" src={profile.photo} alt="" /> : <span>{initials(profile.name, lang)}</span>}</div>
        <div className="pv2-id">
          <h2>{profile.name || t.title}</h2>
          <p>{t.farmer}{profile.district ? ` · ${profile.district}` : ''}</p>
        </div>
        <button className="primary pv2-edit-btn" onClick={openEdit} aria-haspopup="dialog">✏️ {t.edit}</button>
        {user && <button className="ghost dark pv2-edit-btn profile-logout" onClick={async () => { if (!confirm(lang === 'bn' ? 'লগআউট করবেন?' : 'Log out?')) return; await signOut(); setUser(null); dispatchEvent(new Event('ab-auth-updated')); }}>🚪 {t.logout}</button>}
      </div>

      {!user && (
        <div className="panel auth-prompt">
          <div><strong>🔐 {t.login}</strong><p>{t.loginPrompt}</p></div>
          <button className="primary auth-prompt-btn" onClick={() => onOpenLogin?.()} aria-haspopup="dialog">{t.loginNow}</button>
        </div>)}
      <DashboardSection lang={lang} />
      <div className="pv2-stats">{stats.map((v, i) => (
        <div key={i} className="panel pv2-stat" style={{ animationDelay: `${i * 70}ms` }}><strong>{v}</strong><span>{t.stats[i]}</span></div>))}
      </div>

      {msg && <p className="warn amber pv2-msg" role="status">{msg}</p>}

      <div className="pv2-tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'pv2-tab on' : 'pv2-tab'} onClick={() => setTab(id)}>{label}</button>))}
      </div>

      <div className="panel pv2-body" key={tab}>
        {tab === 'plots' && (<>
          <h3>{t.addPlot}</h3>
          <div className="pv2-form">
            <label className="field"><span>{t.plotName}</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="field"><span>{t.crop}</span><select value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>{Object.keys(CROP_NAMES).map((c) => <option key={c} value={c}>{cropLabel(c)}</option>)}</select></label>
            <label className="field"><span>{t.area}</span><input type="number" min="1" value={form.area} onChange={(e) => setForm({ ...form, area: +e.target.value })} /></label>
            <label className="field"><span>{t.district}</span><input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></label>
            <label className="field"><span>{t.season}</span><select value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })}><option value="rabi">{t.rabi}</option><option value="kharif1">{t.kharif1}</option><option value="kharif2">{t.kharif2}</option></select></label>
            {(['n', 'p', 'k', 'ph'] as const).map((f) => (
              <label key={f} className="field"><span>{f.toUpperCase()}</span><input type="number" step="any" value={form[f]} onChange={(e) => setForm({ ...form, [f]: +e.target.value })} /></label>))}
          </div>
          <button className="primary" onClick={addPlot}>{t.addPlot}</button>
          <h3 className="pv2-sub">{t.plots}</h3>
          {plots.length === 0 ? <p className="pv2-empty">{t.noPlots}</p> : (
            <div className="pv2-plots">{plots.map((x) => (
              <div key={x.id} className="pv2-plot"><strong>{x.name}</strong>
                <span>{cropLabel(x.crop)} · {x.area} · {x.district}</span>
                <span>{t.soil}: N {x.n} · P {x.p} · K {x.k} · pH {x.ph}</span>
                <button className="ghost dark small-btn" onClick={() => removePlot(x.id)}>{t.del}</button></div>))}
            </div>)}
          <PlotCropPlan lang={lang} />
        </>)}

        {tab === 'history' && (<>
          <h3>{t.history}</h3>
          {history.length === 0 ? <p className="pv2-empty">{t.noHist}</p> : history.slice(0, 10).map((h) => (
            <p key={h.id} className="pv2-hist"><span>{h.date}</span><strong>{h.top[0] ? `${cropLabel(h.top[0].crop)} ${(h.top[0].probability * 100).toFixed(1)}%` : ''}</strong></p>))}
        </>)}

        {tab === 'favs' && (<>
          <h3>{t.favs}</h3>
          <div className="row pv2-chips">{Object.keys(CROP_NAMES).slice(0, 12).map((c) => (
            <button key={c} className={favs.includes(c) ? 'chip on' : 'chip'} aria-pressed={favs.includes(c)} onClick={() => toggleFav(c)}>{cropLabel(c)}</button>))}</div>
        </>)}

        {tab === 'account' && (<>
          <h3>{user ? `${t.loggedIn} ${user}` : auth.mode === 'login' ? t.login : t.signup}</h3>
          {user
            ? <button className="ghost dark" onClick={async () => { await signOut(); setUser(null); }}>{t.logout}</button>
            : (<div className="pv2-auth">
              <button className="primary auth-prompt-btn" onClick={() => onOpenLogin?.()} aria-haspopup="dialog">{t.loginNow}</button>
              <label className="field"><span>{t.email}</span><input type="email" value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} /></label>
              <label className="field"><span>{t.pass}</span><input type="password" value={auth.pass} onChange={(e) => setAuth({ ...auth, pass: e.target.value })} /></label>
              <div className="row action-row">
                <button className="primary" onClick={doAuth}>{auth.mode === 'login' ? t.login : t.signup}</button>
                <button className="ghost dark" onClick={() => setAuth({ ...auth, mode: auth.mode === 'login' ? 'signup' : 'login' })}>{auth.mode === 'login' ? t.signup : t.login}</button>
              </div></div>)}
          <label className="check pv2-notif"><input type="checkbox" checked={notif} onChange={(e) => { setNotif(e.target.checked); store('ab-notif', e.target.checked); }} /> {t.notif}</label>
        </>)}
      </div>

      {editOpen && (
        <div className="pv2-overlay" onClick={closeEdit}>
          <div className="panel pv2-modal" role="dialog" aria-modal="true" aria-label={t.edit} onClick={(e) => e.stopPropagation()}>
            <div className="pv2-modal-head"><h3>✏️ {t.edit}</h3>
              <button className="pv2-close" onClick={closeEdit} aria-label={t.cancel}>✕</button></div>
            <div className="pv2-photo-row">
              <div className="pv2-avatar pv2-avatar-lg">{draft.photo ? <img loading="lazy" decoding="async" src={draft.photo} alt="" /> : <span>{initials(draft.name, lang)}</span>}</div>
              <div>
                <button className="ghost dark small-btn" onClick={() => fileRef.current?.click()}>📷 {t.photo}</button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
                <small className="pv2-hint">{t.photoHint}</small>
              </div>
            </div>
            {(['name', 'village', 'district', 'phone'] as const).map((f) => (
              <label key={f} className="field"><span>{t[f]}</span>
                <input value={draft[f]} onChange={(e) => setDraft({ ...draft, [f]: e.target.value })} /></label>))}
            <div className="row action-row pv2-modal-actions">
              <button className="primary" onClick={saveProfile}>{t.save}</button>
              <button className="ghost dark" onClick={closeEdit}>{t.cancel}</button>
            </div>
          </div>
        </div>)}
    </section>
  );
}
