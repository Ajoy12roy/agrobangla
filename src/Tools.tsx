import React, { useEffect, useMemo, useState } from 'react';
import { DISTRICTS } from './data';
import { load, store, toast } from './lib/pro';
import type { Lang } from './V12';

const L = {
  bn: {
    title: 'স্মার্ট চাষের সরঞ্জাম', text: 'মাটির স্বাস্থ্য স্কোর, সারের সময়সূচি, ৭ দিনের আবহাওয়া আর ফসলের ক্যালেন্ডার — সব এক পাতায়।',
    soilScore: 'মাটির স্বাস্থ্য স্কোর', soilNote: 'সাধারণ সীমার সঙ্গে মিলিয়ে স্কোর করা হয়েছে।',
    score: 'স্কোর', good: 'ভালো', mid: 'মাঝারি', weak: 'দুর্বল — মাটি পরীক্ষা করান',
    fert: 'সারের সময়সূচি', fertNote: 'আপনার জমির আয়তন অনুযায়ী ধাপে ধাপে সারের হিসাব।',
    cropGroup: 'ফসলের ধরন', land: 'জমি (শতাংশ)', urea: 'ইউরিয়া', tsp: 'টিএসপি', mop: 'এমওপি', kg: 'কেজি',
    basal: 'জমি তৈরির সময়', tiller: 'কুশি/বাড়ন্ত পর্যায়ে', panicle: 'শীষ/ফুল আসার আগে',
    weather7: '৭ দিনের আবহাওয়া', weatherErr: 'আবহাওয়া পাওয়া যাচ্ছে না। ইন্টারনেট পরীক্ষা করুন।', rainMm: 'বৃষ্টি (মিমি)',
    calendar: 'ফসলের ক্যালেন্ডার', sowDate: 'বপনের তারিখ', cropName: 'ফসলের নাম', addReminders: 'কাজের তালিকায় যোগ করুন',
    calNote: 'বপনের তারিখ থেকে ধাপগুলোর তারিখ হিসাব করা হয়েছে।', calAdded: 'টি কাজ তালিকায় যোগ হয়েছে।',
    stages: ['অঙ্কুরোদগম পরীক্ষা', 'আগাছা পরিষ্কার ও প্রথম সার', 'পোকা-রোগ পর্যবেক্ষণ', 'ফুল/শীষ পর্যায়ে যত্ন', 'ফসল কাটার প্রস্তুতি'],
    report: 'কৃষক রিপোর্ট ছাপুন', reportText: 'প্রোফাইল, জমি, শেষ পরামর্শ ও মাটির স্কোর এক পাতায় ছাপুন বা PDF রাখুন।',
    print: '🖨️ রিপোর্ট ছাপুন / PDF', district: 'জেলা', loading: 'আসছে…',
    groups: { rice: 'ধান', vegetable: 'সবজি', pulse: 'ডাল', oilseed: 'তেল ফসল', other: 'অন্যান্য' } as Record<string, string>,
  },
  en: {
    title: 'Smart farming tools', text: 'Soil health score, fertilizer schedule, 7-day weather and crop calendar — all on one page.',
    soilScore: 'Soil health score', soilNote: 'Scored against general healthy ranges.',
    score: 'Score', good: 'Good', mid: 'Moderate', weak: 'Weak — get a soil test',
    fert: 'Fertilizer schedule', fertNote: 'Stage-by-stage amounts calculated for your land size.',
    cropGroup: 'Crop type', land: 'Land (decimal)', urea: 'Urea', tsp: 'TSP', mop: 'MoP', kg: 'kg',
    basal: 'At land preparation', tiller: 'Tillering / growth stage', panicle: 'Before flowering / panicle',
    weather7: '7-day weather', weatherErr: 'Weather unavailable. Check your internet.', rainMm: 'Rain (mm)',
    calendar: 'Crop calendar', sowDate: 'Sowing date', cropName: 'Crop name', addReminders: 'Add to task list',
    calNote: 'Stage dates are calculated from your sowing date.', calAdded: 'tasks added to your list.',
    stages: ['Check germination', 'Weeding and first fertilizer', 'Pest and disease check', 'Flowering stage care', 'Harvest preparation'],
    report: 'Print farmer report', reportText: 'Print or save as PDF: profile, plots, latest advice and soil score on one page.',
    print: '🖨️ Print report / PDF', district: 'District', loading: 'Loading…',
    groups: { rice: 'Rice', vegetable: 'Vegetables', pulse: 'Pulses', oilseed: 'Oilseeds', other: 'Other' } as Record<string, string>,
  },
};

