import React, { useEffect, useMemo, useState } from 'react';
import { DISTRICTS } from './data';
import { insertPublic, fetchPublic, countTable, currentUserEmail, adminEmails, supabaseReady } from './lib/supabase';
import { load, store, toast, track, validPhone, validEmail, downloadCSV, referralCode } from './lib/pro';

type Lang = 'bn' | 'en';
export type GoPage = (p: string) => void;

const L = {
  bn: {
    trustTitle: 'কেন AgroBangla-কে বিশ্বাস করবেন', trustText: 'প্রতিটি তথ্যের উৎস স্পষ্ট করে দেওয়া আছে।',
    stats: [['৯৯.৩২%', 'পরীক্ষায় মডেলের সঠিক হার (৪৪০টি তথ্যে)'], ['২২টি', 'ফসলের ML মডেল, ৩০০টি গাছের ভোট'], ['৬৪টি', 'জেলার আবহাওয়া ও মাটির তথ্য'], ['২,২০০', 'খোলা তথ্যে প্রশিক্ষিত মডেল']],
    sources: 'তথ্যের উৎস', srcList: [['Open-Meteo', 'জেলাভিত্তিক আবহাওয়া ও পূর্বাভাস, ফ্রি ও খোলা'], ['ISRIC SoilGrids', 'মাটির গঠন, pH-এর মানচিত্র-ভিত্তিক ধারণা (CC BY 4.0)'], ['Kaggle Crop Recommendation', 'ML প্রশিক্ষণের খোলা তথ্যভাণ্ডার, ২২ ফসল'], ['DAM / TCB / BADC', 'সরকারি বাজার ও বীজের তথ্যসূত্রের লিংক']],
    howTitle: 'মাত্র ৩ ধাপে শুরু করুন', steps: [['১. মাটির মান দিন', 'N, P, K, pH আর আবহাওয়ার মান বসান।'], ['২. ফসল বাছুন', 'মডেল সেরা ৩টি ফসল আস্থার হারসহ বলবে।'], ['৩. বিক্রি করুন', 'কৃষকের বাজারে বিজ্ঞাপন দিয়ে সরাসরি ক্রেতা পান।']],
    start: 'ফসল বাছাই শুরু করুন', business: 'আপনার ব্যবসার জন্য AgroBangla',
    faqTitle: 'সাধারণ প্রশ্ন', faqs: [['এটা কি ফ্রি?', 'হ্যাঁ, মূল সেবাগুলো ফ্রি।'], ['মডেল কতটা নির্ভরযোগ্য?', 'পরীক্ষায় ৯৯.৩২% সঠিক। ভালো সিদ্ধান্তের জন্য মাটি পরীক্ষার মান ব্যবহার করুন।'], ['বাজার দর কোথা থেকে আসে?', 'আপনার সংগ্রহ করা দাম তারিখসহ থাকে, সরকারি উৎসের লিংকও দেওয়া আছে।'], ['আমার তথ্য কোথায় থাকে?', 'লগইন করলে আপনার অ্যাকাউন্টে, না করলে শুধু আপনার ডিভাইসে।'], ['রোগের ব্যাপারে সাহায্য পাবো?', 'রোগ গাইডে লক্ষণ ও করণীয় আছে; নিশ্চিত নির্ণয়ে উপজেলা কৃষি অফিসে পাতা দেখান।']],
    reviewTitle: 'ব্যবহারকারীর মতামত', noReview: 'এখনো কোনো মতামত নেই। প্রথম মতামতটি আপনিই দিন।',
    yourName: 'আপনার নাম', district: 'জেলা', rating: 'রেটিং', comment: 'আপনার অভিজ্ঞতা লিখুন', sendReview: 'মতামত পাঠান', reviewSaved: 'মতামত জমা হয়েছে, ধন্যবাদ ✓',
    fbTitle: 'মতামত ও পরামর্শ পাঠান', contact: 'মোবাইল বা ইমেইল', message: 'বার্তা', send: 'পাঠান', fbSaved: 'বার্তা পাঠানো হয়েছে, ধন্যবাদ ✓', needMsg: 'নাম ও বার্তা লিখুন।', badContact: 'সঠিক মোবাইল নম্বর বা ইমেইল দিন।',
    refTitle: 'বন্ধুকে আমন্ত্রণ জানান', refText: 'আপনার নিজের লিংক বন্ধুদের পাঠান।', copyRef: 'আমন্ত্রণ লিংক কপি করুন', copied: 'লিংক কপি হয়েছে ✓',
    dashTitle: 'আজকের সারসংক্ষেপ', wxCard: 'আবহাওয়া সতর্কতা', remCard: 'বাকি কাজ', alertCard: 'দামের সতর্কতা', mlCard: 'সর্বশেষ ফসল পরামর্শ', listCard: 'আমার বিজ্ঞাপন',
    wxLoading: 'আবহাওয়া আসছে…', wxFail: 'আবহাওয়া পাওয়া যাচ্ছে না', rainWarn: 'ভারী বৃষ্টির সম্ভাবনা', wxOk: 'বড় সতর্কতা নেই', none: 'কিছু নেই', noMl: 'এখনো ফলাফল নেই',
    onboard: 'শুরু করার তালিকা', onboardItems: ['প্রোফাইলে নাম দিন', 'প্রথম জমি যোগ করুন', 'ফসল বাছুন', 'বিক্রির বিজ্ঞাপন দিন', 'কাজের তালিকা সেট করুন', 'মতামত দিন'], doneOf: 'টি সম্পন্ন',
    adminTitle: 'অ্যাডমিন ও পরিসংখ্যান', adminGate: 'এই পাতা শুধু অ্যাডমিনের জন্য।', adminHow: '',
    tableCounts: 'তথ্যভাণ্ডারের সংখ্যা', localCounts: 'এই ডিভাইসের তথ্য', chartTitle: 'শেষ ৭ দিনের ব্যবহার', exportCsv: 'CSV নামান', noData: 'তথ্য নেই', events: 'টি ঘটনা',
    bizTitle: 'আপনার ব্যবসার জন্য AgroBangla', bizText: 'কৃষি-ব্যবসা, এনজিও, সমবায় বা স্থানীয় উদ্যোক্তার জন্য — ML ফসল পরামর্শ, জেলাভিত্তিক আবহাওয়া, কৃষকের বাজার আর গ্রাহক ব্যবস্থাপনা এক platform-এ, বাংলায়।',
    bizCards: [['🌾 ফসল পরামর্শ', 'মাটি ও আবহাওয়া থেকে সেরা ফসল, আস্থার হারসহ।'], ['🧺 কৃষকের বাজার', 'কৃষক সরাসরি বিক্রি করবে, ক্রেতা ফোন/WhatsApp-এ যোগাযোগ করবে।'], ['📊 রিপোর্ট', 'তথ্য সংখ্যা, ব্যবহারের চার্ট, CSV রপ্তানি।'], ['📱 ফোনে অ্যাপ', 'ইনস্টল করা যায়, মূল পাতা ইন্টারনেট ছাড়াও চলে।']],
    demoTitle: 'ডেমোর জন্য অনুরোধ করুন', org: 'প্রতিষ্ঠান / ব্যবসার নাম', phone: 'মোবাইল নম্বর', email: 'ইমেইল', demoMsg: 'কী জানতে চান লিখুন', demoSend: 'অনুরোধ পাঠান', demoSaved: 'অনুরোধ পাঠানো হয়েছে, আমরা যোগাযোগ করব ✓', needDemo: 'নাম, প্রতিষ্ঠান ও সঠিক মোবাইল নম্বর দিন।',
    privacyTitle: 'গোপনীয়তা নীতি', privacy: 'লগইন ছাড়া আপনার তথ্য শুধু আপনার ডিভাইসে থাকে। লগইন করলে প্রোফাইল, জমি, ইতিহাস ও বিজ্ঞাপন আপনার অ্যাকাউন্টের অধীনে সংরক্ষিত হয়, অন্য কেউ তা দেখতে পারে না। বিজ্ঞাপনে দেওয়া মোবাইল নম্বর ক্রেতাদের জন্য প্রকাশ্যে দেখা যায়। আমরা আপনার তথ্য বিক্রি করি না।',
    termsTitle: 'ব্যবহারের শর্ত', terms: 'AgroBangla সিদ্ধান্তে সহায়ক একটি সরঞ্জাম। ফসল পরামর্শ মাটি পরীক্ষা ও স্থানীয় কৃষি কর্মকর্তার পরামর্শের সঙ্গে মিলিয়ে ব্যবহার করুন। ভুয়া বিজ্ঞাপন বা অন্যের নম্বর ব্যবহার করা যাবে না।',
    errTitle: 'কিছু একটা সমস্যা হয়েছে', errText: 'পাতাটি আবার লোড করুন। আপনার সংরক্ষিত তথ্য মুছে যাবে না।', reload: 'আবার লোড করুন',
  },
  en: {
    trustTitle: 'Why trust AgroBangla', trustText: 'Every data source is stated clearly.',
    stats: [['99.32%', 'Model test accuracy (440 records)'], ['22', 'Crops in the ML model, 300-tree vote'], ['64', 'Districts with weather and soil data'], ['2,200', 'Open records the model trained on']],
    sources: 'Data sources', srcList: [['Open-Meteo', 'District weather and forecast, free and open'], ['ISRIC SoilGrids', 'Soil texture and pH map estimates (CC BY 4.0)'], ['Kaggle Crop Recommendation', 'Open ML training dataset, 22 crops'], ['DAM / TCB / BADC', 'Official market and seed information links']],
    howTitle: 'Start in 3 steps', steps: [['1. Enter soil values', 'N, P, K, pH and weather values.'], ['2. Choose the crop', 'The model gives the top 3 crops with confidence.'], ['3. Sell directly', 'Post in the farmer marketplace and reach buyers.']],
    start: 'Start crop choice', business: 'AgroBangla for your business',
    faqTitle: 'Common questions', faqs: [['Is it free?', 'Yes, the core services are free.'], ['How reliable is the model?', '99.32% on its test set. Use soil-test values for the best decision.'], ['Where do market prices come from?', 'Your dated records are kept here, with links to official sources.'], ['Where is my data?', 'In your account when logged in, otherwise only on your device.'], ['Can it help with disease?', 'The disease guide covers symptoms and actions; show the leaf at your upazila agriculture office for a confirmed diagnosis.']],
    reviewTitle: 'User reviews', noReview: 'No reviews yet. Be the first to share yours.',
    yourName: 'Your name', district: 'District', rating: 'Rating', comment: 'Write your experience', sendReview: 'Send review', reviewSaved: 'Review submitted, thank you ✓',
    fbTitle: 'Send feedback', contact: 'Mobile or email', message: 'Message', send: 'Send', fbSaved: 'Message sent, thank you ✓', needMsg: 'Write your name and message.', badContact: 'Enter a valid mobile number or email.',
    refTitle: 'Invite a friend', refText: 'Send your personal link to friends.', copyRef: 'Copy invite link', copied: 'Link copied ✓',
    dashTitle: 'Today at a glance', wxCard: 'Weather warning', remCard: 'Pending reminders', alertCard: 'Price alerts', mlCard: 'Latest ML advice', listCard: 'My listings',
    wxLoading: 'Loading weather…', wxFail: 'Weather unavailable', rainWarn: 'Heavy rain likely', wxOk: 'No major warning', none: 'Nothing yet', noMl: 'No prediction yet',
    onboard: 'Getting-started checklist', onboardItems: ['Add your name to the profile', 'Add your first plot', 'Choose a crop with ML', 'Post a sale listing', 'Set a reminder', 'Leave a review'], doneOf: 'completed',
    adminTitle: 'Admin and analytics', adminGate: 'This page is for admins only.', adminHow: '',
    tableCounts: 'Database table counts', localCounts: 'Data on this device', chartTitle: 'Last 7 days of use (this device)', exportCsv: 'Download CSV', noData: 'No data', events: 'events',
    bizTitle: 'AgroBangla for your business', bizText: 'For agri-businesses, NGOs, cooperatives and local entrepreneurs — ML crop advice, district weather, a farmer marketplace and customer management in one platform, in Bangla.',
    bizCards: [['🌾 ML crop advice', 'Best crop from soil and weather, with confidence.'], ['🧺 Farmer marketplace', 'Farmers sell directly; buyers contact by phone or WhatsApp.'], ['📊 Admin and reports', 'Data counts, usage chart, CSV export.'], ['📱 App on the phone', 'Installable; main pages work offline.']],
    demoTitle: 'Request a demo', org: 'Organisation / business name', phone: 'Mobile number', email: 'ইমেইল', demoMsg: 'Tell us what you want to know', demoSend: 'Send request', demoSaved: 'Request sent, we will contact you ✓', needDemo: 'Enter name, organisation and a valid mobile number.',
    privacyTitle: 'Privacy policy', privacy: 'Without login, your data stays only on your device. When logged in, profile, plots, history and listings are saved in the Supabase database under your account and are not visible to others. A mobile number in a listing is public for buyers. We do not sell your data.',
    termsTitle: 'Terms of use', terms: 'AgroBangla is a decision-support tool. Verify ML advice, prices and calculations before use; yield or profit is not guaranteed. Fake listings or using another person’s number is not allowed. The service is free and provided as-is.',
    errTitle: 'Something went wrong', errText: 'Reload the page. Your saved data will not be lost.', reload: 'Reload',
  },
};

