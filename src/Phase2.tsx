import React, { useState } from 'react';
import { pushRow } from './lib/supabase';

type Lang = 'bn' | 'en';

const DISEASES = [
  { cropBn: 'ধান', cropEn: 'Rice', nameBn: 'ব্লাস্ট রোগ', nameEn: 'Rice blast', symBn: 'পাতায় চোখের মতো ধূসর-বাদামি দাগ, শীষের গোড়া পচে ভেঙে পড়ে।', symEn: 'Eye-shaped grey-brown spots on leaves; neck of the panicle rots and breaks.', treatBn: 'রোগমুক্ত বীজ, অতিরিক্ত ইউরিয়া এড়ানো, আক্রান্ত জমিতে উপজেলা কৃষি অফিসের পরামর্শে ছত্রাকনাশক।', treatEn: 'Use clean seed, avoid excess urea, and apply fungicide only on upazila agriculture office advice.' },
  { cropBn: 'ধান', cropEn: 'Rice', nameBn: 'ব্যাকটেরিয়াল লিফ ব্লাইট', nameEn: 'Bacterial leaf blight', symBn: 'পাতার কিনারা থেকে হলুদ হয়ে শুকিয়ে আসে, ঢেউয়ের মতো দাগ।', symEn: 'Yellowing and drying from leaf edges with wavy margins.', treatBn: 'আক্রান্ত গাছ সরানো, জমির পানি নিয়ন্ত্রণ, প্রতিরোধী জাত ব্যবহার।', treatEn: 'Remove infected plants, manage field water, use resistant varieties.' },
  { cropBn: 'আলু', cropEn: 'Potato', nameBn: 'লেট ব্লাইট (মড়ক)', nameEn: 'Late blight', symBn: 'পাতায় পানিভেজা কালচে দাগ, ভোরে পাতার নিচে সাদা ছত্রাক।', symEn: 'Water-soaked dark spots; white mould under leaves in the morning.', treatBn: 'রোগমুক্ত বীজ আলু, কুয়াশা-ঠান্ডায় সতর্কতা, পরামর্শ অনুযায়ী ম্যানকোজেব জাতীয় ছত্রাকনাশক।', treatEn: 'Disease-free seed tubers, watch foggy cold weather, mancozeb-type fungicide on advice.' },
  { cropBn: 'টমেটো', cropEn: 'Tomato', nameBn: 'আর্লি ব্লাইট', nameEn: 'Early blight', symBn: 'নিচের পাতায় গোল গোল বাদামি দাগ, মাঝে বলয়।', symEn: 'Round brown spots with rings on lower leaves.', treatBn: 'আক্রান্ত পাতা ছাঁটা, গোড়ায় পানি দেওয়া, ফসল আবর্তন।', treatEn: 'Prune infected leaves, water at the base, rotate crops.' },
  { cropBn: 'টমেটো', cropEn: 'Tomato', nameBn: 'ব্যাকটেরিয়াল উইল্ট', nameEn: 'Bacterial wilt', symBn: 'গাছ হঠাৎ ঝিমিয়ে পড়ে, পাতা সবুজ থাকতেই ঢলে যায়।', symEn: 'Sudden wilting while leaves stay green.', treatBn: 'আক্রান্ত গাছ তুলে পুড়িয়ে ফেলা, একই জমিতে টমেটো/বেগুন বারবার না করা।', treatEn: 'Uproot and burn infected plants; avoid repeated tomato/brinjal on the same plot.' },
];

const FERT: Record<string, { bn: string; en: string; urea: [number, number]; tsp: [number, number]; mop: [number, number]; yieldKg: [number, number] }> = {
  rice: { bn: 'ধান (বোরো)', en: 'Rice (Boro)', urea: [240, 270], tsp: [90, 110], mop: [60, 80], yieldKg: [5500, 7000] },
  potato: { bn: 'আলু', en: 'Potato', urea: [280, 330], tsp: [170, 200], mop: [220, 260], yieldKg: [25000, 35000] },
  tomato: { bn: 'টমেটো', en: 'Tomato', urea: [300, 360], tsp: [180, 220], mop: [140, 180], yieldKg: [30000, 45000] },
  maize: { bn: 'ভুট্টা', en: 'Maize', urea: [330, 380], tsp: [120, 150], mop: [90, 120], yieldKg: [7000, 9500] },
  mustard: { bn: 'সরিষা', en: 'Mustard', urea: [150, 180], tsp: [110, 140], mop: [50, 70], yieldKg: [1200, 1800] },
  onion: { bn: 'পেঁয়াজ', en: 'Onion', urea: [200, 240], tsp: [130, 160], mop: [120, 150], yieldKg: [14000, 20000] },
};

