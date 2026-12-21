import React, { useEffect, useState } from 'react';
import { load, store, toast } from './lib/pro';
import { predictCrops, CROP_NAMES } from './ml/predict';
import type { Lang } from './V12';

export function ModalGuard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dialogs = [...document.querySelectorAll<HTMLElement>('[role="dialog"], .auth-overlay, .v12-overlay')];
      const top = dialogs[dialogs.length - 1];
      if (!top) return;
      if (e.key === 'Escape') {
        const close = top.querySelector<HTMLElement>('[data-close], .auth-close, [aria-label="বন্ধ করুন"], [aria-label="Close"]');
        if (close) { e.preventDefault(); close.click(); }
        return;
      }
      if (e.key !== 'Tab') return;
      const focusables = [...top.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
  return null;
}

const FIELDS = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'] as const;
interface Scenario { id: number; name: string; values: number[]; }

export function ScenarioCompare({ lang }: { lang: Lang }) {
  const bn = lang === 'bn';
  const [values, setValues] = useState<number[]>([90, 42, 43, 20.9, 82, 6.5, 202.9]);
  const [name, setName] = useState('');
  const [items, setItems] = useState<Scenario[]>(() => load('ab-scenarios', []));
  const save = () => {
    const item: Scenario = { id: Date.now(), name: name.trim() || (bn ? `পরিস্থিতি ${items.length + 1}` : `Scenario ${items.length + 1}`), values };
    const next = [item, ...items].slice(0, 8);
    setItems(next); store('ab-scenarios', next); setName('');
    toast(bn ? 'পরিস্থিতি সংরক্ষণ হয়েছে ✓' : 'Scenario saved ✓');
  };
  const remove = (id: number) => {
    if (!confirm(bn ? 'এই পরিস্থিতিটি মুছবেন?' : 'Delete this scenario?')) return;
    const next = items.filter((x) => x.id !== id);
    setItems(next); store('ab-scenarios', next);
  };
  return (
    <section className="section page v14-section" aria-label={bn ? 'সংরক্ষিত পরিস্থিতি তুলনা' : 'Saved scenario comparison'}>
      <div className="panel pro-panel">
        <h2>⚖️ {bn ? 'সংরক্ষিত পরিস্থিতি তুলনা' : 'Saved scenario comparison'}</h2>
        <p className="lead small">{bn ? 'মাটি ও আবহাওয়ার মান সংরক্ষণ করে পাশাপাশি তুলনা করুন কোন পরিস্থিতিতে কোন ফসল এগিয়ে।' : 'Save soil and weather values and compare which crop leads in each situation.'}</p>
        <div className="p12-form v14-grid7">
          {FIELDS.map((f, i) => (
            <label className="field" key={f}><span>{f}</span>
              <input type="number" step="any" value={values[i]} onChange={(e) => setValues(values.map((v, j) => j === i ? Number(e.target.value) : v))} />
            </label>))}
        </div>
        <div className="v14-row">
          <label className="field v14-grow"><span>{bn ? 'নাম' : 'Name'}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={bn ? 'যেমন: বর্ষার জমি' : 'e.g. Monsoon plot'} /></label>
          <button className="primary" onClick={save}>{bn ? 'সংরক্ষণ করুন' : 'Save scenario'}</button>
        </div>
        {items.length === 0
          ? <p className="v12-empty">{bn ? 'এখনো কোনো পরিস্থিতি সংরক্ষণ হয়নি।' : 'No scenario saved yet.'}</p>
          : <div className="v12-table-wrap"><table className="v12-table">
            <thead><tr><th>{bn ? 'নাম' : 'Name'}</th><th>{bn ? 'সেরা ফসল' : 'Top crop'}</th><th>{bn ? 'সম্ভাবনা' : 'Probability'}</th><th>{bn ? 'দ্বিতীয় বিকল্প' : 'Second option'}</th><th></th></tr></thead>
            <tbody>{items.map((s) => {
              const top = predictCrops(s.values).slice(0, 2);
              const label = (c: string) => CROP_NAMES[c] ? `${CROP_NAMES[c].icon} ${bn ? CROP_NAMES[c].bn : CROP_NAMES[c].en}` : c;
              return <tr key={s.id}><td><strong>{s.name}</strong><br /><small>{s.values.join(' · ')}</small></td>
                <td>{label(top[0].crop)}</td><td>{(top[0].probability * 100).toFixed(1)}%</td>
                <td>{label(top[1].crop)} {(top[1].probability * 100).toFixed(1)}%</td>
                <td><button className="ghost dark small-btn" onClick={() => remove(s.id)}>{bn ? 'মুছুন' : 'Delete'}</button></td></tr>;
            })}</tbody></table></div>}
      </div>
    </section>
  );
}

