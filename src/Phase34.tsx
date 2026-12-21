import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DISTRICTS } from './data';
import { speakText } from './voice';
import { pushRow, fetchPublicListings, insertPublic } from './lib/supabase';
import { toast, track, validPhone } from './lib/pro';

type Lang = 'bn' | 'en';
function load<T>(key: string, fb: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fb; } catch { return fb; } }
function store(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { } }

const L = {
  bn: {
    marketTitle: 'কৃষকের বাজার — সরাসরি বিক্রি', marketText: 'নিজের ফসল বিক্রির বিজ্ঞাপন দিন, ক্রেতা সরাসরি ফোনে যোগাযোগ করবে।',
    sellTitle: 'ফসল বিক্রির বিজ্ঞাপন দিন', crop: 'ফসল', qty: 'পরিমাণ (কেজি)', price: 'দাম (টাকা/কেজি)', district: 'জেলা', phone: 'মোবাইল নম্বর', seller: 'বিক্রেতার নাম', add: 'বিজ্ঞাপন প্রকাশ করুন', saved: 'বিজ্ঞাপন প্রকাশ হয়েছে ✓', need: 'ফসল, পরিমাণ, দাম, জেলা ও মোবাইল নম্বর দিন।',
    search: 'ফসল বা জেলা খুঁজুন', allDistricts: 'সব জেলা', empty: 'এখনো কোনো বিজ্ঞাপন নেই। প্রথম বিজ্ঞাপনটি আপনিই দিন।', call: 'ফোন করুন', del: 'মুছুন', kg: 'কেজি', takaKg: 'টাকা/কেজি', mine: 'আমার বিজ্ঞাপন',
    alertTitle: 'দামের সতর্কতা', alertText: 'কোনো ফসলের দাম আপনার ঠিক করা সীমা ছাড়ালে এখানে জানানো হবে।',
    alertCrop: 'ফসলের নাম', alertAbove: 'দাম এর বেশি হলে জানান (টাকা/কেজি)', setAlert: 'সতর্কতা সেট করুন', noAlert: 'কোনো সতর্কতা সেট করা নেই।', hit: 'দাম সীমা ছাড়িয়েছে', waiting: 'অপেক্ষায়', latest: 'সর্বশেষ লেখা দাম', noPrice: 'এই ফসলের দাম এখনো লেখা হয়নি',
    shareTitle: 'বন্ধুদের জানান', shareText: 'AgroBangla — মাটি ও আবহাওয়া দেখে সঠিক ফসল বাছাই, বাজার দর আর কৃষকের বাজার, সব এক জায়গায়।', copy: 'লিংক কপি করুন', copied: 'লিংক কপি হয়েছে ✓',
    toolsTitle: 'আজকের সতর্কতা ও কাজের তালিকা', rainWarn: 'ভারী বৃষ্টির সম্ভাবনা — জমিতে পানি জমা ও সার ধুয়ে যাওয়ার ব্যাপারে সতর্ক থাকুন।', rainOk: 'আগামী দিনগুলোতে ভারী বৃষ্টির পূর্বাভাস নেই।', heatWarn: 'প্রচণ্ড গরমের পূর্বাভাস — সেচ ও ছায়ার ব্যবস্থা রাখুন, দুপুরে জমিতে কাজ কম করুন।', heatOk: 'প্রচণ্ড গরমের পূর্বাভাস নেই।', wxFail: 'আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না। ইন্টারনেট যাচাই করুন।', forecast: 'আগামী ৫ দিনের পূর্বাভাস (Open-Meteo)',
    remTitle: 'সেচ ও সারের কাজের তালিকা', remWhat: 'কী করতে হবে', remDate: 'তারিখ', remAdd: 'কাজ যোগ করুন', remEmpty: 'কোনো কাজ নেই।', due: 'আজ/পেরিয়ে গেছে', upcoming: 'আসছে', done: 'হয়ে গেছে', notify: 'বিজ্ঞপ্তি চালু করুন', notifyOn: 'বিজ্ঞপ্তি চালু আছে ✓', notifyNo: 'এই ব্রাউজারে বিজ্ঞপ্তি পাওয়া যাচ্ছে না।',
    voiceTitle: 'বাংলা কণ্ঠ সহায়ক', voiceText: 'বোতাম চেপে বলুন: “আবহাওয়া”, “ফসল” বা “বাজার”। উত্তর শুনতে পাবেন।', voiceBtn: '🎙️ বলুন', voiceNo: 'নিচের বোতাম দিয়ে উত্তর শুনুন।', heard: 'শুনলাম', tipWeather: 'আবহাওয়ার উত্তর', tipCrop: 'ফসলের পরামর্শ', tipMarket: 'বাজারের উত্তর',
    installTitle: 'ফোনে অ্যাপ হিসেবে রাখুন', installText: 'AgroBangla ইনস্টল করলে হোম স্ক্রিন থেকে খুলবে, ইন্টারনেট ছাড়াও মূল পাতা চলবে।', install: 'ইনস্টল করুন', installHint: 'ব্রাউজার মেনু থেকে “Add to Home screen / Install app” বেছে নিন।',
    category: 'বিভাগ', allCats: 'সব বিভাগ', cats: ['ধান ও শস্য', 'সবজি', 'ফল', 'ডাল ও তেল', 'অন্যান্য'], photo: 'ফসলের ছবি', sort: 'সাজান', sortNew: 'নতুন আগে', sortLow: 'দাম কম আগে', sortHigh: 'দাম বেশি আগে', fav: 'পছন্দ', inquiry: 'কিনতে চাই / জিজ্ঞাসা', inqName: 'আপনার নাম', inqQty: 'কত কেজি চান', inqMsg: 'বার্তা', inqSend: 'পাঠান', inqSaved: 'জিজ্ঞাসা পাঠানো হয়েছে ✓', inqNeed: 'নাম ও সঠিক মোবাইল নম্বর দিন।', whatsapp: 'WhatsApp', close: 'বন্ধ করুন', growTitle: 'কৃষকের জন্য, কৃষকের ভাষায়', growText: 'মাটি বুঝুন, সঠিক ফসল বাছুন, ন্যায্য দাম পান — ML ফসল বাছাই, ৬৪ জেলার আবহাওয়া, মৌসুম পরিকল্পনা, বাজার দর ও সরাসরি বিক্রি, সব বাংলায়।',
  },
  en: {
    marketTitle: 'Farmer marketplace — sell directly', marketText: 'Post your crop for sale and buyers contact you directly by phone.',
    sellTitle: 'Post a crop for sale', crop: 'Crop', qty: 'Quantity (kg)', price: 'Price (taka/kg)', district: 'District', phone: 'Mobile number', seller: 'Seller name', add: 'Publish listing', saved: 'Listing published ✓', need: 'Enter crop, quantity, price, district and mobile number.',
    search: 'Search crop or district', allDistricts: 'All districts', empty: 'No listings yet. Be the first to post one.', call: 'Call', del: 'Delete', kg: 'kg', takaKg: 'taka/kg', mine: 'My listing',
    alertTitle: 'Price alerts', alertText: 'Get flagged here when a recorded crop price crosses your limit.',
    alertCrop: 'Crop name', alertAbove: 'Alert me above (taka/kg)', setAlert: 'Set alert', noAlert: 'No alerts set.', hit: 'Price crossed your limit', waiting: 'Waiting', latest: 'Latest recorded price', noPrice: 'No price recorded for this crop yet',
    shareTitle: 'Tell your friends', shareText: 'AgroBangla — right crop from soil and weather, market prices and a farmer marketplace, all in one place.', copy: 'Copy link', copied: 'Link copied ✓',
    toolsTitle: 'Today’s warnings and reminders', rainWarn: 'Heavy rain likely — watch for waterlogging and fertilizer wash-off.', rainOk: 'No heavy rain in the coming forecast.', heatWarn: 'Extreme heat forecast — arrange irrigation and shade, avoid midday field work.', heatOk: 'No extreme heat in the forecast.', wxFail: 'Weather data is unavailable right now. Check your internet.', forecast: 'Next 5 days forecast (Open-Meteo)',
    remTitle: 'Irrigation and fertilizer reminders', remWhat: 'What to do', remDate: 'Date', remAdd: 'Add reminder', remEmpty: 'No reminders yet.', due: 'Due today / overdue', upcoming: 'Upcoming', done: 'Done', notify: 'Enable browser notifications', notifyOn: 'Notifications are on ✓', notifyNo: 'Notifications are not available in this browser.',
    voiceTitle: 'Voice assistant', voiceText: 'Press the button and say: “weather”, “crop” or “market”. You will hear the answer.', voiceBtn: '🎙️ Speak', voiceNo: 'Use the buttons below to hear answers.', heard: 'Heard', tipWeather: 'Weather answer', tipCrop: 'Crop advice', tipMarket: 'Market answer',
    installTitle: 'Keep it as an app on your phone', installText: 'Install AgroBangla to open it from your home screen; main pages work offline too.', install: 'Install', installHint: 'Choose “Add to Home screen / Install app” from the browser menu.',
    category: 'Category', allCats: 'All categories', cats: ['Rice and grains', 'Vegetables', 'Fruits', 'Pulses and oil', 'Other'], photo: 'Crop photo', sort: 'Sort', sortNew: 'Newest first', sortLow: 'Price low first', sortHigh: 'Price high first', fav: 'Favourite', inquiry: 'Buy / Ask', inqName: 'Your name', inqQty: 'Quantity wanted (kg)', inqMsg: 'Message', inqSend: 'Send', inqSaved: 'Inquiry sent ✓', inqNeed: 'Enter your name and a valid mobile number.', whatsapp: 'WhatsApp', close: 'Close', growTitle: 'For farmers, in the farmer’s language', growText: 'Understand soil, choose the right crop, get a fair price — ML crop choice, weather for 64 districts, season planning, market prices and direct selling, all in simple language.',
  },
};