export class ErrorBoundary extends React.Component<{ lang: Lang; children: React.ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() {
    if (!this.state.bad) return this.props.children;
    const t = L[this.props.lang];
    return <div className="pro-error" role="alert"><h2>⚠️ {t.errTitle}</h2><p>{t.errText}</p>
      <button className="primary" onClick={() => location.reload()}>{t.reload}</button></div>;
  }
}

export function ToastHost() {
  const [msgs, setMsgs] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const text = String((e as CustomEvent).detail || '');
      if (!text) return;
      const id = Date.now() + Math.random();
      setMsgs((m) => [...m.slice(-2), { id, text }]);
      setTimeout(() => setMsgs((m) => m.filter((x) => x.id !== id)), 3800);
    };
    addEventListener('ab-toast', on);
    return () => removeEventListener('ab-toast', on);
  }, []);
  return <div className="pro-toasts" aria-live="polite">{msgs.map((m) => <div key={m.id} className="pro-toast" role="status">{m.text}</div>)}</div>;
}

interface Review { name: string; district: string; rating: number; comment: string; }

export function TrustSection({ lang, go }: { lang: Lang; go: GoPage }) {
  const t = L[lang];
  const [openFaq, setOpenFaq] = useState(-1);
  const [reviews, setReviews] = useState<Review[]>(() => load('ab-reviews', []));
  const [rev, setRev] = useState({ name: '', district: 'Mymensingh', rating: 5, comment: '' });
  const [fb, setFb] = useState({ name: '', contact: '', message: '' });
  useEffect(() => {
    fetchPublic('reviews').then((rows) => {
      if (!rows.length) return;
      const remote: Review[] = rows.map((r) => ({ name: String(r.name || ''), district: String(r.district || ''), rating: Number(r.rating || 5), comment: String(r.comment || '') }));
      setReviews((cur) => [...remote, ...cur.filter((c) => !remote.some((r) => r.name === c.name && r.comment === c.comment))]);
    }).catch(() => { });
  }, []);
  const sendReview = async () => {
    if (!rev.name.trim() || !rev.comment.trim()) { toast(t.needMsg); return; }
    const next = [{ ...rev, name: rev.name.trim(), comment: rev.comment.trim() }, ...reviews];
    setReviews(next); store('ab-reviews', next); track('review');
    await insertPublic('reviews', { name: rev.name.trim(), district: rev.district, rating: rev.rating, comment: rev.comment.trim() });
    setRev({ ...rev, comment: '' }); toast(t.reviewSaved);
  };
  const sendFb = async () => {
    if (!fb.name.trim() || !fb.message.trim()) { toast(t.needMsg); return; }
    if (fb.contact && !validPhone(fb.contact) && !validEmail(fb.contact)) { toast(t.badContact); return; }
    const all = load<unknown[]>('ab-feedback', []); store('ab-feedback', [{ ...fb, at: new Date().toISOString() }, ...all]); track('feedback');
    await insertPublic('feedback', { name: fb.name.trim(), contact: fb.contact.trim(), message: fb.message.trim() });
    setFb({ name: '', contact: '', message: '' }); toast(t.fbSaved);
  };
  const copyRef = async () => {
    const url = `${location.href.split('#')[0]}?ref=${referralCode()}`;
    try { await navigator.clipboard.writeText(url); toast(t.copied); } catch { toast(url); }
    track('referral-copy');
  };
  return (
    <section className="section pro-trust">
      <div className="panel pro-panel">
        <h2>🛡️ {t.trustTitle}</h2><p className="lead">{t.trustText}</p>
        <div className="pro-stats">{t.stats.map(([v, label]) => <div key={label} className="pro-stat"><strong>{v}</strong><span>{label}</span></div>)}</div>
        <h3>{t.sources}</h3>
        <div className="pro-src">{t.srcList.map(([name, desc]) => <p key={name}><strong>{name}</strong><span>{desc}</span></p>)}</div>
        <h3>{t.howTitle}</h3>
        <div className="pro-steps">{t.steps.map(([h, p]) => <div key={h} className="pro-step"><strong>{h}</strong><span>{p}</span></div>)}</div>
        <div className="row action-row">
          <button className="primary" onClick={() => go('ml')}>{t.start}</button>
          <button className="ghost dark" onClick={() => go('business')}>🏢 {t.business}</button>
        </div>
      </div>
      <div className="panel pro-panel">
        <h3>❓ {t.faqTitle}</h3>
        {t.faqs.map(([q, a], i) => (
          <div key={q} className="pro-faq">
            <button aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>{q}<span aria-hidden="true">{openFaq === i ? '−' : '+'}</span></button>
            {openFaq === i && <p>{a}</p>}
          </div>))}
      </div>
      <div className="panel pro-panel">
        <h3>⭐ {t.reviewTitle}</h3>
        {reviews.length === 0 ? <p>{t.noReview}</p> : reviews.slice(0, 6).map((r, i) => (
          <p key={i} className="pro-review"><strong>{r.name}</strong> <span>{'★'.repeat(Math.max(1, Math.min(5, r.rating)))}{'☆'.repeat(5 - Math.max(1, Math.min(5, r.rating)))} · {r.district}</span><br />{r.comment}</p>))}
        <div className="p12-form">
          <label className="field"><span>{t.yourName} *</span><input value={rev.name} onChange={(e) => setRev({ ...rev, name: e.target.value })} /></label>
          <label className="field"><span>{t.district}</span><select value={rev.district} onChange={(e) => setRev({ ...rev, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d.en} value={d.en}>{lang === 'bn' ? d.bn : d.en}</option>)}</select></label>
          <label className="field"><span>{t.rating}</span><select value={rev.rating} onChange={(e) => setRev({ ...rev, rating: +e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select></label>
          <label className="field"><span>{t.comment} *</span><input value={rev.comment} onChange={(e) => setRev({ ...rev, comment: e.target.value })} /></label>
        </div>
        <button className="primary" onClick={sendReview}>{t.sendReview}</button>
      </div>
      <div className="panel pro-panel">
        <h3>💬 {t.fbTitle}</h3>
        <div className="p12-form">
          <label className="field"><span>{t.yourName} *</span><input value={fb.name} onChange={(e) => setFb({ ...fb, name: e.target.value })} /></label>
          <label className="field"><span>{t.contact}</span><input value={fb.contact} onChange={(e) => setFb({ ...fb, contact: e.target.value })} /></label>
        </div>
        <label className="field"><span>{t.message} *</span><textarea rows={3} value={fb.message} onChange={(e) => setFb({ ...fb, message: e.target.value })} /></label>
        <div className="row action-row">
          <button className="primary" onClick={sendFb}>{t.send}</button>
          <button className="ghost dark" onClick={copyRef}>🔗 {t.copyRef}</button>
        </div>
        <p className="lead small">{t.refTitle}: {t.refText}</p>
      </div>
    </section>
  );
}

export function DashboardSection({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [wx, setWx] = useState<string>(t.wxLoading);
  const reminders = load<{ what: string; date: string; done: boolean }[]>('ab-reminders', []);
  const alerts = load<unknown[]>('ab-price-alerts', []);
  const history = load<{ top: { crop: string; probability: number }[] }[]>('ab-ml-history', []);
  const listings = load<unknown[]>('ab-listings', []);
  const profile = load<{ name?: string }>('ab-profile', {});
  const plots = load<unknown[]>('ab-plots', []);
  const reviews = load<unknown[]>('ab-reviews', []);
  const today = new Date().toISOString().slice(0, 10);
  const due = reminders.filter((r) => !r.done && r.date <= today);
  useEffect(() => {
    const home = load<{ en: string } | null>('ab-home-district', null);
    const d = DISTRICTS.find((x) => x.en === home?.en) || DISTRICTS.find((x) => x.en === 'Mymensingh') || DISTRICTS[0];
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&daily=temperature_2m_max,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=3`)
      .then((r) => r.json())
      .then((j) => {
        const rain = Math.max(0, ...(j.daily?.precipitation_sum || [0]));
        const temp = Math.max(0, ...(j.daily?.temperature_2m_max || [0]));
        setWx(`${lang === 'bn' ? d.bn : d.en}: ${Math.round(temp)}° · ${Math.round(rain)}mm${rain >= 20 ? ` — ${t.rainWarn}` : ` — ${t.wxOk}`}`);
      })
      .catch(() => setWx(t.wxFail));
  }, [lang]);
  const checks = [Boolean(profile.name), plots.length > 0, history.length > 0, listings.length > 0, reminders.length > 0, reviews.length > 0];
  const doneCount = checks.filter(Boolean).length;
  const cards: [string, string, string][] = [
    ['🌦️', t.wxCard, wx],
    ['⏰', t.remCard, due.length ? due.map((r) => r.what).join(', ') : t.none],
    ['🔔', t.alertCard, alerts.length ? String(alerts.length) : t.none],
    ['🤖', t.mlCard, history[0]?.top[0] ? `${history[0].top[0].crop} ${(history[0].top[0].probability * 100).toFixed(0)}%` : t.noMl],
    ['🧺', t.listCard, listings.length ? String(listings.length) : t.none],
  ];
  return (
    <div className="panel pro-dash">
      <h3>📋 {t.dashTitle}</h3>
      <div className="pro-dash-grid">{cards.map(([icon, title, body]) => (
        <div key={title} className="pro-dash-card"><span aria-hidden="true">{icon}</span><strong>{title}</strong><p>{body}</p></div>))}
      </div>
      <h4>{t.onboard} — {doneCount}/{checks.length} {t.doneOf}</h4>
      <div className="bar" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={checks.length}><i style={{ width: `${(doneCount / checks.length) * 100}%` }} /></div>
      <ul className="pro-checks">{t.onboardItems.map((item, i) => <li key={item} className={checks[i] ? 'done' : ''}>{checks[i] ? '✅' : '⬜'} {item}</li>)}</ul>
    </div>
  );
}

const ADMIN_TABLES = ['profiles', 'plots', 'predictions', 'marketplace_listings', 'price_alerts', 'reminders', 'reviews', 'feedback', 'inquiries', 'demo_requests'];
const LOCAL_SETS: [string, string][] = [['ab-listings', 'listings'], ['ab-reviews', 'reviews'], ['ab-feedback', 'feedback'], ['ab-inquiries', 'inquiries'], ['ab-demo-requests', 'demo-requests'], ['ab-analytics', 'analytics']];

export function AdminPage({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [email, setEmail] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  useEffect(() => { currentUserEmail().then((e) => { setEmail(e); setChecked(true); }).catch(() => setChecked(true)); }, []);
  const isAdmin = Boolean(email && adminEmails.includes(email.toLowerCase()));
  useEffect(() => {
    if (!isAdmin) return;
    ADMIN_TABLES.forEach((table) => countTable(table).then((c) => setCounts((cur) => ({ ...cur, [table]: c }))).catch(() => { }));
  }, [isAdmin]);
  const days = useMemo(() => {
    const events = load<{ e: string; t: number }[]>('ab-analytics', []);
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(); day.setDate(day.getDate() - (6 - i));
      const key = day.toISOString().slice(0, 10);
      return { label: key.slice(5), n: events.filter((e) => new Date(e.t).toISOString().slice(0, 10) === key).length };
    });
  }, []);
  const maxDay = Math.max(1, ...days.map((d) => d.n));
  if (!checked) return <section className="section"><div className="panel pro-panel"><p>…</p></div></section>;
  if (!isAdmin) return (
    <section className="section"><div className="panel pro-panel">
      <h2>🔒 {t.adminTitle}</h2><p>{t.adminGate}</p><p className="lead small">{t.adminHow}</p>
      {!supabaseReady && <p className="warn amber">{t.wxFail}: Supabase</p>}
    </div></section>
  );
  return (
    <section className="section"><div className="panel pro-panel">
      <h2>📊 {t.adminTitle}</h2><p className="lead small">{email}</p>
      <h3>{t.tableCounts}</h3>
      <div className="pro-stats">{ADMIN_TABLES.map((table) => (
        <div key={table} className="pro-stat"><strong>{counts[table] === undefined ? '…' : counts[table] === null ? '—' : counts[table]}</strong><span>{table}</span></div>))}
      </div>
      <h3>{t.chartTitle}</h3>
      <div className="pro-chart" role="img" aria-label={t.chartTitle}>
        {days.map((d) => <div key={d.label} className="pro-bar-wrap"><div className="pro-bar" style={{ height: `${Math.max(4, (d.n / maxDay) * 100)}%` }} title={`${d.n} ${t.events}`} /><span>{d.label}<br />{d.n}</span></div>)}
      </div>
      <h3>{t.localCounts}</h3>
      <div className="row action-row">
        {LOCAL_SETS.map(([key, name]) => {
          const rows = load<Record<string, unknown>[]>(key, []);
          return <button key={key} className="ghost dark" disabled={!rows.length}
            onClick={() => { if (!downloadCSV(`agrobangla-${name}.csv`, rows)) toast(t.noData); }}>
            {name} ({rows.length}) · {t.exportCsv}</button>;
        })}
      </div>
    </div></section>
  );
}

export function BusinessPage({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [form, setForm] = useState({ name: '', org: '', phone: '', email: '', message: '' });
  const send = async () => {
    if (!form.name.trim() || !form.org.trim() || !validPhone(form.phone) || !validEmail(form.email)) { toast(t.needDemo); return; }
    const all = load<unknown[]>('ab-demo-requests', []);
    store('ab-demo-requests', [{ ...form, at: new Date().toISOString() }, ...all]); track('demo-request');
    await insertPublic('demo_requests', { name: form.name.trim(), org: form.org.trim(), phone: form.phone.trim(), email: form.email.trim(), message: form.message.trim() });
    setForm({ name: '', org: '', phone: '', email: '', message: '' }); toast(t.demoSaved);
  };
  return (
    <section className="section pro-business">
      <div className="panel pro-panel pro-biz-hero">
        <h2>🏢 {t.bizTitle}</h2><p className="lead">{t.bizText}</p>
        <div className="pro-stats">{t.stats.map(([v, label]) => <div key={label} className="pro-stat"><strong>{v}</strong><span>{label}</span></div>)}</div>
        <div className="pro-steps">{t.bizCards.map(([h, p]) => <div key={h} className="pro-step"><strong>{h}</strong><span>{p}</span></div>)}</div>
      </div>
      <div className="panel pro-panel">
        <h3>📩 {t.demoTitle}</h3>
        <div className="p12-form">
          <label className="field"><span>{t.yourName} *</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field"><span>{t.org} *</span><input value={form.org} onChange={(e) => setForm({ ...form, org: e.target.value })} /></label>
          <label className="field"><span>{t.phone} *</span><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="field"><span>{t.email}</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        </div>
        <label className="field"><span>{t.demoMsg}</span><textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
        <button className="primary" onClick={send}>{t.demoSend}</button>
      </div>
      <div className="panel pro-panel" id="privacy"><h3>🔐 {t.privacyTitle}</h3><p>{t.privacy}</p></div>
      <div className="panel pro-panel" id="terms"><h3>📜 {t.termsTitle}</h3><p>{t.terms}</p></div>
    </section>
  );
}