const DURATIONS: Record<string, number> = {
  rice: 120, jute: 120, maize: 100, banana: 330, mango: 365, potato: 90, onion: 120,
  tomato: 90, wheat: 110, lentil: 100, mustard: 90, watermelon: 85, papaya: 270,
};
interface PlotPlanItem { plotId: number; crop: string; season: string; sowing: string; }

export function PlotCropPlan({ lang }: { lang: Lang }) {
  const bn = lang === 'bn';
  const plots = load<{ id: number; name: string }[]>('ab-plots', []);
  const [plans, setPlans] = useState<PlotPlanItem[]>(() => load('ab-plot-plans', []));
  const [form, setForm] = useState({ plotId: 0, crop: 'rice', season: 'rabi', sowing: new Date().toISOString().slice(0, 10) });
  const save = () => {
    const plotId = form.plotId || plots[0]?.id;
    if (!plotId) { toast(bn ? 'আগে একটি জমি যোগ করুন।' : 'Add a plot first.'); return; }
    const next = [{ ...form, plotId }, ...plans.filter((p) => p.plotId !== plotId)];
    setPlans(next); store('ab-plot-plans', next);
    toast(bn ? 'জমির ফসল পরিকল্পনা সংরক্ষণ হয়েছে ✓' : 'Plot crop plan saved ✓');
  };
  const seasonLabel = (s: string) => bn ? ({ rabi: 'রবি', kharif1: 'খরিফ-১', kharif2: 'খরিফ-২' } as Record<string, string>)[s] : ({ rabi: 'Rabi', kharif1: 'Kharif-1', kharif2: 'Kharif-2' } as Record<string, string>)[s];
  return (
    <div className="panel pro-panel v14-plan">
      <h3>🗓️ {bn ? 'জমি অনুযায়ী ফসল পরিকল্পনা' : 'Plot-wise crop plan'}</h3>
      <p className="lead small">{bn ? 'প্রতিটি জমিতে ফসল ও মৌসুম ঠিক করুন। ফসল তোলার আনুমানিক সময় গাইড অনুযায়ী দেখানো হয়।' : 'Assign a crop and season to each plot. Harvest timing follows the crop guide.'}</p>
      {plots.length === 0
        ? <p className="v12-empty">{bn ? 'জমি যোগ করলেই এখানে পরিকল্পনা করা যাবে।' : 'Add a plot to plan its crop here.'}</p>
        : <>
          <div className="p12-form">
            <label className="field"><span>{bn ? 'জমি' : 'Plot'}</span>
              <select value={form.plotId || plots[0].id} onChange={(e) => setForm({ ...form, plotId: Number(e.target.value) })}>
                {plots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="field"><span>{bn ? 'ফসল' : 'Crop'}</span>
              <select value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}>
                {Object.entries(CROP_NAMES).map(([key, c]) => <option key={key} value={key}>{c.icon} {bn ? c.bn : c.en}</option>)}</select></label>
            <label className="field"><span>{bn ? 'মৌসুম' : 'Season'}</span>
              <select value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })}>
                <option value="rabi">{seasonLabel('rabi')}</option><option value="kharif1">{seasonLabel('kharif1')}</option><option value="kharif2">{seasonLabel('kharif2')}</option></select></label>
            <label className="field"><span>{bn ? 'বপনের তারিখ' : 'Sowing date'}</span>
              <input type="date" value={form.sowing} onChange={(e) => setForm({ ...form, sowing: e.target.value })} /></label>
          </div>
          <button className="primary" onClick={save}>{bn ? 'পরিকল্পনা সংরক্ষণ করুন' : 'Save plan'}</button>
          {plans.length > 0 && <div className="v14-plans">{plans.map((p) => {
            const days = DURATIONS[p.crop] || 110;
            const harvest = new Date(new Date(p.sowing).getTime() + days * 86400000);
            const left = Math.ceil((harvest.getTime() - Date.now()) / 86400000);
            const crop = CROP_NAMES[p.crop];
            return <article className="v14-plan-card" key={p.plotId}>
              <strong>{plots.find((x) => x.id === p.plotId)?.name || (bn ? 'জমি' : 'Plot')}</strong>
              <span>{crop ? `${crop.icon} ${bn ? crop.bn : crop.en}` : p.crop} · {seasonLabel(p.season)}</span>
              <span>{bn ? 'ফসল তোলার আনুমানিক তারিখ' : 'Estimated harvest'}: {harvest.toLocaleDateString(bn ? 'bn-BD' : 'en-GB')}</span>
              <span className="v14-count">{left > 0 ? (bn ? `আর ${left} দিন` : `${left} days to go`) : (bn ? 'ফসল তোলার সময় হয়েছে' : 'Harvest time is here')}</span>
            </article>;
          })}</div>}
        </>}
    </div>
  );
}