const L = {
  bn: { guide: 'রোগ গাইড (সাধারণ তথ্য)', guideNote: 'এগুলো সাধারণ লক্ষণ-ভিত্তিক তথ্য, রোগ নির্ণয় নয়। নিশ্চিত হতে উপজেলা কৃষি অফিসে পাতা নিয়ে যান। সূত্র: BARI/DAE সাধারণ সুপারিশ।', sym: 'লক্ষণ', treat: 'করণীয়', fert: 'সার মাত্রা হিসাব', fertNote: 'প্রতি হেক্টরে সাধারণ সুপারিশের range থেকে হিসাব। মাটি পরীক্ষা ছাড়া এটা চূড়ান্ত মাত্রা নয়।', crop: 'ফসল', area: 'জমি (শতাংশ)', status: 'মাটির NPK অবস্থা', low: 'কম', mid: 'মাঝারি', high: 'বেশি', kg: 'কেজি', yieldT: 'ফলন ও লাভের হিসাব', price: 'প্রতি কেজি দাম (টাকা)', cost: 'মোট খরচ (টাকা)', estYield: 'সম্ভাব্য ফলন', income: 'সম্ভাব্য আয়', profit: 'সম্ভাব্য লাভ', yieldNote: 'ফলনের range সাধারণ জাতভিত্তিক ধারণা, গ্যারান্টি নয়।', field: 'মাঠের তথ্য পাঠান', fieldNote: 'আপনার আসল ফলাফল পাঠালে ভবিষ্যতে বাংলাদেশের data দিয়ে model retrain করা যাবে। এখন এই device-এ save হয়; Supabase যুক্ত হলে database-এ যাবে।', district: 'জেলা', season: 'মৌসুম', result: 'কী ফসল হলো / ফলন কেমন', submit: 'পাঠান', sent: 'ধন্যবাদ! তথ্য save হয়েছে ✓', rabi: 'রবি', kharif1: 'খরিফ-১', kharif2: 'খরিফ-২' },
  en: { guide: 'Disease guide (general information)', guideNote: 'General symptom information, not a diagnosis. For certainty, take the leaf to your upazila agriculture office. Source: general BARI/DAE guidance.', sym: 'Symptoms', treat: 'What to do', fert: 'Fertilizer dose calculator', fertNote: 'Calculated from general per-hectare recommendation ranges. Without a soil test this is not a final dose.', crop: 'Crop', area: 'Land (shotangsho)', status: 'Soil NPK status', low: 'Low', mid: 'Medium', high: 'High', kg: 'kg', yieldT: 'Yield and profit estimator', price: 'Price per kg (taka)', cost: 'Total cost (taka)', estYield: 'Estimated yield', income: 'Estimated income', profit: 'Estimated profit', yieldNote: 'Yield ranges are general variety-based estimates, not a guarantee.', field: 'Send field data', fieldNote: 'Your real results will help retrain the model on Bangladeshi data in future. Saved on this device now; goes to the database once Supabase is connected.', district: 'District', season: 'Season', result: 'What crop grew / how was the yield', submit: 'Send', sent: 'Thank you! Saved ✓', rabi: 'Rabi', kharif1: 'Kharif-1', kharif2: 'Kharif-2' },
};