const FERT_PER_DECIMAL: Record<string, { urea: number; tsp: number; mop: number }> = {
  rice: { urea: 1.1, tsp: 0.45, mop: 0.35 },
  vegetable: { urea: 1.4, tsp: 0.8, mop: 0.6 },
  pulse: { urea: 0.25, tsp: 0.7, mop: 0.3 },
  oilseed: { urea: 0.7, tsp: 0.7, mop: 0.4 },
  other: { urea: 0.8, tsp: 0.5, mop: 0.4 },
};

function rangeScore(v: number, lo: number, hi: number, span: number) {
  if (v >= lo && v <= hi) return 20;
  const d = v < lo ? lo - v : v - hi;
  return Math.max(0, Math.round(20 * (1 - d / span)));
}

export default function ToolsPage({ lang, districtIndex }: { lang: Lang; districtIndex: number }) {
  const t = L[lang];
  const lastMl = load<{ values?: Record<string, number> }[]>('ab-ml-history', [])[0]?.values || {};
  const [soil, setSoil] = useState({
    n: Number(lastMl.N ?? 60), p: Number(lastMl.P ?? 40), k: Number(lastMl.K ?? 60),
    ph: Number(lastMl.ph ?? 6.5), humidity: Number(lastMl.humidity ?? 75),
  });
  const [group, setGroup] = useState('rice');
  const [land, setLand] = useState(33);
  const [district, setDistrict] = useState(districtIndex);
  const [days, setDays] = useState<{ date: string; max: number; min: number; rain: number }[] | null>(null);
  const [wxErr, setWxErr] = useState(false);
  const [cropName, setCropName] = useState('');
  const [sowDate, setSowDate] = useState(new Date().toISOString().slice(0, 10));

  const parts = useMemo(() => [
    { label: 'N', score: rangeScore(soil.n, 40, 90, 70) },
    { label: 'P', score: rangeScore(soil.p, 25, 60, 60) },
    { label: 'K', score: rangeScore(soil.k, 40, 90, 90) },
    { label: 'pH', score: rangeScore(soil.ph, 6, 7, 2.5) },
    { label: lang === 'bn' ? 'আর্দ্রতা' : 'Humidity', score: rangeScore(soil.humidity, 60, 85, 45) },
  ], [soil, lang]);
  const total = parts.reduce((s, p) => s + p.score, 0);

  useEffect(() => {
    let alive = true;
    setDays(null); setWxErr(false);
    const d = DISTRICTS[district];
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=7`)
      .then((r) => { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then((j) => {
        if (!alive) return;
        setDays(j.daily.time.map((date: string, i: number) => ({ date, max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_sum[i] })));
      }).catch(() => { if (alive) setWxErr(true); });
    return () => { alive = false; };
  }, [district]);

  const fert = FERT_PER_DECIMAL[group];
  const fertRows = [
    { label: t.urea, total: fert.urea * land, splits: [0.25, 0.4, 0.35] },
    { label: t.tsp, total: fert.tsp * land, splits: [1, 0, 0] },
    { label: t.mop, total: fert.mop * land, splits: [0.6, 0, 0.4] },
  ];
  const splitLabels = [t.basal, t.tiller, t.panicle];
  const maxRain = Math.max(10, ...(days || []).map((d) => d.rain));

  const addCalendar = () => {
    const offsets = [7, 21, 45, 75, 105];
    const base = new Date(`${sowDate}T00:00:00`);
    if (Number.isNaN(base.getTime())) return;
    const existing = load<{ id: number; what: string; date: string; done: boolean }[]>('ab-reminders', []);
    const added = offsets.map((off, i) => {
      const d = new Date(base); d.setDate(d.getDate() + off);
      return { id: Date.now() + i, what: `${cropName.trim() || t.cropName}: ${t.stages[i]}`, date: d.toISOString().slice(0, 10), done: false };
    });
    store('ab-reminders', [...added, ...existing]);
    dispatchEvent(new Event('ab-notif-updated'));
    toast(`${added.length} ${t.calAdded}`);
  };

  const printReport = () => {
    const profile = load<{ name?: string; village?: string; district?: string; phone?: string }>('ab-profile', {});
    const plots = load<{ name: string; crop?: string; area?: number }[]>('ab-plots', []);
    const history = load<{ top?: { crop: string; probability: number }[] }[]>('ab-ml-history', []);
    const esc = (x: unknown) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const lines = [
      `${lang === 'bn' ? 'নাম' : 'Name'}: ${esc(profile.name || '-')}`,
      `${lang === 'bn' ? 'গ্রাম/জেলা' : 'Village/District'}: ${esc(profile.village || '-')} / ${esc(profile.district || '-')}`,
      `${lang === 'bn' ? 'মোবাইল' : 'Phone'}: ${esc(profile.phone || '-')}`,
      `${t.soilScore}: ${total}/100 (N ${soil.n}, P ${soil.p}, K ${soil.k}, pH ${soil.ph})`,
      ...plots.map((p) => `${lang === 'bn' ? 'জমি' : 'Plot'}: ${esc(p.name)}${p.crop ? ` · ${esc(p.crop)}` : ''}`),
      ...(history[0]?.top?.length ? [`${lang === 'bn' ? 'শেষ পরামর্শ' : 'Latest advice'}: ${esc(history[0].top[0].crop)} (${Math.round(history[0].top[0].probability * 100)}%)`] : []),
      t.soilNote,
    ];
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>AgroBangla</title><style>body{font-family:system-ui,sans-serif;padding:40px;line-height:1.8;color:#14301f}h1{font-size:24px}</style></head><body><h1>🌱 AgroBangla — ${esc(t.report)}</h1><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 350); }
  };

  const soilFields: { key: keyof typeof soil; label: string; min: number; max: number; step: number }[] = [
    { key: 'n', label: 'N', min: 0, max: 140, step: 1 },
    { key: 'p', label: 'P', min: 0, max: 145, step: 1 },
    { key: 'k', label: 'K', min: 0, max: 205, step: 1 },
    { key: 'ph', label: 'pH', min: 3.5, max: 9.9, step: 0.1 },
    { key: 'humidity', label: lang === 'bn' ? 'আর্দ্রতা %' : 'Humidity %', min: 10, max: 100, step: 1 },
  ];

  return (
    <section className="section page">
      <h2>🛠️ {t.title}</h2>
      <p className="lead">{t.text}</p>

      <div className="panel pro-panel">
        <h3>🌍 {t.soilScore}: <span className="v12-score">{total}/100</span> <small>({total >= 75 ? t.good : total >= 50 ? t.mid : t.weak})</small></h3>
        <div className="p12-form">
          {soilFields.map((f) => (
            <label key={f.key} className="field">{f.label}: {soil[f.key]}
              <input type="range" min={f.min} max={f.max} step={f.step} value={soil[f.key]}
                onChange={(e) => setSoil({ ...soil, [f.key]: Number(e.target.value) })} />
            </label>))}
        </div>
        <div className="v12-bars">
          {parts.map((p) => (
            <div key={p.label} className="v12-bar-row"><span>{p.label}</span>
              <span className="v12-bar-track"><span className="v12-bar-fill" style={{ width: `${p.score * 5}%` }} /></span>
              <b>{p.score}/20</b></div>))}
        </div>
        <small className="v12-note">{t.soilNote}</small>
      </div>

      <div className="panel pro-panel">
        <h3>🧪 {t.fert}</h3>
        <div className="p12-form">
          <label className="field">{t.cropGroup}
            <select value={group} onChange={(e) => setGroup(e.target.value)}>
              {Object.keys(FERT_PER_DECIMAL).map((g) => <option key={g} value={g}>{t.groups[g]}</option>)}
            </select></label>
          <label className="field">{t.land}
            <input type="number" min={1} value={land} onChange={(e) => setLand(Math.max(1, Number(e.target.value) || 1))} /></label>
        </div>
        <div className="v12-table-wrap"><table className="v12-table">
          <thead><tr><th></th>{splitLabels.map((s) => <th key={s}>{s}</th>)}<th>{t.score === 'স্কোর' ? 'মোট' : 'Total'}</th></tr></thead>
          <tbody>{fertRows.map((r) => (
            <tr key={r.label}><th>{r.label}</th>
              {r.splits.map((s, i) => <td key={i}>{s ? `${(r.total * s).toFixed(1)} ${t.kg}` : '—'}</td>)}
              <td><b>{r.total.toFixed(1)} {t.kg}</b></td></tr>))}
          </tbody></table></div>
        <small className="v12-note">{t.fertNote}</small>
      </div>

      <div className="panel pro-panel">
        <h3>🌦️ {t.weather7}</h3>
        <label className="field">{t.district}
          <select value={district} onChange={(e) => setDistrict(Number(e.target.value))}>
            {DISTRICTS.map((d, i) => <option key={d.en} value={i}>{lang === 'bn' ? d.bn : d.en}</option>)}
          </select></label>
        {wxErr && <p className="v12-empty">{t.weatherErr}</p>}
        {!days && !wxErr && <p className="v12-empty">{t.loading}</p>}
        {days && (
          <div className="v12-wx-chart" role="img" aria-label={t.weather7}>
            {days.map((d) => (
              <div key={d.date} className="v12-wx-day">
                <span className="v12-wx-temp">{Math.round(d.max)}°/{Math.round(d.min)}°</span>
                <span className="v12-wx-track"><span className="v12-wx-fill" style={{ height: `${Math.max(4, (d.rain / maxRain) * 100)}%` }} /></span>
                <span>{d.rain.toFixed(1)}</span>
                <small>{new Date(`${d.date}T00:00:00`).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'short', day: 'numeric' })}</small>
              </div>))}
          </div>)}
        <small className="v12-note">{t.rainMm} · Open-Meteo</small>
      </div>

      <div className="panel pro-panel">
        <h3>🗓️ {t.calendar}</h3>
        <div className="p12-form">
          <label className="field">{t.cropName}<input value={cropName} onChange={(e) => setCropName(e.target.value)} /></label>
          <label className="field">{t.sowDate}<input type="date" value={sowDate} onChange={(e) => setSowDate(e.target.value)} /></label>
        </div>
        <ol className="v12-stages">
          {[7, 21, 45, 75, 105].map((off, i) => {
            const d = new Date(`${sowDate}T00:00:00`); d.setDate(d.getDate() + off);
            return <li key={off}><b>{d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</b> — {t.stages[i]}</li>;
          })}
        </ol>
        <button className="primary" onClick={addCalendar}>{t.addReminders}</button>
        <br /><small className="v12-note">{t.calNote}</small>
      </div>

      <div className="panel pro-panel">
        <h3>🖨️ {t.report}</h3>
        <p className="lead small">{t.reportText}</p>
        <button className="primary" onClick={printReport}>{t.print}</button>
      </div>
    </section>
  );
}