interface Listing { createdAt?: number; expiresAt?: number; id: number; crop: string; qty: number; price: number; district: string; phone: string; seller: string; mine?: boolean; category?: string; photo?: string; }
interface Alert { id: number; crop: string; above: number; }
interface Reminder { id: number; what: string; date: string; done: boolean; }

export function ShareButtons({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [msg, setMsg] = useState('');
  const url = typeof location !== 'undefined' ? location.href.split('#')[0] : '';
  const text = encodeURIComponent(t.shareText);
  const enc = encodeURIComponent(url);
  return (
    <div className="panel p34-share">
      <h3>📣 {t.shareTitle}</h3><p>{t.shareText}</p>
      <div className="row action-row">
        <a className="primary link-btn" target="_blank" rel="noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`}>Facebook</a>
        <a className="primary link-btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${text}%20${enc}`}>WhatsApp</a>
        <button className="ghost dark" onClick={async () => { try { await navigator.clipboard.writeText(url); setMsg(t.copied); } catch { setMsg(url); } }}>{t.copy}</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}

export function MarketplaceSection({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [listings, setListings] = useState<Listing[]>(() => load('ab-listings', []));
  const [form, setForm] = useState({ crop: '', qty: 100, price: 40, district: 'Mymensingh', phone: '', seller: '', category: '', photo: '' });
  const [catFilter, setCatFilter] = useState('all');
  const [sortBy, setSortBy] = useState('new');
  const [favListings, setFavListings] = useState<number[]>(() => load('ab-fav-listings', []));
  const [inqFor, setInqFor] = useState<Listing | null>(null);
  const [inq, setInq] = useState({ name: '', phone: '', qty: 50, message: '' });
  const [query, setQuery] = useState('');
  const [distFilter, setDistFilter] = useState('all');
  const [msg, setMsg] = useState('');
  const [alerts, setAlerts] = useState<Alert[]>(() => load('ab-price-alerts', []));
  const [alertForm, setAlertForm] = useState({ crop: '', above: 60 });
  useEffect(() => {
    fetchPublicListings().then((rows) => {
      if (!rows.length) return;
      setListings((cur) => {
        const mine = cur.filter((x) => x.mine);
        const remote: Listing[] = rows.map((r) => ({ id: Number(r.id), crop: String(r.crop || ''), qty: Number(r.quantity_kg || 0), price: Number(r.price_per_kg || 0), district: String(r.district || ''), phone: String(r.phone || ''), seller: String(r.seller_name || ''), category: String(r.category || '') }));
        return [...mine, ...remote.filter((r) => !mine.some((m) => m.crop === r.crop && m.phone === r.phone))];
      });
    }).catch(() => { });
  }, []);
  const prices = useMemo(() => load<{ product: string; perKg?: number; price: number }[]>('ab-prices', []), []);
  const latestFor = (crop: string) => {
    const hit = prices.find((p) => p.product.toLowerCase().includes(crop.toLowerCase()) || crop.toLowerCase().includes(p.product.toLowerCase()));
    return hit ? (hit.perKg ?? hit.price) : null;
  };
  const add = async () => {
    if (!form.crop.trim() || !(form.qty > 0) || !(form.price > 0) || !form.district || form.phone.trim().length < 6) { setMsg(t.need); return; }
    const item: Listing = { id: Date.now(), createdAt: Date.now(), expiresAt: Date.now() + 30 * 86400000, ...form, crop: form.crop.trim(), mine: true };
    const next = [item, ...listings]; setListings(next); store('ab-listings', next.filter((x) => x.mine));
    await pushRow('marketplace_listings', { crop: item.crop, quantity_kg: item.qty, price_per_kg: item.price, district: item.district, phone: item.phone, seller_name: item.seller, category: item.category || null });
    track('listing'); toast(t.saved);
    setForm({ ...form, crop: '', photo: '' }); setMsg(t.saved);
  };
  const remove = (id: number) => { if (!confirm(lang === 'bn' ? 'এই বিজ্ঞাপনটি মুছবেন?' : 'Delete this listing?')) return; const next = listings.filter((x) => x.id !== id); setListings(next); store('ab-listings', next.filter((x) => x.mine)); };
  const shown = listings
    .filter((x) => (distFilter === 'all' || x.district === distFilter) && (catFilter === 'all' || x.category === catFilter) && (x.crop.toLowerCase().includes(query.toLowerCase()) || x.district.toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) => sortBy === 'low' ? a.price - b.price : sortBy === 'high' ? b.price - a.price : b.id - a.id);
  const renew = (id: number) => { const next = listings.map((x) => x.id === id ? { ...x, expiresAt: Date.now() + 30 * 86400000 } : x); setListings(next); store('ab-listings', next.filter((x) => x.mine)); toast(lang === 'bn' ? 'বিজ্ঞাপন নবায়ন হয়েছে ✓' : 'Listing renewed ✓'); };
  const shareListing = async (x: Listing) => { const text = `${x.crop} · ${x.qty} ${t.kg} · ${x.price} ${t.takaKg} · ${x.district} · ${x.phone}`; try { if (navigator.share) { await navigator.share({ title: x.crop, text, url: location.href }); return; } throw new Error('share'); } catch { await navigator.clipboard?.writeText(`${text} ${location.href}`).catch(() => {}); toast(lang === 'bn' ? 'বিজ্ঞাপনের তথ্য কপি হয়েছে ✓' : 'Listing details copied ✓'); } };
  const saveSearchAlert = () => { if (!query.trim()) { toast(lang === 'bn' ? 'আগে অনুসন্ধানের শব্দ লিখুন।' : 'Type a search word first.'); return; } const all = load<string[]>('ab-saved-searches', []); store('ab-saved-searches', [query.trim(), ...all.filter((x) => x !== query.trim())].slice(0, 10)); toast(lang === 'bn' ? 'অনুসন্ধান সতর্কতা চালু হয়েছে ✓' : 'Search alert saved ✓'); };
  const toggleFavListing = (id: number) => { const next = favListings.includes(id) ? favListings.filter((x) => x !== id) : [...favListings, id]; setFavListings(next); store('ab-fav-listings', next); };
  const onListingPhoto = (f: File | undefined) => { if (!f) return; const r = new FileReader(); r.onload = () => setForm((cur) => ({ ...cur, photo: String(r.result || '') })); r.readAsDataURL(f); };
  const sendInquiry = async () => {
    if (!inqFor || !inq.name.trim() || !validPhone(inq.phone)) { toast(t.inqNeed); return; }
    const all = load<unknown[]>('ab-inquiries', []);
    store('ab-inquiries', [{ crop: inqFor.crop, ...inq, at: new Date().toISOString() }, ...all]); track('inquiry');
    await insertPublic('inquiries', { listing_crop: inqFor.crop, buyer_name: inq.name.trim(), phone: inq.phone.trim(), qty_kg: inq.qty, message: inq.message.trim() });
    setInqFor(null); setInq({ name: '', phone: '', qty: 50, message: '' }); toast(t.inqSaved);
  };
  const addAlert = async () => {
    if (!alertForm.crop.trim() || !(alertForm.above > 0)) return;
    const next = [{ id: Date.now(), crop: alertForm.crop.trim(), above: alertForm.above }, ...alerts];
    setAlerts(next); store('ab-price-alerts', next);
    await pushRow('price_alerts', { crop: alertForm.crop.trim(), alert_above_per_kg: alertForm.above });
    setAlertForm({ crop: '', above: 60 });
  };
  return (
    <div className="p34-wrap">
      <div className="panel">
        <h3>🧺 {t.marketTitle}</h3><p className="lead small">{t.marketText}</p>
        <h4>{t.sellTitle}</h4>
        <div className="p12-form">
          <label className="field"><span>{t.crop} *</span><input value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} /></label>
          <label className="field"><span>{t.qty} *</span><input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: +e.target.value })} /></label>
          <label className="field"><span>{t.price} *</span><input type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} /></label>
          <label className="field"><span>{t.district} *</span><select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>{DISTRICTS.map((d) => <option key={d.en} value={d.en}>{lang === 'bn' ? d.bn : d.en}</option>)}</select></label>
          <label className="field"><span>{t.phone} *</span><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="field"><span>{t.seller}</span><input value={form.seller} onChange={(e) => setForm({ ...form, seller: e.target.value })} /></label>
          <label className="field"><span>{t.category}</span><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">—</option>{t.cats.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label className="field"><span>{t.photo}</span><input type="file" accept="image/*" onChange={(e) => onListingPhoto(e.target.files?.[0])} /></label>
        </div>
        {form.photo && <img loading="lazy" decoding="async" className="pro-listing-photo" src={form.photo} alt={form.crop} style={{ maxWidth: 320, borderRadius: 14, marginBottom: 12 }} />}
        <button className="primary" onClick={add}>{t.add}</button>
        {msg && <p role="status">{msg}</p>}
        <div className="filter-row p34-filter">
          <input className="search" type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label={t.district} value={distFilter} onChange={(e) => setDistFilter(e.target.value)}>
            <option value="all">{t.allDistricts}</option>
            {DISTRICTS.map((d) => <option key={d.en} value={d.en}>{lang === 'bn' ? d.bn : d.en}</option>)}
          </select>
          <select aria-label={t.category} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">{t.allCats}</option>
            {t.cats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="ghost dark small-btn" onClick={saveSearchAlert}>🔔 {lang === 'bn' ? 'এই অনুসন্ধানে সতর্কতা' : 'Alert for this search'}</button>
          <select aria-label={t.sort} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="new">{t.sortNew}</option><option value="low">{t.sortLow}</option><option value="high">{t.sortHigh}</option>
          </select>
        </div>
        {shown.length === 0 ? <p>{t.empty}</p> : (
          <div className="p34-cards">{shown.map((x) => (
            <div key={x.id} className="p34-card">
              {x.photo && <img className="pro-listing-photo" src={x.photo} alt={x.crop} loading="lazy" />}
              <strong>{x.crop}</strong>
              {x.category && <span>🏷️ {x.category}</span>}
              <span>{x.qty} {t.kg} · {x.price} {t.takaKg}</span>
              <span>📍 {x.district}{x.seller ? ` · ${x.seller}` : ''}{x.mine ? ` · ${t.mine}` : ''}</span>
              {x.expiresAt ? <span className={`v14-badge${x.expiresAt < Date.now() ? ' warn' : ''}`}>{x.expiresAt < Date.now() ? (lang === 'bn' ? 'মেয়াদ শেষ' : 'Expired') : `${lang === 'bn' ? 'মেয়াদ' : 'Valid until'} ${new Date(x.expiresAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}`}</span> : null}
              <div className="row action-row">
                <a className="primary link-btn" href={`tel:${x.phone}`}>📞 {t.call}</a>
                <a className="ghost dark link-btn" target="_blank" rel="noreferrer" href={`https://wa.me/${(x.phone || '').replace(/[^\d]/g, '').replace(/^0/, '880')}?text=${encodeURIComponent(x.crop)}`}>💬 {t.whatsapp}</a>
                <button className="ghost dark small-btn" onClick={() => setInqFor(x)} aria-haspopup="dialog">🛒 {t.inquiry}</button>
                <button className="ghost dark small-btn pro-fav-btn" aria-pressed={favListings.includes(x.id)} aria-label={t.fav} onClick={() => toggleFavListing(x.id)}>{favListings.includes(x.id) ? '❤️' : '🤍'} {t.fav}</button>
                <button className="ghost dark small-btn" onClick={() => shareListing(x)}>↗ {lang === 'bn' ? 'শেয়ার' : 'Share'}</button>
                {x.mine && <button className="ghost dark small-btn" onClick={() => renew(x.id)}>{lang === 'bn' ? 'নবায়ন' : 'Renew'}</button>}
                {x.mine && <button className="ghost dark small-btn" onClick={() => remove(x.id)}>{t.del}</button>}
              </div>
            </div>))}
          </div>)}
      </div>
      {inqFor && (
        <div className="pro-inquiry-overlay" onClick={() => setInqFor(null)}>
          <div className="panel pro-inquiry" role="dialog" aria-modal="true" aria-label={t.inquiry} onClick={(e) => e.stopPropagation()}>
            <h3>🛒 {t.inquiry} — {inqFor.crop}</h3>
            <label className="field"><span>{t.inqName} *</span><input value={inq.name} onChange={(e) => setInq({ ...inq, name: e.target.value })} /></label>
            <label className="field"><span>{t.phone} *</span><input type="tel" value={inq.phone} onChange={(e) => setInq({ ...inq, phone: e.target.value })} /></label>
            <label className="field"><span>{t.inqQty}</span><input type="number" min="1" value={inq.qty} onChange={(e) => setInq({ ...inq, qty: +e.target.value })} /></label>
            <label className="field"><span>{t.inqMsg}</span><textarea rows={2} value={inq.message} onChange={(e) => setInq({ ...inq, message: e.target.value })} /></label>
            <div className="row action-row">
              <button className="primary" onClick={sendInquiry}>{t.inqSend}</button>
              <button className="ghost dark" onClick={() => setInqFor(null)}>{t.close}</button>
            </div>
          </div>
        </div>)}
      <div className="panel">
        <h3>🔔 {t.alertTitle}</h3><p className="lead small">{t.alertText}</p>
        <div className="p12-form">
          <label className="field"><span>{t.alertCrop}</span><input value={alertForm.crop} onChange={(e) => setAlertForm({ ...alertForm, crop: e.target.value })} /></label>
          <label className="field"><span>{t.alertAbove}</span><input type="number" min="1" value={alertForm.above} onChange={(e) => setAlertForm({ ...alertForm, above: +e.target.value })} /></label>
        </div>
        <button className="primary" onClick={addAlert}>{t.setAlert}</button>
        {alerts.length === 0 ? <p>{t.noAlert}</p> : alerts.map((a) => {
          const latest = latestFor(a.crop);
          const hit = latest !== null && latest > a.above;
          return <p key={a.id} className={hit ? 'warn amber' : 'p12-hist'} role="status">
            <span>{a.crop} · {t.latest}: {latest === null ? t.noPrice : `${latest} ${t.takaKg}`}</span>
            <strong>{hit ? `🔔 ${t.hit}` : t.waiting}</strong>
            <button className="ghost dark small-btn" onClick={() => { const next = alerts.filter((x) => x.id !== a.id); setAlerts(next); store('ab-price-alerts', next); }}>{t.del}</button>
          </p>;
        })}
      </div>
      <ShareButtons lang={lang} />
    </div>
  );
}

export function FarmerTools({ lang, districtIndex }: { lang: Lang; districtIndex: number }) {
  const t = L[lang];
  const [forecast, setForecast] = useState<{ rain: number[]; tmax: number[] } | null>(null);
  const [wxErr, setWxErr] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>(() => load('ab-reminders', []));
  const [form, setForm] = useState({ what: '', date: new Date().toISOString().slice(0, 10) });
  const [notifMsg, setNotifMsg] = useState('');
  const [heard, setHeard] = useState('');
  const [installEvt, setInstallEvt] = useState<Event | null>(null);
  const district = DISTRICTS[districtIndex] || DISTRICTS[0];
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvt(e); };
    addEventListener('beforeinstallprompt', onPrompt);
    return () => removeEventListener('beforeinstallprompt', onPrompt);
  }, []);
  useEffect(() => {
    let live = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${district.lat}&longitude=${district.lon}&daily=temperature_2m_max,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=5`)
      .then((r) => r.json())
      .then((j) => { if (live) setForecast({ rain: j.daily?.precipitation_sum || [], tmax: j.daily?.temperature_2m_max || [] }); })
      .catch(() => { if (live) setWxErr(true); });
    return () => { live = false; };
  }, [districtIndex]);
  const maxRain = forecast ? Math.max(0, ...forecast.rain) : 0;
  const maxTemp = forecast ? Math.max(0, ...forecast.tmax) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const addReminder = async () => {
    if (!form.what.trim() || !form.date) return;
    const next = [{ id: Date.now(), what: form.what.trim(), date: form.date, done: false }, ...reminders];
    setReminders(next); store('ab-reminders', next);
    await pushRow('reminders', { title: form.what.trim(), due_date: form.date });
    setForm({ what: '', date: today });
  };
  const toggleDone = (id: number) => { const next = reminders.map((r) => r.id === id ? { ...r, done: !r.done } : r); setReminders(next); store('ab-reminders', next); };
  const removeReminder = (id: number) => { if (!confirm(lang === 'bn' ? 'এই কাজটি মুছবেন?' : 'Delete this task?')) return; const next = reminders.filter((r) => r.id !== id); setReminders(next); store('ab-reminders', next); };
  const enableNotify = async () => {
    if (!('Notification' in window)) { setNotifMsg(t.notifyNo); return; }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setNotifMsg(t.notifyOn);
      const due = reminders.filter((r) => !r.done && r.date <= today);
      if (due.length) new Notification('AgroBangla', { body: due.map((r) => r.what).join(', ') });
    } else setNotifMsg(t.notifyNo);
  };
  const answer = (kind: 'weather' | 'crop' | 'market') => {
    const bn = lang === 'bn';
    const text = kind === 'weather'
      ? (forecast ? (bn ? `${district.bn} জেলায় আগামী দিনে সর্বোচ্চ তাপমাত্রা প্রায় ${Math.round(maxTemp)} ডিগ্রি, সবচেয়ে বেশি বৃষ্টি ${Math.round(maxRain)} মিলিমিটার হতে পারে।` : `In ${district.en}, the highest temperature ahead is about ${Math.round(maxTemp)} degrees, with up to ${Math.round(maxRain)} millimetres of rain.`) : t.wxFail)
      : kind === 'crop'
        ? (bn ? 'মাটির নাইট্রোজেন, ফসফরাস, পটাশ, পিএইচ আর আবহাওয়ার মান ফসল বাছাই page-এ দিন, মডেল সবচেয়ে উপযুক্ত ফসল বলবে।' : 'Enter soil nitrogen, phosphorus, potassium, pH and weather values on the crop choice page and the model will recommend the most suitable crop.')
        : (bn ? 'বাজার দর page-এ নিজের সংগ্রহ করা দাম রাখুন, আর কৃষকের বাজারে সরাসরি ফসল বিক্রির বিজ্ঞাপন দিন।' : 'Record your own collected prices on the market page, and post crops for direct sale in the farmer marketplace.');
    speakText(text, lang);
    setHeard(text);
  };
  const listen = () => {
    const w = window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onerror: () => void; start: () => void }; webkitSpeechRecognition?: unknown };
    const Rec = w.SpeechRecognition || (w.webkitSpeechRecognition as typeof w.SpeechRecognition);
    if (!Rec) { setHeard(t.voiceNo); return; }
    const rec = new Rec();
    rec.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    rec.onresult = (e) => {
      const said = e.results[0][0].transcript.toLowerCase();
      setHeard(`${t.heard}: ${said}`);
      if (/আবহাওয়া|বৃষ্টি|weather|rain/.test(said)) answer('weather');
      else if (/বাজার|দাম|বিক্রি|market|price|sell/.test(said)) answer('market');
      else answer('crop');
    };
    rec.onerror = () => setHeard(t.voiceNo);
    rec.start();
  };
  return (
    <section className="section reveal">
      <div className="panel p34-tools">
        <h2>🛎️ {t.toolsTitle} — {lang === 'bn' ? district.bn : district.en}</h2>
        {wxErr || !forecast ? <p>{wxErr ? t.wxFail : '…'}</p> : (<>
          <p className={maxRain >= 20 ? 'warn amber' : ''} role="status">{maxRain >= 20 ? `🌧️ ${t.rainWarn}` : `🌤️ ${t.rainOk}`}</p>
          <p className={maxTemp >= 38 ? 'warn amber' : ''} role="status">{maxTemp >= 38 ? `🥵 ${t.heatWarn}` : `🌡️ ${t.heatOk}`}</p>
          <p className="lead small">{t.forecast}: {forecast.rain.map((r, i) => `${Math.round(r)}mm/${Math.round(forecast.tmax[i] || 0)}°`).join(' · ')}</p>
        </>)}
        <h3>⏰ {t.remTitle}</h3>
        <div className="p12-form">
          <label className="field"><span>{t.remWhat}</span><input value={form.what} onChange={(e) => setForm({ ...form, what: e.target.value })} /></label>
          <label className="field"><span>{t.remDate}</span><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        </div>
        <div className="row action-row">
          <button className="primary" onClick={addReminder}>{t.remAdd}</button>
          <button className="ghost dark" onClick={enableNotify}>{t.notify}</button>
        </div>
        {notifMsg && <p role="status">{notifMsg}</p>}
        {reminders.length === 0 ? <p>{t.remEmpty}</p> : reminders.map((r) => (
          <p key={r.id} className="p12-hist">
            <span>{r.done ? '✅' : r.date <= today ? '🔴' : '🟢'} {r.what} · {r.date} · {r.done ? t.done : r.date <= today ? t.due : t.upcoming}</span>
            <span className="row action-row">
              <button className="ghost dark small-btn" onClick={() => toggleDone(r.id)}>{t.done}</button>
              <button className="ghost dark small-btn" onClick={() => removeReminder(r.id)}>{t.del}</button>
            </span>
          </p>))}
        <h3>🎙️ {t.voiceTitle}</h3><p>{t.voiceText}</p>
        <div className="row action-row">
          <button className="primary" onClick={listen}>{t.voiceBtn}</button>
          <button className="ghost dark" onClick={() => answer('weather')}>{t.tipWeather}</button>
          <button className="ghost dark" onClick={() => answer('crop')}>{t.tipCrop}</button>
          <button className="ghost dark" onClick={() => answer('market')}>{t.tipMarket}</button>
        </div>
        {heard && <p role="status">{heard}</p>}
        <h3>📱 {t.installTitle}</h3><p>{t.installText}</p>
        {installEvt
          ? <button className="primary" onClick={async () => { const e = installEvt as unknown as { prompt: () => void }; e.prompt(); setInstallEvt(null); }}>{t.install}</button>
          : <p className="lead small">{t.installHint}</p>}
      </div>
      <div className="panel p34-grow">
        <h2>🌱 {t.growTitle}</h2><p className="lead">{t.growText}</p>
      </div>
      <ShareButtons lang={lang} />
    </section>
  );
}
