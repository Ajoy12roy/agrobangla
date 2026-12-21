import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type Lang = 'bn' | 'en';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const DURATIONS = [5600, 4600, 5600, 6800, 6000, 7600, 5600, 5600, 7600, 9400];
const STARTS = DURATIONS.reduce<number[]>((a, _d, i) => [...a, i === 0 ? 0 : a[i - 1] + DURATIONS[i - 1]], []);
const TOTAL = DURATIONS.reduce((a, b) => a + b, 0);
const BN = '০১২৩৪৫৬৭৮৯';
const fmt = (v: number | string, lang: Lang) => (lang === 'bn' ? String(v).replace(/[0-9]/g, (d) => BN[+d]) : String(v));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const boldNums = (text: string) =>
  text.split(/([0-9০-৯][0-9০-৯,./%]*)/g).map((part, idx) =>
    /^[0-9০-৯]/.test(part) ? <strong key={idx} className="tp-flow-num">{part}</strong> : part,
  );
const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const stag = (p: number, i: number, n: number) => clamp01(p * (n + 5) - i) ** 0.7;

const MODELS = [
  { bn: 'র‍্যান্ডম ফরেস্ট', en: 'Random Forest', cv: 99.49, color: '#16a34a' },
  { bn: 'গ্রেডিয়েন্ট বুস্টিং', en: 'Gradient Boosting', cv: 98.98, color: '#0284c7' },
  { bn: 'ডিসিশন ট্রি', en: 'Decision Tree', cv: 98.52, color: '#d97706' },
  { bn: 'এসভিএম (আরবিএফ)', en: 'SVM (RBF)', cv: 97.61, color: '#9333ea' },
  { bn: 'লজিস্টিক রিগ্রেশন', en: 'Logistic Regression', cv: 96.76, color: '#db2777' },
  { bn: 'কেএনএন (কে=৫)', en: 'KNN (k=5)', cv: 96.59, color: '#0d9488' },
];
const FEATURES = ['N', 'P', 'K', 'Temp', 'Humidity', 'pH', 'Rainfall'];
const SAMPLE = [
  ['90', '42', '43', '20.9', '82', '6.5', '202.9', 'rice'],
  ['78', '48', '41', '25.6', '80', '6.9', '175.2', 'jute'],
  ['85', '58', '41', '21.8', '17', '7.0', '80.4', 'maize'],
  ['20', '135', '200', '23.7', '92', '5.9', '112.6', 'banana'],
];
const WRONG = new Set([123, 287, 401]);

const FLOW: Record<Lang, [string, string][]> = {
  bn: [
    ['Kaggle তথ্য (২,২০০ সারি)', 'মডেল শেখার জন্য আসল মাটি ও আবহাওয়ার উদাহরণ'],
    ['তথ্য পরিষ্কার', 'ফাঁকা বা নকল সারি না থাকায় পক্ষপাত হয় না'],
    ['Train/Test ভাগ (১,৭৬০/৪৪০)', 'সৎ পরীক্ষার জন্য ৪৪০টি অদেখা সারি আলাদা রাখা'],
    ['5-Fold ক্রস-ভ্যালিডেশন', '৫ ভাঁজের গড় ভাগ্যনির্ভর ফল এড়ায়'],
    ['৬ মডেলের তুলনা', 'Test না ছুঁয়ে সেরা মডেল বেছে নেওয়া'],
    ['র‍্যান্ডম ফরেস্ট বাছাই (৩০০ গাছ)', '৩০০ গাছ মিলে ভোট দিয়ে ভুল কমায়'],
    ['ফলাফল যাচাই ৯৯.৩২%', 'অদেখা তথ্যে ৪৩৭/৪৪০ সঠিকতার প্রমাণ'],
    ['AgroBangla ওয়েবসাইট (ধান ৯৫%)', 'কৃষকের মাটির মানে তাৎক্ষণিক ফসলের পরামর্শ'],
  ],
  en: [
    ['Kaggle Dataset (2,200 records)', 'Real soil & climate examples for the model to learn'],
    ['Data Cleaning', 'Zero missing or duplicate rows avoids bias'],
    ['Train/Test Split (1,760/440)', 'Keeps 440 unseen rows for an honest check'],
    ['5-Fold Cross-Validation', 'Mean of 5 folds prevents lucky splits'],
    ['6 Models Compared', 'Picks the strongest model without touching test data'],
    ['Random Forest Selected (300 trees)', '300 trees vote together to reduce errors'],
    ['Test Result 99.32%', 'Proves 437/440 accuracy on unseen data'],
    ['AgroBangla Website (Rice 95%)', 'Turns soil inputs into crop advice for farmers'],
  ],
};