export default function Phase2({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [crop, setCrop] = useState('rice');
  const [area, setArea] = useState(33);
  const [status, setStatus] = useState(1);
  const [price, setPrice] = useState(30);
  const [cost, setCost] = useState(15000);
  const [field, setField] = useState({ crop: 'Rice', district: 'Mymensingh', season: 'rabi', n: 90, p: 42, k: 43, ph: 6.5, result: '' });
  const [msg, setMsg] = useState('');
  const ha = area * 0.00404686;
  const f = FERT[crop];
  const factor = [1.15, 1, 0.8][status];
  const dose = (r: [number, number]) => `${Math.round(r[0] * ha * factor)}–${Math.round(r[1] * ha * factor)} ${t.kg}`;
  const yLow = Math.round(f.yieldKg[0] * ha), yHigh = Math.round(f.yieldKg[1] * ha);
  const submitField = async () => {
    const row = { ...field, date: new Date().toISOString().slice(0, 10) };
    try { const prev = JSON.parse(localStorage.getItem('ab-field-reports') || '[]'); localStorage.setItem('ab-field-reports', JSON.stringify([row, ...prev].slice(0, 100))); } catch { }
    await pushRow('field_reports', { crop: field.crop, district: field.district, season: field.season, n: field.n, p: field.p, k: field.k, ph: field.ph, result: field.result });
    setMsg(t.sent);
  };
  return (
    <div className="p12-phase2">
      <div className="panel">
        <h3>{t.guide}</h3><p className="warn amber">⚠️ {t.guideNote}</p>
        <div className="p12-diseases">{DISEASES.map((d) => (
          <div key={d.nameEn} className="p12-disease">
            <strong>{lang === 'bn' ? d.cropBn : d.cropEn} — {lang === 'bn' ? d.nameBn : d.nameEn}</strong>
            <p><b>{t.sym}:</b> {lang === 'bn' ? d.symBn : d.symEn}</p>
            <p><b>{t.treat}:</b> {lang === 'bn' ? d.treatBn : d.treatEn}</p>
          </div>))}
        </div>
      </div>
      <div className="p12-grid">
        <div className="panel">
          <h3>{t.fert}</h3><p>{t.fertNote}</p>
          <label className="field"><span>{t.crop}</span><select value={crop} onChange={(e) => setCrop(e.target.value)}>{Object.entries(FERT).map(([k, v]) => <option key={k} value={k}>{lang === 'bn' ? v.bn : v.en}</option>)}</select></label>
          <label className="field"><span>{t.area}</span><input type="number" min="1" value={area} onChange={(e) => setArea(+e.target.value)} /></label>
          <label className="field"><span>{t.status}</span><select value={status} onChange={(e) => setStatus(+e.target.value)}><option value={0}>{t.low}</option><option value={1}>{t.mid}</option><option value={2}>{t.high}</option></select></label>
          <ul className="calc-list">
            <li>Urea: <b>{dose(f.urea)}</b></li>
            <li>TSP: <b>{dose(f.tsp)}</b></li>
            <li>MoP: <b>{dose(f.mop)}</b></li>
          </ul>
        </div>
        <div className="panel">
          <h3>{t.yieldT}</h3><p>{t.yieldNote}</p>
          <label className="field"><span>{t.price}</span><input type="number" min="0" value={price} onChange={(e) => setPrice(+e.target.value)} /></label>
          <label className="field"><span>{t.cost}</span><input type="number" min="0" value={cost} onChange={(e) => setCost(+e.target.value)} /></label>
          <ul className="calc-list">
            <li>{t.estYield}: <b>{yLow}–{yHigh} {t.kg}</b></li>
            <li>{t.income}: <b>{Math.round(yLow * price)}–{Math.round(yHigh * price)}</b></li>
            <li>{t.profit}: <b>{Math.round(yLow * price - cost)}–{Math.round(yHigh * price - cost)}</b></li>
          </ul>
        </div>
      </div>
      <div className="panel">
        <h3>{t.field}</h3><p>{t.fieldNote}</p>
        {msg && <p className="warn amber" role="status">{msg}</p>}
        <div className="p12-form">
          <label className="field"><span>{t.crop}</span><input value={field.crop} onChange={(e) => setField({ ...field, crop: e.target.value })} /></label>
          <label className="field"><span>{t.district}</span><input value={field.district} onChange={(e) => setField({ ...field, district: e.target.value })} /></label>
          <label className="field"><span>{t.season}</span><select value={field.season} onChange={(e) => setField({ ...field, season: e.target.value })}><option value="rabi">{t.rabi}</option><option value="kharif1">{t.kharif1}</option><option value="kharif2">{t.kharif2}</option></select></label>
          {(['n', 'p', 'k', 'ph'] as const).map((k) => (
            <label key={k} className="field"><span>{k.toUpperCase()}</span><input type="number" step="any" value={field[k]} onChange={(e) => setField({ ...field, [k]: +e.target.value })} /></label>))}
          <label className="field"><span>{t.result}</span><input value={field.result} onChange={(e) => setField({ ...field, result: e.target.value })} /></label>
        </div>
        <button className="primary" onClick={submitField}>{t.submit}</button>
      </div>
    </div>
  );
}