export function SettingsExtras({ lang }: { lang: Lang }) {
  const bn = lang === 'bn';
  const [font, setFont] = useState(() => load('ab-font-size', 'normal'));
  const [motion, setMotion] = useState(() => load('ab-reduce-motion', false));
  useEffect(() => {
    document.documentElement.dataset.fontSize = font;
    document.documentElement.classList.toggle('reduce-motion', motion);
    store('ab-font-size', font); store('ab-reduce-motion', motion);
  }, [font, motion]);
  const exportData = () => {
    const data: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('ab-')) data[k] = load(k, null);
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'agrobangla-data.json'; a.click(); URL.revokeObjectURL(a.href);
    toast(bn ? 'তথ্য ডাউনলোড হয়েছে ✓' : 'Data downloaded ✓');
  };
  const clearCache = () => {
    if (!confirm(bn ? 'সংরক্ষিত তথ্য মুছে ফেলবেন? প্রোফাইল ও সেটিংস থাকবে।' : 'Clear saved data? Profile and settings will stay.')) return;
    const keep = ['ab-profile', 'ab-settings', 'ab-lang', 'ab-font-size', 'ab-reduce-motion'];
    Object.keys(localStorage).filter((k) => k.startsWith('ab-') && !keep.includes(k)).forEach((k) => localStorage.removeItem(k));
    toast(bn ? 'তথ্য পরিষ্কার হয়েছে ✓' : 'Data cleared ✓');
  };
  return (
    <>
      <label>{bn ? 'লেখার আকার' : 'Font size'}<span className="seg">
        {[['normal', bn ? 'সাধারণ' : 'Normal'], ['large', bn ? 'বড়' : 'Large'], ['xlarge', bn ? 'আরো বড়' : 'Extra large']].map(([v, label]) => (
          <button key={v} className={font === v ? 'on' : ''} aria-pressed={font === v} onClick={() => setFont(v)}>{label}</button>))}
      </span></label>
      <label className="check"><input type="checkbox" checked={motion} onChange={(e) => setMotion(e.target.checked)} /> {bn ? 'অ্যানিমেশন কমান' : 'Reduce motion'}</label>
      <div className="v14-settings-btns">
        <button className="ghost dark small-btn" onClick={exportData}>{bn ? 'তথ্য ডাউনলোড' : 'Export data'}</button>
        <button className="ghost dark small-btn" onClick={clearCache}>{bn ? 'তথ্য পরিষ্কার' : 'Clear data'}</button>
      </div>
    </>
  );
}