const STR = {
  bn: {
    lead: 'Kaggle-এর তথ্য থেকে ওয়েবসাইটের ফলাফল পর্যন্ত — মডেলটি ঠিক কীভাবে, কোন হিসাব করে শিখলো।',
    titles: ['তথ্যের উৎস: Kaggle', 'পরিষ্কার যাচাই', 'Train / Test ভাগ', '5-Fold Cross-Validation', 'ছয় মডেলের তুলনা', 'গাছের গণিত: Gini', 'ফলাফল যাচাই', 'ভোট থেকে ফলাফল', 'AgroBangla: কৃষকের হাতে', 'সম্পূর্ণ কর্মপ্রবাহ'],
    captions: [
      'Kaggle-এর Crop Recommendation dataset: ২,২০০ সারি, ২২ ফসল × ১০০টি, প্রতি সারিতে ৭টি মান + ফসলের নাম।',
      'যাচাইয়ে ফাঁকা মান ০, হুবহু নকল সারি ০ — প্রতিটি ফসল সমান ১০০টি করে।',
      'Stratified ভাগ: প্রতি ফসলের ৮০টি শেখায়, ২০টি পরীক্ষায়। মোট Train ১,৭৬০, Test ৪৪০ — Test মডেল আগে দেখেনি।',
      'Train তথ্যকে ৫ ভাঁজে ভাগ করে পালাক্রমে এক ভাঁজ পরীক্ষা — ৫ স্কোরের গড়ই CV স্কোর।',
      'ছয় মডেলের CV স্কোর তুলনা — সবচেয়ে বেশি র‍্যান্ডম ফরেস্ট, তাই সেটাই বাছাই। Test দিয়ে বাছাই হয়নি।',
      'প্রতিটি গাছ threshold প্রশ্ন করে; Gini impurity সবচেয়ে কম হয় এমন ভাগ বেছে নেয়। এমন ৩০০ গাছ মিলেই বন।',
      'আলাদা রাখা ৪৪০ Test সারিতে ৪৩৭ সঠিক, ৩ ভুল — Accuracy = ৪৩৭/৪৪০ × ১০০ = ৯৯.৩২%।',
      'ওয়েবসাইটে একটি উদাহরণে ৩০০ গাছের ২৮৫টি ধানকে ভোট দেয় — ২৮৫/৩০০ = ৯৫% সম্ভাবনা।',
      'Kaggle-এর তথ্য থেকে শেখা মডেল এখন AgroBangla-তে — কৃষক নিজের মাটির মান দিয়ে ফসলের পরামর্শ পান।',
      'Kaggle তথ্য থেকে AgroBangla ওয়েবসাইট পর্যন্ত — প্রতিটি ধাপ ও তার কারণ এক নজরে।',
    ],
    source: 'উৎস', rows: 'সারি', crops: 'ফসল', per: 'প্রতি ফসল ১০০টি', feats: '৭টি feature + label',
    missing: 'ফাঁকা মান', dup: 'নকল সারি', balanced: 'প্রতি ফসল সমান', clean: 'তথ্য পরিষ্কার ✓',
    train: 'Train (শেখা)', test: 'Test (পরীক্ষা)', perCrop: 'প্রতি ফসল: ৮০ Train + ২০ Test',
    fold: 'ভাঁজ', foldTest: 'পরীক্ষা', foldTrain: 'শেখা', cvEq: 'CV স্কোর = (s₁+s₂+s₃+s₄+s₅) / ৫', foldNote: 'প্রতি ভাঁজে ৩৫২ সারি (১,৭৬০ ÷ ৫)',
    cv: 'CV স্কোর', chosen: '✓ CV দিয়ে বাছাই', notTest: 'Test তখনো ছোঁয়া হয়নি',
    question: 'আর্দ্রতা ≤ ৮২?', yes: 'হ্যাঁ', no: 'না', gini: 'Gini impurity', giniEq: 'G = ১ − Σ pᵢ²',
    lower: 'কম impurity = পরিষ্কার ভাগ ✓', boot: 'Bootstrap নমুনা', randFeat: 'Random feature', trees: '৩০০টি গাছ = Random Forest',
    correct: 'সঠিক', wrong: 'ভুল', acc: 'Accuracy',
    rice: 'ধান', votes: 'গাছের ভোট', prob: 'সম্ভাবনা', other: '১৫ ভোট অন্যদিকে',
    didL: 'কী করা হলো', whyL: 'কেন করা হলো', nextL: 'এরপর কী হবে', finaleTitle: 'Kaggle data থেকে কৃষকের হাতে', finaleSub: 'স্মার্ট কৃষি সহায়ক', full: 'পূর্ণ পর্দা', play: 'চালান', pause: 'থামান', replay: 'আবার', prev: 'আগের', next: 'পরের',
    stepOf: (a: string, b: string) => `ধাপ ${a} / ${b}`,
    manual: 'অ্যানিমেশন কমানো আছে — ধাপ নিজে বেছে দেখুন।',
    real: 'সব সংখ্যা এই প্রকল্পের আসল প্রশিক্ষণ ও পরীক্ষার ফলাফল।',
  },
  en: {
    lead: 'From Kaggle data to the website result — exactly how the model learned, and the maths behind it.',
    titles: ['Source: Kaggle dataset', 'Clean audit', 'Train / test split', '5-fold cross-validation', 'Six models compared', 'Tree maths: Gini', 'Test Result', 'Votes to result', 'AgroBangla finale', 'Full workflow'],
    captions: [
      'Kaggle Crop Recommendation dataset: 2,200 rows, 22 crops × 100, seven values + crop label per row.',
      'Audit: 0 missing values, 0 duplicate rows — every crop has exactly 100 rows.',
      'Stratified split: 80 rows per crop to train, 20 to test. Train 1,760, test 440 — never seen in training.',
      'Training data is split into 5 folds; each fold takes a turn as the test — the CV score is the mean of 5.',
      'Six models compared by CV score — Random Forest is highest, so it is chosen. The test set played no part.',
      'Each tree asks threshold questions and picks the split with the lowest Gini impurity. 300 such trees form the forest.',
      'On the held-out 440 test rows: 437 correct, 3 wrong — accuracy = 437/440 × 100 = 99.32%.',
      'On the website, 285 of 300 trees vote rice for one example — 285/300 = 95% probability.',
      'The model trained on Kaggle data now lives in AgroBangla — farmers enter their soil values and get crop advice.',
      'From Kaggle dataset to AgroBangla website — every step and why it was done.',
    ],
    source: 'Source', rows: 'rows', crops: 'crops', per: '100 per crop', feats: '7 features + label',
    missing: 'Missing values', dup: 'Duplicate rows', balanced: 'Every crop equal', clean: 'Data is clean ✓',
    train: 'Train (learn)', test: 'Test (exam)', perCrop: 'Per crop: 80 train + 20 test',
    fold: 'Fold', foldTest: 'test', foldTrain: 'train', cvEq: 'CV score = (s₁+s₂+s₃+s₄+s₅) / 5', foldNote: '352 rows per fold (1,760 ÷ 5)',
    cv: 'CV score', chosen: '✓ Chosen by CV', notTest: 'Test set untouched until the end',
    question: 'Humidity ≤ 82?', yes: 'Yes', no: 'No', gini: 'Gini impurity', giniEq: 'G = 1 − Σ pᵢ²',
    lower: 'Lower impurity = cleaner split ✓', boot: 'Bootstrap samples', randFeat: 'Random features', trees: '300 trees = Random Forest',
    correct: 'correct', wrong: 'wrong', acc: 'Accuracy',
    rice: 'Rice', votes: 'tree votes', prob: 'probability', other: '15 votes elsewhere',
    didL: 'What was done', whyL: 'Why', nextL: 'What happens next', finaleTitle: 'From Kaggle data to the farmer', finaleSub: 'Smart agriculture assistant', full: 'Fullscreen', play: 'Play', pause: 'Pause', replay: 'Replay', prev: 'Prev', next: 'Next',
    stepOf: (a: string, b: string) => `Step ${a} of ${b}`,
    manual: 'Motion is reduced — step through manually.',
    real: "Every number is from this project's real training and test results.",
  },
} as const;

