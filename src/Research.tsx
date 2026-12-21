import { useState } from 'react';
import data from './ml/researchData.json';

type Lang = 'bn' | 'en';
const FEATURES = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'] as const;
type Feature = typeof FEATURES[number];

const R = {
  bn: {
    title: 'গবেষণা ও পরীক্ষা-নিরীক্ষা', text: 'ডেটাসেট, মডেল তুলনা আর ভুল বিশ্লেষণ — সব সংখ্যা আসল প্রশিক্ষণের তথ্য থেকে হিসাব করা।',
    dataset: 'ডেটাসেট এক্সপ্লোরার', rows: 'রেকর্ড', crops: 'ফসল', perCrop: 'প্রতি ফসলে রেকর্ড', missing: 'অনুপস্থিত মান', duplicates: 'ডুপ্লিকেট',
    balanced: 'প্রতিটি ফসলের ঠিক ১০০টি করে রেকর্ড — ডেটাসেটটি ভারসাম্যপূর্ণ, তবে বাস্তব মাঠের তথ্য সাধারণত এমন পরিষ্কার হয় না।',
    distribution: 'মান বণ্টন (হিস্টোগ্রাম)', selectFeature: 'কোন মান দেখবেন', mean: 'গড়', median: 'মধ্যমা', range: 'সীমা', std: 'মানক বিচ্যুতি',
    profile: 'ফসলের প্রোফাইল এক্সপ্লোরার', selectCrop: 'ফসল বেছে নিন', typicalRange: 'সাধারণ সীমা (১০–৯০ শতাংশ)', profileNote: 'প্রশিক্ষণের তথ্যে ওই ফসলের ১০০টি রেকর্ড থেকে হিসাব করা।',
    correlation: 'মানগুলোর পারস্পরিক সম্পর্ক', corrNote: '১ মানে একসঙ্গে বাড়ে, −১ মানে বিপরীতে, ০ মানে সম্পর্ক নেই। সবচেয়ে শক্তিশালী সম্পর্ক ফসফরাস–পটাশিয়াম (০.৭৪)।',
    compare: 'মডেল তুলনা গভীরভাবে', cvChart: 'ক্রস-ভ্যালিডেশন নির্ভুলতা (± মানক বিচ্যুতি)', baselineNote: 'সবচেয়ে ঘন ফসল অনুমান করলে নির্ভুলতা মাত্র ৪.৫৫% — মডেলগুলো তার চেয়ে অনেক এগিয়ে।',
    perClass: 'ফসল অনুযায়ী ফলাফল (পরীক্ষার তথ্য)', crop: 'ফসল', precision: 'প্রিসিশন', recall: 'রিকল', f1: 'এফ-ওয়ান', support: 'নমুনা',
    perClassNote: '২২টি ফসলের মধ্যে ১৬টি সম্পূর্ণ সঠিক। শুধু মাষকলাই, মসুর ও ধানের রিকল ৯৫%।',
    errors: 'ভুল বিশ্লেষণ: ৪৪০টির মধ্যে ৩টি ভুল', actual: 'আসল ফসল', predicted: 'মডেল বলেছে', confidence: 'আস্থা', trueProb: 'আসল ফসলের সম্ভাবনা',
    errorNote: 'তিনটি ভুলই কাছাকাছি প্রোফাইলের ফসলের মধ্যে। মসুরের ক্ষেত্রে ব্যবধান মাত্র ১.৩ শতাংশ পয়েন্ট — প্রায় সমান। তাই শীর্ষ-৩ পরামর্শ দেখানো হয়, একটি উত্তর চাপিয়ে দেওয়া হয় না।',
    repro: 'পুনরুৎপাদনযোগ্যতা ও সেটিংস', reproText: 'প্রশিক্ষণ ১,৭৬০ / পরীক্ষা ৪৪০ (স্তরীভূত বিভাজন, seed ৪২)। র‍্যান্ডম ফরেস্ট: ৩০০ গাছ, Gini, max_features = sqrt, seed ৪২। মডেল বাছাই ৫-ভাঁজ ক্রস-ভ্যালিডেশনে, পরীক্ষার তথ্য বাছাইয়ে ব্যবহার হয়নি। একই seed ও বিভাজনে একই ফলাফল আবার পাওয়া যায়।',
    tracker: 'সীমাবদ্ধতা কাটানোর অগ্রগতি', limitation: 'সীমাবদ্ধতা', status: 'অবস্থা', done: 'সম্পন্ন', progress: 'চলমান', future: 'পরিকল্পনা',
    limRows: [
      ['সীমার বাইরের মানে ভুল আস্থা (যেমন pH ১৩.৫)', 'সম্পন্ন — সীমা আটকানো ও সতর্কতা'],
      ['একটি উত্তরে অনিশ্চয়তা লুকানো', 'সম্পন্ন — শীর্ষ-৩, আস্থা ও নির্ভরযোগ্যতা সূচক'],
      ['মৌসুমের তথ্য মডেলে নেই', 'চলমান — মৌসুম মিলের ব্যাজ ও নির্দেশিকা; retrain ভবিষ্যতে'],
      ['বাংলাদেশের মাঠের তথ্য নয়', 'পরিকল্পনা — স্থানীয় তথ্য সংগ্রহ ও যাচাই'],
      ['মাটির ধরন, লবণাক্ততা, সেচের তথ্য নেই', 'পরিকল্পনা — নতুন featureসহ retrain'],
      ['সম্ভাবনার ক্যালিব্রেশন যাচাই হয়নি', 'পরিকল্পনা — calibration curve ও SHAP ব্যাখ্যা'],
    ],
  },
  en: {
    title: 'Research & experiments', text: 'Dataset, model comparison and error analysis — every number computed from the real training data.',
    dataset: 'Dataset explorer', rows: 'records', crops: 'crops', perCrop: 'records per crop', missing: 'missing values', duplicates: 'duplicates',
    balanced: 'Exactly 100 records per crop — the dataset is balanced, though real field data is rarely this clean.',
    distribution: 'Value distribution (histogram)', selectFeature: 'Value to inspect', mean: 'Mean', median: 'Median', range: 'Range', std: 'Std. deviation',
    profile: 'Crop profile explorer', selectCrop: 'Choose a crop', typicalRange: 'Typical range (10–90th percentile)', profileNote: 'Computed from that crop’s 100 training records.',
    correlation: 'Correlation between values', corrNote: '1 means they rise together, −1 opposite, 0 no relation. Strongest pair: phosphorus–potassium (0.74).',
    compare: 'Model comparison in depth', cvChart: 'Cross-validation accuracy (± std. deviation)', baselineNote: 'Guessing the most frequent crop gives only 4.55% — every model is far ahead of that baseline.',
    perClass: 'Per-crop results (test set)', crop: 'Crop', precision: 'Precision', recall: 'Recall', f1: 'F1', support: 'Support',
    perClassNote: '16 of 22 crops are perfect. Only black gram, lentil and rice have 95% recall.',
    errors: 'Error analysis: 3 mistakes out of 440', actual: 'Actual crop', predicted: 'Model said', confidence: 'Confidence', trueProb: 'Actual crop probability',
    errorNote: 'All three mistakes are between crops with similar profiles. Lentil missed by only 1.3 percentage points — nearly a tie. That is why top-3 suggestions are shown instead of forcing one answer.',
    repro: 'Reproducibility & settings', reproText: 'Train 1,760 / test 440 (stratified split, seed 42). Random Forest: 300 trees, Gini, max_features = sqrt, seed 42. Model selected by 5-fold cross-validation; the test set was not used for selection. Same seed and split reproduce the same result.',
    tracker: 'Limitation-overcome tracker', limitation: 'Limitation', status: 'Status', done: 'Done', progress: 'In progress', future: 'Planned',
    limRows: [
      ['False confidence outside the range (e.g. pH 13.5)', 'Done — range blocking and warnings'],
      ['Uncertainty hidden behind one answer', 'Done — top-3, confidence and reliability indicator'],
      ['No season feature in the model', 'In progress — season-fit badge and guide; retrain later'],
      ['Not Bangladesh field data', 'Planned — local data collection and validation'],
      ['No soil texture, salinity or irrigation data', 'Planned — retrain with new features'],
      ['Probability calibration not yet checked', 'Planned — calibration curve and SHAP explanations'],
    ],
  },
} as const;

