import React, { useEffect, useMemo, useState } from 'react';
type Lang = 'bn' | 'en';
function load<T>(k: string, d: T): T { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } }
export type IntlPrefs = { country: string; currency: string; weight: string; area: string; tz: string; dateFmt: string };
export const intlPrefs = (): IntlPrefs => load('ab-intl', { country: 'BD', currency: 'BDT', weight: 'kg', area: 'bigha', tz: 'Asia/Dhaka', dateFmt: 'dmy' });
const RATES: Record<string, number> = { BDT: 1, INR: 0.83, USD: 0.0091, EUR: 0.0084 };
export function fmtMoney(bdt: number, lang: Lang) {
  const p = intlPrefs(); const v = bdt * (RATES[p.currency] || 1);
  try { return new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', { style: 'currency', currency: p.currency, maximumFractionDigits: p.currency === 'BDT' || p.currency === 'INR' ? 0 : 2 }).format(v); }
  catch { return `${p.currency} ${v.toFixed(2)}`; }
}
export function fmtDate(ts: number, lang: Lang) {
  const p = intlPrefs();
  try { return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { timeZone: p.tz, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ts)); }
  catch { return new Date(ts).toLocaleString(); }
}
const L = {
  bn: { intl: 'দেশ ও একক', country: 'দেশ', currency: 'মুদ্রা', weight: 'ওজন', area: 'জমির একক', tz: 'সময় অঞ্চল', conv: 'একক রূপান্তর', amount: 'পরিমাণ (টাকা/কেজি/বিঘা)', note: 'মুদ্রার হার আনুমানিক নির্দেশক হার; লেনদেনের আগে যাচাই করুন।', saved: 'সংরক্ষিত ✓',
    mlTitle: 'মডেলের মান ও যাচাই', model: 'মডেল', version: 'সংস্করণ', data: 'তথ্য', test: 'পরীক্ষার নির্ভুলতা', calib: 'আত্মবিশ্বাসের অর্থ', calibTxt: 'শতাংশটি ৩০০টি গাছের ভোটের অংশ; এটি সম্ভাবনা-সূচক, ফলনের নিশ্চয়তা নয়। ৬০%-এর নিচে হলে দ্বিতীয়/তৃতীয় বিকল্পও দেখুন।',
    ood: 'তথ্যের পরিসর থেকে দূরত্ব', oodNone: 'এখনো কোনো ফলাফল নেই — ফসল বাছাই করলেই এখানে যাচাই দেখা যাবে।', inside: 'সব মান প্রশিক্ষণ তথ্যের পরিসরের ভিতরে', outside: 'কিছু মান পরিসরের বাইরে — ফলাফলে সতর্ক থাকুন',
    contrib: 'কোন তথ্য সবচেয়ে বেশি প্রভাব ফেলে', audit: 'ফলাফলের হিসাব ডাউনলোড (CSV)', field: 'মাঠের তথ্যের মান', fieldNone: 'এখনো মাঠের তথ্য জমা হয়নি। “আরো” পাতা থেকে তথ্য জমা দিলে এখানে ফসল/জেলা অনুযায়ী হিসাব দেখা যাবে।',
    byCrop: 'ফসল অনুযায়ী', byDistrict: 'জেলা অনুযায়ী', total: 'মোট জমা', drift: 'পরিসর যাচাই', driftOk: 'জমা তথ্য প্রশিক্ষণ পরিসরের ভিতরে আছে', driftBad: 'কিছু জমা তথ্য পরিসরের বাইরে — যাচাই দরকার',
    retrain: 'আবার প্রশিক্ষণের ধাপ', steps: ['মাঠের তথ্য সংগ্রহ ও যাচাই', 'ভুল/অসম্পূর্ণ সারি বাদ ও লেবেল পরীক্ষা', 'Train/Test ভাগ (stratified)', 'একাধিক মডেল তুলনা (cross-validation)', 'সেরা মডেল নির্বাচন ও পরীক্ষা', 'ওয়েবসাইটে নতুন মডেল প্রকাশ ও সংস্করণ নথি'] },
  en: { intl: 'Country & units', country: 'Country', currency: 'Currency', weight: 'Weight', area: 'Land unit', tz: 'Time zone', conv: 'Unit converter', amount: 'Amount (BDT / kg / bigha)', note: 'Currency rates are indicative only; verify before any transaction.', saved: 'Saved ✓',
    mlTitle: 'Model quality & verification', model: 'Model', version: 'Version', data: 'Data', test: 'Test accuracy', calib: 'What confidence means', calibTxt: 'The percentage is the share of 300 tree votes; it is a confidence indicator, not a yield guarantee. Below 60%, also consider the second/third options.',
    ood: 'Distance from training range', oodNone: 'No prediction yet — predict a crop and verification will appear here.', inside: 'All values are inside the training data range', outside: 'Some values are outside the range — treat the result with caution',
    contrib: 'Most influential inputs', audit: 'Download prediction audit log (CSV)', field: 'Field-data quality', fieldNone: 'No field data submitted yet. Submit from the More page and crop/district counts will appear here.',
    byCrop: 'By crop', byDistrict: 'By district', total: 'Total submissions', drift: 'Range check', driftOk: 'Submitted data sits inside the training ranges', driftBad: 'Some submitted data is outside the ranges — review needed',
    retrain: 'Retraining pipeline', steps: ['Collect and verify field data', 'Remove bad rows, check labels', 'Stratified train/test split', 'Compare models with cross-validation', 'Select and test the best model', 'Publish to the website with version notes'] },
};
export function IntlSettings({ lang }: { lang: Lang }) {
  const t = L[lang]; const [p, setP] = useState<IntlPrefs>(intlPrefs); const [amt, setAmt] = useState('1000'); const [done, setDone] = useState(false);
  const set = (k: keyof IntlPrefs, v: string) => { const n = { ...p, [k]: v }; setP(n); try { localStorage.setItem('ab-intl', JSON.stringify(n)); } catch { } dispatchEvent(new Event('ab-intl-updated')); setDone(true); setTimeout(() => setDone(false), 1400); };
  const a = Number(amt) || 0;
  const sel = (label: string, k: keyof IntlPrefs, opts: [string, string][]) => (
    <label className="v17-field"><span>{label}</span><select aria-label={label} value={p[k]} onChange={(e) => set(k, e.target.value)}>{opts.map(([v, s]) => <option key={v} value={v}>{s}</option>)}</select></label>);
  return (<div className="v17-intl">
    <strong>🌍 {t.intl} {done && <em className="v17-saved">{t.saved}</em>}</strong>
    <div className="v17-grid">
      {sel(t.country, 'country', [['BD', '🇧🇩 Bangladesh'], ['IN', '🇮🇳 India'], ['US', '🇺🇸 United States'], ['GB', '🇬🇧 United Kingdom'], ['OTHER', lang === 'bn' ? 'অন্য দেশ' : 'Other']])}
      {sel(t.currency, 'currency', [['BDT', '৳ BDT'], ['INR', '₹ INR'], ['USD', '$ USD'], ['EUR', '€ EUR']])}
      {sel(t.weight, 'weight', [['kg', 'kg'], ['lb', 'lb'], ['maund', lang === 'bn' ? 'মণ' : 'Maund']])}
      {sel(t.area, 'area', [['bigha', lang === 'bn' ? 'বিঘা' : 'Bigha'], ['acre', lang === 'bn' ? 'একর' : 'Acre'], ['hectare', lang === 'bn' ? 'হেক্টর' : 'Hectare'], ['shotangsho', lang === 'bn' ? 'শতাংশ' : 'Shotangsho']])}
      {sel(t.tz, 'tz', [['Asia/Dhaka', 'Asia/Dhaka'], ['Asia/Kolkata', 'Asia/Kolkata'], ['UTC', 'UTC'], ['America/New_York', 'America/New_York'], ['Europe/London', 'Europe/London']])}
    </div>
    <label className="v17-field"><span>{t.conv} — {t.amount}</span><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} /></label>
    <p className="v17-conv">{fmtMoney(a, lang)} · {(a * 2.20462).toFixed(1)} lb · {(a / 37.324).toFixed(2)} maund · {(a * 0.3306).toFixed(2)} acre · {(a * 0.1338).toFixed(3)} hectare · {fmtDate(Date.now(), lang)}</p>
    <small>{t.note}</small>
  </div>);
}
const RANGES: Record<string, [number, number]> = { N: [0, 140], P: [5, 145], K: [5, 205], temperature: [8.83, 43.68], humidity: [14.26, 99.98], ph: [3.5, 9.94], rainfall: [20.21, 298.56] };
const IMPORTANCE: [string, string, number][] = [['আর্দ্রতা', 'Humidity', 32.7], ['নাইট্রোজেন', 'Nitrogen', 22.6], ['বৃষ্টিপাত', 'Rainfall', 16.5], ['পটাশিয়াম', 'Potassium', 12.4], ['ফসফরাস', 'Phosphorus', 9.8], ['তাপমাত্রা', 'Temperature', 3.4], ['pH', 'pH', 2.6]];
export function MlTrustPanel({ lang }: { lang: Lang }) {
  const t = L[lang];
  const history = load<{ id: number; date: string; values?: Record<string, number>; top?: { crop: string; probability: number }[] }[]>('ab-ml-history', []);
  const field = load<{ crop?: string; district?: string; n?: number; p?: number; k?: number; ph?: number }[]>('ab-field-reports', []);
  const last = history[0]?.values;
  const ood = useMemo(() => {
    if (!last) return null;
    let worst = 0; const out: string[] = [];
    for (const [k, [lo, hi]] of Object.entries(RANGES)) { const v = Number(last[k]); if (!Number.isFinite(v)) continue;
      const d = v < lo ? (lo - v) / (hi - lo) : v > hi ? (v - hi) / (hi - lo) : 0; worst = Math.max(worst, d); if (d > 0) out.push(k); }
    return { score: Math.min(100, Math.round(worst * 100)), out };
  }, [last]);
  const countBy = (key: 'crop' | 'district') => { const m = new Map<string, number>(); field.forEach((f) => { const v = String(f[key] || '—'); m.set(v, (m.get(v) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8); };
  const driftBad = field.some((f) => (f.ph !== undefined && (f.ph < 3.5 || f.ph > 9.94)) || (f.n !== undefined && (f.n < 0 || f.n > 140)));
  const exportAudit = () => {
    const rows = [['date', 'crop', 'probability', 'N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'],
      ...history.map((h) => [h.date, h.top?.[0]?.crop || '', String(h.top?.[0]?.probability ?? ''), ...['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'].map((k) => String(h.values?.[k] ?? ''))])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'agrobangla-prediction-audit.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  return (<section className="section v17-ml" aria-label={t.mlTitle}>
    <div className="panel v17-panel">
      <h3>🤖 {t.mlTitle}</h3>
      <div className="v17-cards">
        <div><span>{t.model}</span><strong>Random Forest · 300 {lang === 'bn' ? 'গাছ' : 'trees'}</strong></div>
        <div><span>{t.version}</span><strong>v17.0.0 · model 1.0</strong></div>
        <div><span>{t.data}</span><strong>2,200 · 22 {lang === 'bn' ? 'ফসল' : 'crops'}</strong></div>
        <div><span>{t.test}</span><strong>99.32% (437/440)</strong></div>
      </div>
      <p><strong>{t.calib}:</strong> {t.calibTxt}</p>
      <h4>{t.ood}</h4>
      {ood ? <><div className="v17-meter" role="meter" aria-valuenow={ood.score} aria-valuemin={0} aria-valuemax={100} aria-label={t.ood}><span style={{ width: `${Math.max(4, ood.score)}%` }} className={ood.score > 0 ? 'bad' : ''} /></div>
        <p>{ood.score === 0 ? `✅ ${t.inside}` : `⚠️ ${t.outside}: ${ood.out.join(', ')} (${ood.score}%)`}</p></> : <p>{t.oodNone}</p>}
      <h4>{t.contrib}</h4>
      <div className="v17-bars">{IMPORTANCE.map(([bn, en, v]) => <div key={en}><span>{lang === 'bn' ? bn : en}</span><i><b style={{ width: `${v * 2.6}%` }} /></i><em>{v}%</em></div>)}</div>
      <button className="ghost dark small-btn" onClick={exportAudit} disabled={!history.length}>⬇️ {t.audit} ({history.length})</button>
      <h4>🌾 {t.field} — {t.total}: {field.length}</h4>
      {field.length ? <><div className="v17-two">
        <div><strong>{t.byCrop}</strong>{countBy('crop').map(([k, v]) => <p key={k}>{k}: {v}</p>)}</div>
        <div><strong>{t.byDistrict}</strong>{countBy('district').map(([k, v]) => <p key={k}>{k}: {v}</p>)}</div></div>
        <p>{driftBad ? `⚠️ ${t.drift}: ${t.driftBad}` : `✅ ${t.drift}: ${t.driftOk}`}</p></> : <p>{t.fieldNone}</p>}
      <h4>🔁 {t.retrain}</h4>
      <ol className="v17-steps">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
    </div>
  </section>);
}

export function OfflineBanner({ lang }: { lang: Lang }) {
  const [off, setOff] = useState(!navigator.onLine);
  useEffect(() => { const on = () => setOff(false); const offFn = () => setOff(true);
    addEventListener('online', on); addEventListener('offline', offFn);
    return () => { removeEventListener('online', on); removeEventListener('offline', offFn); }; }, []);
  if (!off) return null;
  return <div className="v17-offline" role="alert">📴 {lang === 'bn' ? 'ইন্টারনেট নেই — সংরক্ষিত তথ্য দেখা যাচ্ছে, সংযোগ ফিরলেই সব হালনাগাদ হবে।' : 'You are offline — showing saved data; everything will update when connection returns.'}</div>;
}