const EXPLAIN: Record<Lang, [string, string, string][]> = {
  bn: [
    ['Kaggle থেকে ২,২০০ সারির তথ্য নেওয়া হলো — প্রতি সারিতে মাটি ও আবহাওয়ার ৭টি মান আর ফসলের নাম।', 'মডেল শিখতে হলে আগে উদাহরণ লাগে; এই তথ্যই তার পাঠ্যবই।', 'এই তথ্য যাচাই করে পরিষ্কার কিনা দেখা হবে।'],
    ['ফাঁকা মান আর নকল সারি আছে কিনা যাচাই করা হলো — দুটোই শূন্য।', 'নোংরা তথ্যে শিখলে মডেল ভুল শিখবে; প্রতিটি ফসল সমান থাকায় পক্ষপাতও নেই।', 'পরিষ্কার তথ্য এবার শেখা ও পরীক্ষার জন্য ভাগ করা হবে।'],
    ['তথ্যের ৮০% শেখার জন্য, ২০% আলাদা পরীক্ষার জন্য রাখা হলো।', 'পরীক্ষার প্রশ্ন আগে দেখালে নম্বর বিশ্বাসযোগ্য হয় না — তাই Test লুকিয়ে রাখা।', 'শেখার অংশ দিয়ে মডেলগুলোকে যাচাই করা হবে।'],
    ['শেখার তথ্যকে ৫ ভাঁজে ভাগ করে পালাক্রমে পরীক্ষা নেওয়া হলো।', 'একবারের ভাগ্যে ভালো ফল হতে পারে; ৫ বারের গড়ে আসল শক্তি বোঝা যায়।', 'এই গড় স্কোর দিয়েই ছয় মডেলের তুলনা হবে।'],
    ['ছয়টি মডেলের CV স্কোর তুলনা করে র‍্যান্ডম ফরেস্ট বাছাই করা হলো।', 'সবচেয়ে বেশি স্কোর মানেই সবচেয়ে নির্ভরযোগ্য; Test দিয়ে বাছাই করলে তা প্রতারণা হতো।', 'বাছাই করা মডেলের ভিতরের গণিত এবার দেখা যাবে।'],
    ['প্রতিটি গাছ প্রশ্ন করে তথ্য ভাগ করে; Gini হিসাব সবচেয়ে পরিষ্কার ভাগ বেছে দেয়।', '৩০০ গাছের মতামত মিললে এক গাছের ভুল অন্যরা শুধরে দেয়।', 'তৈরি মডেলকে এবার লুকানো Test তথ্যে পরীক্ষা করা হবে।'],
    ['আগে না-দেখা ৪৪০ সারিতে মডেল পরীক্ষা দিল — ৪৩৭টি সঠিক।', 'এটাই প্রমাণ মডেল মুখস্থ করেনি, সত্যিই শিখেছে।', 'এই মডেলই ওয়েবসাইটে বসে কৃষকের মান নিয়ে উত্তর দেবে।'],
    ['কৃষকের দেওয়া মানে ৩০০ গাছ ভোট দিল — ২৮৫টি ধানের পক্ষে।', 'ভোটের অনুপাতই সম্ভাবনা; বেশি ভোট মানে বেশি আত্মবিশ্বাস।', 'শেষ ধাপে পুরো প্রকল্পটা একসাথে দেখা যাবে।'],
    ['শেখা মডেল AgroBangla ওয়েবসাইটে বসানো হলো।', 'গবেষণার কাজ তখনই সার্থক, যখন আসল মানুষ তা ব্যবহার করতে পারে।', 'কৃষক মাটির মান দিলেই ফসলের পরামর্শ, ঋতু ও আবহাওয়াসহ।'],
  ],
  en: [
    ['2,200 rows were taken from Kaggle — seven soil and weather values plus a crop label per row.', 'A model needs examples to learn from; this data is its textbook.', 'Next, the data is audited for cleanliness.'],
    ['Missing values and duplicate rows were checked — both are zero.', 'Dirty data teaches wrong lessons; equal rows per crop avoid bias.', 'The clean data is split for learning and testing.'],
    ['80% of the data is for learning, 20% is held back for the exam.', 'Seeing exam questions early makes the score meaningless, so the test stays hidden.', 'The learning part is used to validate the models.'],
    ['Training data is split into 5 folds, each taking a turn as the test.', 'One lucky split can flatter a model; the mean of five shows real strength.', 'These mean scores compare the six models.'],
    ['Six models were compared by CV score and Random Forest was chosen.', 'Highest score means most reliable; choosing by the test set would be cheating.', 'Next, the maths inside the chosen model.'],
    ['Each tree asks questions to split the data; Gini picks the cleanest split.', '300 trees voting together correct each other\'s mistakes.', 'The trained model now faces the hidden test data.'],
    ['The model sat an exam on 440 unseen rows — 437 correct.', 'This proves it truly learned instead of memorising.', 'This model goes into the website to answer farmers.'],
    ['On a farmer\'s values, 300 trees voted — 285 for rice.', 'The vote share is the probability; more votes, more confidence.', 'Finally, the whole project together.'],
    ['The trained model was placed inside the AgroBangla website.', 'Research matters when real people can use it.', 'Farmers enter soil values and get crop advice with season and weather.'],
  ],
};