export default function ResearchSection({ lang, labels, cropName, fmt }: {
  lang: Lang; labels: string[]; cropName: (crop: string) => string; fmt: (v: number | string) => string;
}) {
  const t = R[lang];
  const [feature, setFeature] = useState<Feature>('rainfall');
  const [crop, setCrop] = useState('rice');
  const ds = data.dataset;
  const hist = ds.histograms[feature];
  const stats = ds.featureStats[feature];
  const maxCount = Math.max(...hist.counts);
  const profile = data.cropProfiles[crop as keyof typeof data.cropProfiles];
  const pct = (v: number) => fmt((v * 100).toFixed(2)) + '%';
  const num = (v: number, d = 1) => fmt(v.toFixed(d));

  return (
    <div className="panel research-panel">
      <h3>🔬 {t.title}</h3><p className="lead small">{t.text}</p>

      <h4>{t.dataset}</h4>
      <div className="metric-cards">
        <div className="metric-card"><b>{fmt('2,200')}</b><span>{t.rows}</span></div>
        <div className="metric-card"><b>{fmt(22)}</b><span>{t.crops}</span></div>
        <div className="metric-card"><b>{fmt(100)}</b><span>{t.perCrop}</span></div>
        <div className="metric-card"><b>{fmt(0)} / {fmt(0)}</b><span>{t.missing} / {t.duplicates}</span></div>
      </div>
      <p className="lead small">{t.balanced}</p>

      <div className="dash-grid">
        <div>
          <h4>{t.distribution}</h4>
          <label className="field compact"><span>{t.selectFeature}</span>
            <select value={feature} onChange={(e) => setFeature(e.target.value as Feature)}>
              {FEATURES.map((f, i) => <option key={f} value={f}>{labels[i]}</option>)}
            </select></label>
          <div className="histogram" role="img" aria-label={t.distribution}>
            {hist.counts.map((c, i) => (
              <span key={i} className="hist-bar" title={`${num(hist.edges[i])}–${num(hist.edges[i + 1])}: ${fmt(c)}`}
                style={{ height: `${Math.max(3, (c / maxCount) * 100)}%` }} />
            ))}
          </div>
          <div className="hist-axis"><span>{num(stats.min)}</span><span>{num(stats.max)}</span></div>
          <p className="lead small">{t.mean} {num(stats.mean)} · {t.median} {num(stats.median)} · {t.std} {num(stats.std)} · {t.range} {num(stats.min)}–{num(stats.max)}</p>
        </div>
        <div>
          <h4>{t.profile}</h4>
          <label className="field compact"><span>{t.selectCrop}</span>
            <select value={crop} onChange={(e) => setCrop(e.target.value)}>
              {ds.crops.map((c) => <option key={c} value={c}>{cropName(c)}</option>)}
            </select></label>
          <div className="table-wrap"><table className="profile-table">
            <thead><tr><th>{t.crop}</th><th>{t.median}</th><th>{t.typicalRange}</th></tr></thead>
            <tbody>{FEATURES.map((f, i) => {
              const p = profile.features[f];
              return <tr key={f}><td>{labels[i]}</td><td>{num(p.median)}</td><td>{num(p.p10)} – {num(p.p90)}</td></tr>;
            })}</tbody>
          </table></div>
          <p className="lead small">{t.profileNote}</p>
        </div>
      </div>

      <h4>{t.correlation}</h4>
      <div className="corr-wrap"><div className="corr-grid" role="img" aria-label={t.correlation}>
        <span className="corr-head" />
        {FEATURES.map((f, i) => <span key={f} className="corr-head">{labels[i]}</span>)}
        {ds.correlation.matrix.map((row, i) => [
          <span key={'h' + i} className="corr-head row-head">{labels[i]}</span>,
          ...row.map((v, j) => (
            <span key={i + '-' + j} className="corr-cell" title={`${labels[i]} × ${labels[j]}: ${fmt(v.toFixed(2))}`}
              style={{ background: v >= 0 ? `rgba(22,163,74,${0.08 + Math.abs(v) * 0.75})` : `rgba(217,119,6,${0.08 + Math.abs(v) * 0.75})` }}>
              {fmt(v.toFixed(2))}
            </span>)),
        ])}
      </div></div>
      <p className="lead small">{t.corrNote}</p>

      <h4>{t.compare}</h4>
      <p className="lead small">{t.cvChart}</p>
      {data.models.map((m) => (
        <div key={m.model} className="imp-row cv-row"><span>{m.model}</span>
          <div className="bar"><i style={{ width: `${Math.max(2, m.cvAccuracyMean * 100)}%` }} /></div>
          <b>{pct(m.cvAccuracyMean)}{m.cvAccuracyStd > 0 ? ` ± ${fmt((m.cvAccuracyStd * 100).toFixed(2))}` : ''}</b></div>
      ))}
      <p className="lead small">{t.baselineNote}</p>

      <h4>{t.perClass}</h4>
      <div className="table-wrap perclass-wrap"><table className="profile-table">
        <thead><tr><th>{t.crop}</th><th>{t.precision}</th><th>{t.recall}</th><th>{t.f1}</th><th>{t.support}</th></tr></thead>
        <tbody>{data.perClass.map((r) => (
          <tr key={r.crop} className={r.f1 < 1 ? 'warn-row' : ''}>
            <td>{cropName(r.crop)}</td><td>{pct(r.precision)}</td><td>{pct(r.recall)}</td><td>{pct(r.f1)}</td><td>{fmt(r.support)}</td>
          </tr>))}</tbody>
      </table></div>
      <p className="lead small">{t.perClassNote}</p>

      <h4>{t.errors}</h4>
      <div className="error-grid">
        {data.errorAnalysis.misclassified.map((e) => (
          <div key={e.datasetIndex} className="error-card">
            <p><span>{t.actual}</span><b>{cropName(e.trueLabel)}</b></p>
            <p><span>{t.predicted}</span><b>{cropName(e.predictedLabel)}</b></p>
            <p><span>{t.confidence}</span><b>{fmt((e.predictedProbability * 100).toFixed(1))}%</b></p>
            <p><span>{t.trueProb}</span><b>{fmt((e.trueLabelProbability * 100).toFixed(1))}%</b></p>
            <small>{FEATURES.map((f, i) => `${labels[i]} ${num(e.features[f])}`).join(' · ')}</small>
          </div>
        ))}
      </div>
      <p className="lead small">{t.errorNote}</p>

      <h4>{t.repro}</h4>
      <p className="lead small">{t.reproText}</p>

      <h4>{t.tracker}</h4>
      <div className="table-wrap"><table className="profile-table">
        <thead><tr><th>{t.limitation}</th><th>{t.status}</th></tr></thead>
        <tbody>{t.limRows.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
