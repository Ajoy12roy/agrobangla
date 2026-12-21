import React, { useEffect, useState } from 'react';
import { supabaseReady, signIn, signUp, signOut, currentUserEmail, pushRow, syncProfile, fetchOwnRows } from './lib/supabase';
import { CROP_NAMES } from './ml/predict';

type Lang = 'bn' | 'en';
interface Plot { id: number; name: string; crop: string; area: number; district: string; season: string; n: number; p: number; k: number; ph: number; }
interface Hist { id: number; date: string; values: number[]; top: { crop: string; probability: number }[]; }

const L = {
  bn: { title: 'আমার প্রোফাইল', demo: 'লোকাল ডেমো মোড — Supabase যুক্ত হলে আসল অ্যাকাউন্টে সব save হবে।', live: 'Supabase যুক্ত আছে — আসল অ্যাকাউন্ট চালু।', name: 'নাম', village: 'গ্রাম', district: 'জেলা', phone: 'মোবাইল', save: 'Save করুন', saved: 'Save হয়েছে ✓', plots: 'আমার জমি', addPlot: 'নতুন জমি যোগ করুন', plotName: 'জমির নাম', crop: 'ফসল', area: 'আয়তন (শতাংশ)', season: 'মৌসুম', del: 'মুছুন', history: 'ML prediction ইতিহাস', noHist: 'এখনো prediction নেই। ফসল বাছাই page-এ predict করলে এখানে জমা হবে।', favs: 'পছন্দের ফসল', settings: 'সেটিংস', notif: 'বৃষ্টি ও বাজার দরের alert', login: 'Login', signup: 'নতুন অ্যাকাউন্ট', email: 'Email', pass: 'Password', logout: 'Logout', loggedIn: 'Login করা আছে', authErr: 'Login হয়নি — email/password যাচাই করুন।', authOk: 'সফল হয়েছে ✓', checkMail: 'Email-এ confirmation link গেছে, click করে আবার login করুন।', stats: ['মোট জমি', 'মোট আয়তন (শতাংশ)', 'Prediction', 'পছন্দের ফসল'], soil: 'মাটি', rabi: 'রবি', kharif1: 'খরিফ-১', kharif2: 'খরিফ-২' },
  en: { title: 'My Profile', demo: 'Local demo mode — connect Supabase to save everything to a real account.', live: 'Supabase connected — real accounts are live.', name: 'Name', village: 'Village', district: 'District', phone: 'Mobile', save: 'Save', saved: 'Saved ✓', plots: 'My plots', addPlot: 'Add a new plot', plotName: 'Plot name', crop: 'Crop', area: 'Area (shotangsho)', season: 'Season', del: 'Delete', history: 'ML prediction history', noHist: 'No predictions yet. Predict on the crop choice page and it will appear here.', favs: 'Favourite crops', settings: 'Settings', notif: 'Rain and market price alerts', login: 'Login', signup: 'Create account', email: 'Email', pass: 'Password', logout: 'Logout', loggedIn: 'Logged in as', authErr: 'Login failed — check email and password.', authOk: 'Done ✓', checkMail: 'A confirmation link was sent to your email. Click it, then log in.', stats: ['Total plots', 'Total area (shotangsho)', 'Predictions', 'Favourite crops'], soil: 'Soil', rabi: 'Rabi', kharif1: 'Kharif-1', kharif2: 'Kharif-2' },
};

function load<T>(key: string, fb: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fb; } catch { return fb; } }
function store(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { } }

export default function ProfilePage({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [profile, setProfile] = useState(() => load('ab-profile', { name: '', village: '', district: 'Mymensingh', phone: '' }));
  const [plots, setPlots] = useState<Plot[]>(() => load('ab-plots', []));
  const [history] = useState<Hist[]>(() => load('ab-ml-history', []));
  const [favs, setFavs] = useState<string[]>(() => load('ab-fav-crops', []));
  const [notif, setNotif] = useState(() => load('ab-notif', true));
  const [form, setForm] = useState({ name: '', crop: 'rice', area: 33, district: 'Mymensingh', season: 'rabi', n: 90, p: 42, k: 43, ph: 6.5 });
  const [auth, setAuth] = useState({ email: '', pass: '', mode: 'login' as 'login' | 'signup' });
  const [user, setUser] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { currentUserEmail().then(async (email) => {
    setUser(email);
    if (!email) return;
    const remote = await fetchOwnRows('plots');
    if (remote.length) {
      const mapped: Plot[] = remote.map((r) => ({ id: Number(r.id), name: String(r.name || ''), crop: String(r.crop || 'rice'), area: Number(r.area_shotangsho || 0), district: String(r.district || ''), season: String(r.season || 'rabi'), n: Number(r.n || 0), p: Number(r.p || 0), k: Number(r.k || 0), ph: Number(r.ph || 0) }));
      setPlots((cur) => { const localOnly = cur.filter((x) => !mapped.some((m) => m.name === x.name)); const next = [...mapped, ...localOnly]; store('ab-plots', next); return next; });
    }
  }); }, []);
  const cropLabel = (c: string) => CROP_NAMES[c] ? (lang === 'bn' ? CROP_NAMES[c].bn : CROP_NAMES[c].en) : c;
  const addPlot = async () => {
    if (!form.name.trim()) return;
    const plot: Plot = { id: Date.now(), ...form };
    const next = [plot, ...plots]; setPlots(next); store('ab-plots', next);
    await pushRow('plots', { name: plot.name, crop: plot.crop, area_shotangsho: plot.area, district: plot.district, season: plot.season, n: plot.n, p: plot.p, k: plot.k, ph: plot.ph });
    setForm({ ...form, name: '' }); setMsg(t.saved);
  };
  const removePlot = (id: number) => { const next = plots.filter((x) => x.id !== id); setPlots(next); store('ab-plots', next); };
  const toggleFav = (c: string) => { const next = favs.includes(c) ? favs.filter((x) => x !== c) : [...favs, c]; setFavs(next); store('ab-fav-crops', next); };
  const doAuth = async () => {
    if (!supabaseReady) { setMsg(t.demo); return; }
    const r = auth.mode === 'signup' ? await signUp(auth.email, auth.pass, profile.name) : await signIn(auth.email, auth.pass);
    if (r.error) { setMsg(t.authErr); return; }
    setUser(await currentUserEmail());
    setMsg(auth.mode === 'signup' ? t.checkMail : t.authOk);
  };
  const stats = [plots.length, plots.reduce((s, x) => s + x.area, 0), history.length, favs.length];
  return (
    <section className="p12-wrap">
      <div className="p12-cover"><img src="images/hero/01-open-rice-field-sky.jpg" alt="" decoding="async" /></div>
      <div className="panel p12-head">
        <div className="p12-avatar">{(profile.name || 'ক')[0]}</div>
        <div><h2>{profile.name || t.title}</h2><p>{profile.village}{profile.village ? ', ' : ''}{profile.district}{profile.phone ? ` · ${profile.phone}` : ''}</p>
          <span className="badge">{supabaseReady ? t.live : t.demo}</span></div>
      </div>
      <div className="p12-stats">{stats.map((v, i) => <div key={i} className="panel p12-stat"><strong>{v}</strong><span>{t.stats[i]}</span></div>)}</div>
      {msg && <p className="warn amber" role="status">{msg}</p>}
      <div className="p12-grid">
        <div className="panel">
          <h3>{t.title}</h3>
          {(['name', 'village', 'district', 'phone'] as const).map((f) => (
            <label key={f} className="field"><span>{t[f]}</span>
              <input value={profile[f]} onChange={(e) => setProfile({ ...profile, [f]: e.target.value })} /></label>))}
          <button className="primary" onClick={async () => { store('ab-profile', profile); await syncProfile(profile); setMsg(t.saved); }}>{t.save}</button>
          <h3>{user ? `${t.loggedIn} ${user}` : auth.mode === 'login' ? t.login : t.signup}</h3>
          {user
            ? <button className="ghost dark" onClick={async () => { await signOut(); setUser(null); }}>{t.logout}</button>
            : (<>
              <label className="field"><span>{t.email}</span><input type="email" value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} /></label>
              <label className="field"><span>{t.pass}</span><input type="password" value={auth.pass} onChange={(e) => setAuth({ ...auth, pass: e.target.value })} /></label>
              <div className="row action-row">
                <button className="primary" onClick={doAuth}>{auth.mode === 'login' ? t.login : t.signup}</button>
                <button className="ghost dark" onClick={() => setAuth({ ...auth, mode: auth.mode === 'login' ? 'signup' : 'login' })}>{auth.mode === 'login' ? t.signup : t.login}</button>
              </div></>)}
          <h3>{t.settings}</h3>
          <label className="check"><input type="checkbox" checked={notif} onChange={(e) => { setNotif(e.target.checked); store('ab-notif', e.target.checked); }} /> {t.notif}</label>
          <h3>{t.favs}</h3>
          <div className="row p12-chips">{Object.keys(CROP_NAMES).slice(0, 12).map((c) => (
            <button key={c} className={favs.includes(c) ? 'chip on' : 'chip'} onClick={() => toggleFav(c)}>{cropLabel(c)}</button>))}</div>
        </div>
        <div>
          <div className="panel">
            <h3>{t.addPlot}</h3>
            <div className="p12-form">
              <label className="field"><span>{t.plotName}</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label className="field"><span>{t.crop}</span><select value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>{Object.keys(CROP_NAMES).map((c) => <option key={c} value={c}>{cropLabel(c)}</option>)}</select></label>
              <label className="field"><span>{t.area}</span><input type="number" min="1" value={form.area} onChange={(e) => setForm({ ...form, area: +e.target.value })} /></label>
              <label className="field"><span>{t.district}</span><input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></label>
              <label className="field"><span>{t.season}</span><select value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })}><option value="rabi">{t.rabi}</option><option value="kharif1">{t.kharif1}</option><option value="kharif2">{t.kharif2}</option></select></label>
              {(['n', 'p', 'k', 'ph'] as const).map((f) => (
                <label key={f} className="field"><span>{f.toUpperCase()}</span><input type="number" step="any" value={form[f]} onChange={(e) => setForm({ ...form, [f]: +e.target.value })} /></label>))}
            </div>
            <button className="primary" onClick={addPlot}>{t.addPlot}</button>
          </div>
          <h3>{t.plots}</h3>
          <div className="p12-plots">{plots.map((x) => (
            <div key={x.id} className="panel p12-plot"><strong>{x.name}</strong>
              <span>{cropLabel(x.crop)} · {x.area} · {x.district}</span>
              <span>{t.soil}: N {x.n} · P {x.p} · K {x.k} · pH {x.ph}</span>
              <button className="ghost dark small-btn" onClick={() => removePlot(x.id)}>{t.del}</button></div>))}
          </div>
          <div className="panel"><h3>{t.history}</h3>
            {history.length === 0 ? <p>{t.noHist}</p> : history.slice(0, 10).map((h) => (
              <p key={h.id} className="p12-hist"><span>{h.date}</span><strong>{h.top[0] ? `${cropLabel(h.top[0].crop)} ${(h.top[0].probability * 100).toFixed(1)}%` : ''}</strong></p>))}
          </div>
        </div>
      </div>
    </section>
  );
}