function Tree({ tone, size }: { tone: number; size: number }) {
  const g = ['#16a34a', '#65a30d', '#059669'];
  return (
    <svg viewBox="0 0 40 48" width={size} height={size * 1.2} aria-hidden="true">
      <rect x="17.5" y="34" width="5" height="11" rx="2" fill="#92400e" />
      <circle cx="20" cy="14" r="11" fill={g[tone % 3]} />
      <circle cx="11" cy="24" r="8.5" fill={g[(tone + 1) % 3]} />
      <circle cx="29" cy="24" r="8.5" fill={g[(tone + 2) % 3]} />
      <circle cx="16" cy="10" r="3.4" fill="rgba(255,255,255,.45)" />
    </svg>
  );
}

export default function TrainingPage({ lang, lowData, heading }: { lang: Lang; lowData: boolean; heading: ReactNode }) {
  const s = STR[lang];
  const reduced = useMemo(
    () => lowData || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    [lowData],
  );
  const [elapsed, setElapsed] = useState(() => (reduced ? DURATIONS[0] - 1 : 0));
  const [playing, setPlaying] = useState(() => !reduced);
  const [showUi, setShowUi] = useState(true);
  const [isFull, setIsFull] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const speed = SPEEDS[speedIdx];
  const playerRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const wake = () => {
    setShowUi(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowUi(false), 2600);
  };
  useEffect(() => {
    if (!playing) { setShowUi(true); window.clearTimeout(hideTimer.current); }
    else wake();
    return () => window.clearTimeout(hideTimer.current);
  }, [playing]);
  useEffect(() => {
    const onFs = () => setIsFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void playerRef.current?.requestFullscreen?.();
  };
  const clock = (ms: number) => {
    const sec = Math.round(ms / 1000);
    return fmt(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, lang);
  };

  useEffect(() => { if (reduced) setPlaying(false); }, [reduced]);
  useEffect(() => {
    if (!playing || reduced) return;
    const id = window.setInterval(() => { if (!document.hidden) setElapsed((e) => Math.min(TOTAL, e + 50 * speed)); }, 50);
    return () => window.clearInterval(id);
  }, [playing, reduced, speed]);
  useEffect(() => { if (elapsed >= TOTAL) setPlaying(false); }, [elapsed]);

  const finished = elapsed >= TOTAL;
  const scene = finished ? DURATIONS.length - 1 : STARTS.reduce((a, st, i) => (elapsed >= st ? i : a), 0);
  const p = finished ? 1 : clamp01((elapsed - STARTS[scene]) / DURATIONS[scene]);
  const e = ease(p);
  const overall = reduced ? (scene + 1) / DURATIONS.length : elapsed / TOTAL;

  const jump = (i: number) => {
    const t = Math.min(DURATIONS.length - 1, Math.max(0, i));
    setElapsed(STARTS[t] + (reduced || !playing ? DURATIONS[t] - 1 : 0));
    if (reduced) setPlaying(false);
  };
  const replay = () => { setElapsed(reduced ? DURATIONS[0] - 1 : 0); setPlaying(!reduced); };
  const toggle = () => {
    if (finished) { replay(); return; }
    if (!playing && elapsed >= STARTS[scene] + DURATIONS[scene] - 1) setElapsed(STARTS[scene]);
    setPlaying((v) => !v);
  };
  const seek = (ev: React.MouseEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setElapsed(clamp01((ev.clientX - r.left) / r.width) * TOTAL);
  };

  const sceneEl = () => {
    switch (scene) {
      case 0: return (
        <div className="tp-scene tp-cols">
          <div className="tp-card tp-table-card" style={{ transform: `perspective(900px) rotateY(${-10 + 10 * e}deg) rotateX(${5 - 5 * e}deg)` }}>
            <p className="tp-source">🌐 {s.source}: <b>Kaggle</b> · Crop Recommendation Dataset</p>
            <table className="tp-table"><thead><tr>{FEATURES.map((f) => <th key={f}>{f}</th>)}<th>label</th></tr></thead>
              <tbody>{SAMPLE.map((r, i) => (
                <tr key={i} style={{ opacity: stag(e, i, 4) }}>{r.map((c, j) => <td key={j} className={j === 7 ? 'tp-label' : ''}>{fmt(c, lang)}</td>)}</tr>
              ))}<tr className="tp-ellipsis"><td colSpan={8}>⋮</td></tr></tbody></table>
          </div>
          <div className="tp-side">
            <p className="tp-big"><b>{fmt(Math.round(2200 * e).toLocaleString('en-US'), lang)}</b><span>{s.rows}</span></p>
            <p className="tp-eq">{fmt(22, lang)} {s.crops} × {fmt(100, lang)} = {fmt('2,200', lang)}</p>
            <p className="tp-chips"><span>{s.per}</span><span>{s.feats}</span></p>
          </div>
        </div>
      );
      case 1: return (
        <div className="tp-scene tp-cols">
          <div className="tp-side">
            {[[s.missing, '0'], [s.dup, '0'], [s.balanced, '100 × 22']].map(([k, v], i) => (
              <p key={k} className="tp-audit" style={{ opacity: stag(e, i, 3), transform: `translateX(${(1 - stag(e, i, 3)) * 26}px)` }}>
                <span className="tp-tick">✓</span>{k}<b>{fmt(v, lang)}</b>
              </p>
            ))}
            <p className="tp-clean-badge" style={{ opacity: clamp01(p * 2 - 0.8), transform: `scale(${0.8 + 0.2 * clamp01(p * 2 - 0.8)})` }}>{s.clean}</p>
          </div>
          <div className="tp-equal" aria-hidden="true">
            {Array.from({ length: 22 }, (_, i) => (
              <i key={i} style={{ height: `${88 * stag(e, i, 22)}%`, background: `hsl(${95 + i * 6} 65% 42%)` }} />
            ))}
          </div>
        </div>
      );
      case 2: return (
        <div className="tp-scene tp-split-scene">
          <div className="tp-split-cards">
            <div className="tp-card tp-split train" style={{ transform: `perspective(800px) rotateY(${8 - 8 * e}deg) translateX(${-22 * (1 - e)}px)` }}>
              <p className="tp-big"><b>{fmt(Math.round(1760 * e).toLocaleString('en-US'), lang)}</b><span>{s.train} · {fmt(80, lang)}%</span></p>
              <div className="tp-mini-dots">{Array.from({ length: 80 }, (_, i) => <i key={i} className={i < 80 * e ? 'on' : ''} />)}</div>
            </div>
            <div className="tp-vs" aria-hidden="true">⇄</div>
            <div className="tp-card tp-split test" style={{ transform: `perspective(800px) rotateY(${-8 + 8 * e}deg) translateX(${22 * (1 - e)}px)` }}>
              <p className="tp-big gold"><b>{fmt(Math.round(440 * e), lang)}</b><span>{s.test} · {fmt(20, lang)}%</span></p>
              <div className="tp-mini-dots gold">{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < 20 * e ? 'on' : ''} />)}</div>
            </div>
          </div>
          <p className="tp-eq">{s.perCrop} · {fmt('1,760', lang)} + {fmt(440, lang)} = {fmt('2,200', lang)}</p>
          <div className="tp-split-bar" aria-hidden="true"><i className="tr" style={{ width: `${80 * e}%` }} /><i className="te" style={{ width: `${20 * e}%` }} /></div>
        </div>
      );
      case 3: {
        const active = Math.min(4, Math.floor(p * 5));
        return (
          <div className="tp-scene tp-cv-scene">
            <div className="tp-folds">
              {Array.from({ length: 5 }, (_, r) => (
                <div key={r} className={`tp-fold-row${r === active ? ' active' : ''}`} style={{ opacity: 0.35 + 0.65 * stag(e, r, 5) }}>
                  <span className="tp-fold-name">{s.fold} {fmt(r + 1, lang)}</span>
                  {Array.from({ length: 5 }, (_, c) => (
                    <span key={c} className={`tp-fold-cell${c === r ? ' test' : ''}`}>{c === r ? s.foldTest : s.foldTrain}</span>
                  ))}
                  <b className="tp-fold-score">{r <= active ? `s${fmt(r + 1, lang)}` : '·'}</b>
                </div>
              ))}
            </div>
            <p className="tp-eq big">{s.cvEq}</p>
            <p className="tp-note">{s.foldNote}</p>
          </div>
        );
      }
      case 4: return (
        <div className="tp-scene tp-models-scene">
          <p className="tp-models-title">{s.cv} (5-fold)</p>
          {MODELS.map((m, i) => {
            const w = ((m.cv - 95) / 5) * 100 * ease(clamp01(p * 1.2 - i * 0.04));
            return (
              <div key={m.en} className={`tp-model-row${i === 0 ? ' winner' : ''}`}>
                <span className="tp-model-name">{lang === 'bn' ? m.bn : m.en}{i === 0 && p > 0.75 ? <em className="tp-chosen">{s.chosen}</em> : null}</span>
                <span className="tp-model-track"><i style={{ width: `${w}%`, background: m.color }} /></span>
                <b style={{ color: m.color }}>{fmt((m.cv * e).toFixed(2), lang)}%</b>
              </div>
            );
          })}
          <p className="tp-note">{s.notTest} · {fmt(95, lang)}%–{fmt(100, lang)}%</p>
        </div>
      );
      case 5: return (
        <div className="tp-scene tp-cols tp-gini-scene">
          <div className="tp-tree-diagram" style={{ transform: `perspective(900px) rotateY(${-6 + 6 * e}deg)` }}>
            <div className="tp-node root">{s.question}</div>
            <div className="tp-branches" aria-hidden="true"><span className="bl">{s.yes}</span><span className="br">{s.no}</span></div>
            <div className="tp-leaves">
              <div className="tp-node leaf">🌾 {lang === 'bn' ? 'ধান' : 'rice'}<small>G = {fmt('0.12', lang)}</small></div>
              <div className="tp-node leaf alt">🌿 {lang === 'bn' ? 'পাট' : 'jute'}<small>G = {fmt('0.18', lang)}</small></div>
            </div>
            <p className="tp-eq">{s.gini}: <b>{s.giniEq}</b></p>
            <p className="tp-note">{s.lower}</p>
          </div>
          <div className="tp-side">
            <div className="tp-forest3d" aria-hidden="true">
              {[0, 1, 2].map((layer) => (
                <div key={layer} className="tp-forest-layer" style={{ transform: `translateZ(${layer * 34}px) translateY(${-layer * 16}px)`, opacity: 0.55 + layer * 0.22 }}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} style={{ transform: `scale(${stag(e, layer * 10 + i, 30)})` }}><Tree tone={i + layer} size={34 + layer * 7} /></span>
                  ))}
                </div>
              ))}
            </div>
            <p className="tp-chips"><span>{s.boot}</span><span>{s.randFeat}</span></p>
            <p className="tp-eq">{s.trees}</p>
          </div>
        </div>
      );
      case 6: {
        const shown = Math.round(440 * e);
        return (
          <div className="tp-scene tp-test-scene">
            <div className="tp-test-head">
              <p className="tp-big"><b>{fmt(Math.min(437, shown), lang)}/{fmt(440, lang)}</b><span>{s.correct}</span></p>
              <p className="tp-big red"><b>{fmt(3, lang)}</b><span>{s.wrong}</span></p>
            </div>
            <div className="tp-dot-grid" aria-hidden="true">
              {Array.from({ length: 440 }, (_, i) => <i key={i} className={i < shown ? (WRONG.has(i) ? 'wrong' : 'on') : ''} />)}
            </div>
            <p className="tp-eq big">{s.acc} = {fmt(437, lang)}/{fmt(440, lang)} × {fmt(100, lang)} = <b>{fmt('99.32', lang)}%</b></p>
          </div>
        );
      }
      case 7: {
        const ring = 2 * Math.PI * 52;
        return (
          <div className="tp-scene tp-cols">
            <div className="tp-browser" style={{ transform: `perspective(900px) rotateY(${-8 + 8 * e}deg)` }}>
              <div className="tp-browser-bar" aria-hidden="true"><i className="r" /><i className="y" /><i className="g" /><span>AgroBangla</span></div>
              <div className="tp-browser-body">
                <div className="tp-ring-wrap">
                  <svg viewBox="0 0 120 120" className="tp-ring" aria-hidden="true">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(101,163,13,.2)" strokeWidth="11" />
                    <circle cx="60" cy="60" r="52" fill="none" stroke="#16a34a" strokeWidth="11" strokeLinecap="round"
                      strokeDasharray={ring} strokeDashoffset={ring * (1 - 0.95 * e)} transform="rotate(-90 60 60)" />
                  </svg>
                  <p className="tp-ring-label"><b>{fmt(Math.round(95 * e), lang)}%</b><span>{s.prob}</span></p>
                </div>
                <p className="tp-rice">🌾 {s.rice}</p>
              </div>
            </div>
            <div className="tp-side">
              <p className="tp-big"><b>{fmt(Math.round(285 * e), lang)}/{fmt(300, lang)}</b><span>{s.votes}</span></p>
              <p className="tp-eq big">{fmt(285, lang)} ÷ {fmt(300, lang)} = <b>{fmt('0.95', lang)} = {fmt(95, lang)}%</b></p>
              <div className="tp-vote-dots" aria-hidden="true">
                {Array.from({ length: 60 }, (_, i) => <i key={i} className={i < 57 ? 'on' : 'off'} style={{ transform: `scale(${stag(e, i, 60)})` }} />)}
              </div>
              <p className="tp-note">{s.other}</p>
            </div>
          </div>
        );
      }
      case 8: return (
        <div className="tp-scene tp-finale">
          <div className="tp-finale-card" style={{ opacity: e, transform: `perspective(1000px) rotateY(${-7 + 7 * e}deg) translateY(${26 * (1 - e)}px)` }}>
            <span className="tp-finale-sun" aria-hidden="true" /><span className="tp-finale-hill fh1" aria-hidden="true" /><span className="tp-finale-hill fh2" aria-hidden="true" /><span className="tp-finale-field" aria-hidden="true" />
            <div className="tp-finale-shade" />
            <div className="tp-finale-text">
              <p className="tp-finale-logo">🌱 AgroBangla</p>
              <p className="tp-finale-sub">{s.finaleSub}</p>
              <p className="tp-finale-title">{s.finaleTitle}</p>
            </div>
            <div className="tp-finale-result" style={{ transform: `scale(${0.7 + 0.3 * clamp01(p * 2 - 0.5)})`, opacity: clamp01(p * 2 - 0.5) }}>
              <img src="images/ml-close/rice.jpg" alt="" decoding="async" />
              <p><b>🌾 {s.rice}</b><span>{fmt(95, lang)}% {s.prob} · {fmt(285, lang)}/{fmt(300, lang)} {s.votes}</span></p>
            </div>
          </div>
        </div>
      );
      default: {
        const sceneMs = reduced || finished ? DURATIONS[9] : Math.max(0, elapsed - STARTS[9]);
        const stepMs = 800;
        const rows = FLOW[lang];
        return (
          <div className="tp-scene tp-flow-scene">
            <div className="tp-flow-list">
              {rows.map(([label, why], i) => {
                const lit = sceneMs >= i * stepMs;
                const arrowFill = i < rows.length - 1 ? clamp01((sceneMs - i * stepMs) / stepMs) : 0;
                return (
                  <div key={i} className="tp-flow-item">
                    <div className="tp-flow-left">
                      <div className={`tp-flow-box${lit ? ' lit' : ''}`}>
                        <span className="tp-flow-mark">{lit ? '✓' : '•'}</span>
                        <span className="tp-flow-text">{boldNums(label)}</span>
                      </div>
                      {i < rows.length - 1 && (
                        <div className="tp-flow-arrow" aria-hidden="true">
                          <i style={{ height: `${arrowFill * 100}%` }} />
                        </div>
                      )}
                    </div>
                    <p className={`tp-flow-why${lit ? ' lit' : ''}`}><span>{boldNums(why)}</span></p>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <section className="section page reveal train-page">
      {heading}
      <p className="lead">{s.lead}</p>

      <div
        ref={playerRef}
        className={`tp-player${showUi || !playing ? '' : ' tp-ui-hidden'}${isFull ? ' tp-is-full' : ''}`}
        onMouseMove={wake}
        onTouchStart={wake}
        onClick={() => { if (!reduced) toggle(); }}
        onDoubleClick={(ev) => { ev.preventDefault(); toggleFull(); }}
      >
        <div className={`tp-stage${playing ? '' : ' tp-paused'}`}>
          <span className="tp-field" aria-hidden="true" />
          <span className="tp-birds" aria-hidden="true">⌒ ⌒</span>
          <span className="tp-sun" aria-hidden="true" />
          <span className="tp-cloud c1" aria-hidden="true" />
          <span className="tp-cloud c2" aria-hidden="true" />
          <span className="tp-hill h1" aria-hidden="true" />
          <span className="tp-hill h2" aria-hidden="true" />
          <div key={scene} className="tp-scene-wrap">{sceneEl()}</div>
        </div>

        <div className="tp-topbar">
          <p className="tp-video-title">{s.titles[scene]}</p>
          <span className="tp-video-step">{s.stepOf(fmt(scene + 1, lang), fmt(DURATIONS.length, lang))}</span>
        </div>

        {!playing && !reduced && (
          <button
            className="tp-center-play"
            aria-label={finished ? s.replay : s.play}
            onClick={(ev) => { ev.stopPropagation(); toggle(); }}
          >
            {finished ? '↻' : '▶'}
          </button>
        )}

        <p className="tp-in-caption" aria-live="polite">{s.captions[scene]}</p>

        <div className="tp-bottombar" onClick={(ev) => ev.stopPropagation()} onDoubleClick={(ev) => ev.stopPropagation()}>
          <div
            className="tp-progress"
            role="slider"
            aria-label={s.stepOf(fmt(scene + 1, lang), fmt(DURATIONS.length, lang))}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(overall * 100)}
            onClick={seek}
          >
            {STARTS.map((st, i) => (
              <i key={i} className="tp-seg" style={{ left: `${(st / TOTAL) * 100}%`, width: `calc(${(DURATIONS[i] / TOTAL) * 100}% - 3px)` }}>
                <b style={{ width: `${clamp01((elapsed - st) / DURATIONS[i]) * 100}%` }} />
              </i>
            ))}
            <span className="tp-scrub" style={{ left: `${overall * 100}%` }} />
          </div>
          <div className="tp-controls">
            {!reduced && (
              <button className="tp-ctl tp-ctl-play" onClick={toggle} aria-label={playing ? s.pause : s.play}>
                {playing ? '⏸' : '▶'}
              </button>
            )}
            <button className="tp-ctl" onClick={() => jump(scene - 1)} disabled={scene === 0} aria-label={s.prev}>⏮</button>
            <button className="tp-ctl" onClick={() => jump(scene + 1)} disabled={scene === DURATIONS.length - 1} aria-label={s.next}>⏭</button>
            <button className="tp-ctl" onClick={replay} aria-label={s.replay}>↻</button>
            <span className="tp-time">{clock(elapsed)} / {clock(TOTAL)}</span>
            <span className="tp-ctl-title">{s.titles[scene]}</span>
            <span className="tp-spacer" />
            <span className="tp-step-count">{s.stepOf(fmt(scene + 1, lang), fmt(DURATIONS.length, lang))}</span>
            <button className="tp-ctl tp-speed" data-speed={speed} onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)} aria-label={lang === 'bn' ? 'গতি' : 'Speed'}>{speed}×</button>
            <button className="tp-ctl" onClick={toggleFull} aria-label={s.full}>{isFull ? '🗗' : '⛶'}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
