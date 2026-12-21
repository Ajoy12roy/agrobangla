import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { explainPrediction, CROP_NAMES } from './ml/predict';
import { speakText, stopSpeaking } from './voice';

type Lang = 'bn' | 'en';
interface Props {
  lang: Lang;
  values: number[];
  labels: string[];
  topCrop: string;
  topProbability: number;
  seasonText: string;
  seasonFit: boolean | null;
  photo?: string;
  lowData: boolean;
  onClose: () => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const DURATIONS = [4480, 4160, 8960, 7360, 5120];
const TOTAL = DURATIONS.reduce((a, b) => a + b, 0);
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const fmt = (v: number | string, lang: Lang) =>
  lang === 'bn' ? String(v).replace(/[0-9]/g, (d) => BN_DIGITS[+d]) : String(v);

const STR = {
  bn: {
    title: 'মডেল কীভাবে এই ফলাফল দিলো',
    realNote: 'আসল ৩০০টি গাছ আপনার মান দিয়ে আবার চলছে।',
    stages: [
      '২,২০০ রেকর্ড, ২২ ফসল — ১,৭৬০ শেখা, ৪৪০ পরীক্ষা।',
      'আপনার ৭টি মান মডেলে ঢুকছে।',
      'প্রতিটি গাছ প্রশ্ন করে ডাল বেয়ে নামে। নিচে ৩টি আসল পথ।',
      '৩০০টি গাছ ভোট দিচ্ছে।',
      'ভোট মিলিয়ে ফলাফল। মৌসুম নির্দেশিকা থেকে আলাদা।',
    ],
    stageNames: ['তথ্য থেকে শেখা', 'আপনার মান', 'গাছের প্রশ্ন', '৩০০ গাছের ভোট', 'ফলাফল'],
    train: 'শেখার তথ্য', test: 'পরীক্ষার তথ্য', records: 'রেকর্ড', crops: 'ফসল',
    tree: 'গাছ', vote: 'ভোট', yes: 'হ্যাঁ, বামে', no: 'না, ডানে', leaf: 'পাতায় পৌঁছালো',
    votesOf: 'টি গাছের মধ্যে', probability: 'সম্ভাবনা',
    play: 'চালান', pause: 'থামান', replay: 'আবার দেখুন', close: 'বন্ধ করুন',
    prev: 'আগের ধাপ', next: 'পরের ধাপ',
    seasonFit: 'বর্তমান মৌসুমের সঙ্গে মেলে', seasonMismatch: 'বর্তমান মৌসুমের সঙ্গে মিলছে না', seasonUnknown: 'মৌসুম নির্দেশিকায় নেই',
    moreQuestions: 'আরো প্রশ্নের পর',
    soundOn: 'শব্দ চালু করুন', soundOff: 'শব্দ বন্ধ করুন',
    noBnVoice: 'এই যন্ত্রে বাংলা কণ্ঠ পাওয়া যায়নি, তাই বাংলা ধারাভাষ্য শোনানো যাচ্ছে না। Windows-এর Settings → Time & language → Speech থেকে বাংলা কণ্ঠ যোগ করলে শুনতে পারবেন। লেখা বিবরণ নিচে আছেই।',
    narration: [
      'প্রথমে শেখা। মডেল 2200টি রেকর্ড থেকে শিখেছে, 22টি ফসলের।',
      'এবার আপনার দেওয়া সাতটি মান মডেলে ঢুকছে।',
      'প্রতিটি গাছ একটার পর একটা প্রশ্ন করে ডাল বেয়ে নিচে নামে।',
      'এবার সব 300টি গাছ ভোট দিচ্ছে।',
    ],
  },
  en: {
    title: 'How the model reached this result',
    realNote: 'The real 300 trees, re-run with your values.',
    stages: [
      '2,200 records, 22 crops — 1,760 train, 440 test.',
      'Your 7 values enter the model.',
      'Each tree asks questions down its branches. 3 real paths below.',
      'All 300 trees are voting.',
      'Votes give the result. Season fit is separate, from the guide.',
    ],
    stageNames: ['Learning from data', 'Your values', 'Tree questions', '300 trees vote', 'Result'],
    train: 'Training data', test: 'Test data', records: 'records', crops: 'crops',
    tree: 'Tree', vote: 'votes', yes: 'Yes, go left', no: 'No, go right', leaf: 'Reached a leaf',
    votesOf: 'of', probability: 'probability',
    play: 'Play', pause: 'Pause', replay: 'Replay', close: 'Close',
    prev: 'Previous step', next: 'Next step',
    seasonFit: 'Fits the current season', seasonMismatch: 'Does not fit the current season', seasonUnknown: 'Season not in the guide',
    moreQuestions: 'after more questions',
    soundOn: 'Narration on', soundOff: 'Narration off',
    noBnVoice: 'No Bangla voice was found on this device, so Bangla narration cannot play. Add a Bangla voice in Windows Settings, Time and language, Speech. The written captions below still work.',
    narration: [
      'First, learning. The model learned from 2,200 records of 22 crops.',
      'Now your seven values enter the model.',
      'Each tree asks one question after another and follows the branch down.',
      'Now all 300 trees are voting.',
    ],
  },
} as const;

export default function HowItWorks({ lang, values, labels, topCrop, topProbability, seasonText, seasonFit, photo, lowData, onClose }: Props) {
  const s = STR[lang];
  const explanation = useMemo(() => explainPrediction(values), [values]);
  const reduced = useMemo(
    () => lowData || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    [lowData],
  );
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [manualStage, setManualStage] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');
  const [speedIdx, setSpeedIdx] = useState(1);
  const speed = SPEEDS[speedIdx];
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const rafRef = useRef(0);
  const lastRef = useRef(0);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!playing || reduced) return;
    lastRef.current = performance.now();
    const tick = (now: number) => {
      const dt = now - lastRef.current;
      lastRef.current = now;
      setElapsed((e) => {
        const next = e + dt * speedRef.current;
        if (next >= TOTAL) { setPlaying(false); return TOTAL; }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, reduced]);

  let stage = manualStage;
  let stageProgress = 1;
  if (!reduced) {
    let acc = 0;
    stage = DURATIONS.length - 1;
    for (let i = 0; i < DURATIONS.length; i++) {
      if (elapsed < acc + DURATIONS[i]) { stage = i; stageProgress = (elapsed - acc) / DURATIONS[i]; break; }
      acc += DURATIONS[i];
    }
    if (elapsed >= TOTAL) { stage = DURATIONS.length - 1; stageProgress = 1; }
  }

  const cropName = (crop: string) => {
    const n = CROP_NAMES[crop];
    return n ? (lang === 'bn' ? n.bn : n.en) : crop;
  };

  const sampleTrees = useMemo(() => {
    const traces = explanation.traces;
    const topTraces = traces.filter((tr) => tr.topCrop === topCrop).sort((a, b) => a.steps.length - b.steps.length);
    const otherTraces = traces.filter((tr) => tr.topCrop !== topCrop).sort((a, b) => a.steps.length - b.steps.length);
    const picks = [topTraces[0], otherTraces[0], topTraces[Math.floor(topTraces.length / 2)]].filter(Boolean);
    return [...new Map(picks.map((p) => [p.treeIndex, p])).values()];
  }, [explanation, topCrop]);

  const shownTrees = stage < 3 ? 0 : stage > 3 ? explanation.treeCount : Math.floor(stageProgress * explanation.treeCount);
  const topClassIndex = useMemo(() => {
    for (const tr of explanation.traces) {
      const hit = tr.leaf.find(([, p]) => p > 0 && tr.topCrop === topCrop);
      if (hit) return hit[0];
    }
    return -1;
  }, [explanation, topCrop]);
  const massShown = explanation.traces.slice(0, shownTrees)
    .reduce((sum, tr) => sum + (tr.leaf.find(([c]) => c === topClassIndex)?.[1] ?? 0), 0);
  const pctShown = shownTrees ? (massShown / explanation.treeCount) * 100 : 0;
  const finalVotes = explanation.voteCounts[topCrop] ?? 0;
  const modalTitle = lang === 'bn'
    ? `মডেল কীভাবে ${cropName(topCrop)} বেছে নিলো`
    : `How the model chose ${cropName(topCrop)}`;
  const narrationText = (stageIdx: number) => stageIdx < 4
    ? s.narration[stageIdx]
    : lang === 'bn'
      ? `ফলাফল ${cropName(topCrop)}। 300টি গাছের মধ্যে ${finalVotes}টির ভোট, সম্ভাবনা ${(topProbability * 100).toFixed(1)}%।`
      : `The result is ${cropName(topCrop)}. ${finalVotes} of 300 trees voted for it, a probability of ${(topProbability * 100).toFixed(1)} percent.`;
  const narrate = (stageIdx: number) => {
    speakText(narrationText(stageIdx), lang, () => { setVoiceMsg(s.noBnVoice); setSoundOn(false); });
  };
  const prevStageRef = useRef(stage);
  useEffect(() => {
    if (prevStageRef.current !== stage) {
      prevStageRef.current = stage;
      if (soundOn && (playing || reduced)) narrate(stage);
    }
  });
  const maxSteps = Math.max(...sampleTrees.map((tr) => tr.steps.length), 1);
  const questionsShown = stage < 2 ? 0 : stage > 2 ? maxSteps : Math.max(1, Math.ceil(stageProgress * maxSteps));

  const theme = typeof document !== 'undefined' && document.querySelector('.app.dark') ? 'dark' : 'light';
  const replay = () => {
    setElapsed(0); setManualStage(0); setPlaying(!reduced);
    if (soundOn && stage === 0) narrate(0);
  };
  const toggleSound = () => {
    if (soundOn) { setSoundOn(false); stopSpeaking(); }
    else { setSoundOn(true); setVoiceMsg(''); narrate(stage); }
  };
  const togglePlay = () => {
    if (elapsed >= TOTAL) { replay(); return; }
    if (playing) { setPlaying(false); stopSpeaking(); }
    else { setPlaying(true); if (soundOn) narrate(stage); }
  };

  return createPortal(
    <div className={`app ${theme} how-overlay`} role="dialog" aria-modal="true" aria-label={modalTitle} onClick={onClose}>
      <div className="how-modal" onClick={(e) => e.stopPropagation()}>
        <div className="how-head">
          <div>
            <h3>▶ {modalTitle}</h3>
            <p>{s.realNote}</p>
          </div>
          <button className="ghost dark small-btn" onClick={onClose} aria-label={s.close}>✕</button>
        </div>

        <div className="how-steps" aria-hidden="true">
          {s.stageNames.map((name, i) => (
            <span key={name} className={`how-step-chip${i === stage ? ' active' : i < stage ? ' done' : ''}`}>
              {fmt(i + 1, lang)}. {name}
            </span>
          ))}
        </div>
        <div className="how-progress"><i style={{ width: `${reduced ? ((stage + 1) / 5) * 100 : (elapsed / TOTAL) * 100}%` }} /></div>

        <div className="how-stage" key={stage}>
          {stage === 0 && (
            <div className="how-dataset">
              <div className="how-big-numbers">
                <div><strong>{fmt('2,200', lang)}</strong><span>{s.records}</span></div>
                <div><strong>{fmt(22, lang)}</strong><span>{s.crops}</span></div>
                <div><strong>{fmt(300, lang)}</strong><span>{lang === 'bn' ? 'সিদ্ধান্ত গাছ' : 'decision trees'}</span></div>
              </div>
              <div className="how-split" role="img" aria-label={`${s.train} 1760, ${s.test} 440`}>
                <span className="how-split-train" style={{ width: `${Math.min(80, 24 + stageProgress * 56)}%` }}>
                  {s.train} · {fmt('1,760', lang)}
                </span>
                <span className="how-split-test" style={{ width: `${Math.min(20, Math.max(0, (stageProgress - 0.55) * 45))}%` }}>
                  {s.test} · {fmt(440, lang)}
                </span>
              </div>
              <div className="how-crop-dots" aria-hidden="true">
                {explanation.scores.map((sc) => (
                  <span key={sc.crop} title={cropName(sc.crop)}>{CROP_NAMES[sc.crop]?.icon}</span>
                ))}
              </div>
            </div>
          )}

          {stage === 1 && (
            <div className="how-inputs">
              {values.map((v, i) => (
                <div key={i} className="how-input-chip" style={{ animationDelay: `${i * 0.18}s` }}>
                  <span>{labels[i]}</span>
                  <strong>{fmt(v, lang)}</strong>
                </div>
              ))}
              <div className="how-arrow" aria-hidden="true">⬇</div>
              <div className="how-forest-mini" aria-hidden="true">🌲🌲🌲 {fmt(300, lang)} {lang === 'bn' ? 'গাছ' : 'trees'}</div>
            </div>
          )}

          {stage === 2 && (
            <div className="how-trees">
              {sampleTrees.map((tr) => (
                <div key={tr.treeIndex} className={`how-tree${tr.topCrop === topCrop ? ' top' : ' other'}`}>
                  <h4>🌲 {s.tree} {fmt(tr.treeIndex + 1, lang)}</h4>
                  <ol>
                    {tr.steps.slice(0, Math.min(questionsShown, 7)).map((step, i) => (
                      <li key={i} className={i === Math.min(questionsShown, 7) - 1 ? 'current' : ''}>
                        {labels[step.feature]} {fmt(step.value, lang)} {step.wentLeft ? '≤' : '>'} {fmt(step.threshold.toFixed(1), lang)}?
                        <b>{step.wentLeft ? ` ✓ ${s.yes}` : ` ✗ ${s.no}`}</b>
                      </li>
                    ))}
                    {tr.steps.length > 7 && questionsShown > 7 && <li className="how-more">… {s.moreQuestions}</li>}
                  </ol>
                  {questionsShown >= Math.min(tr.steps.length, 7) && (
                    <p className="how-leaf">🍃 {s.leaf}: <strong>{CROP_NAMES[tr.topCrop]?.icon} {cropName(tr.topCrop)}</strong></p>
                  )}
                </div>
              ))}
            </div>
          )}

          {stage === 3 && (
            <div className="how-vote">
              <div className="how-vote-counter">
                <strong>{cropName(topCrop)}</strong>
                <span>{fmt(massShown.toFixed(massShown % 1 ? 1 : 0), lang)} / {fmt(300, lang)} {s.vote}</span>
                <span className="how-vote-pct">{fmt(pctShown.toFixed(1), lang)}%</span>
              </div>
              <div className="how-dots" aria-hidden="true">
                {explanation.traces.map((tr, i) => (
                  <i
                    key={tr.treeIndex}
                    className={i < shownTrees ? (tr.topCrop === topCrop ? 'on top' : 'on other') : ''} style={{ '--depth': `${(i % 5) * 7}px`, '--pop-delay': `${(i % 30) * 8}ms` } as CSSProperties}
                    title={`${s.tree} ${tr.treeIndex + 1}: ${cropName(tr.topCrop)}`}
                  />
                ))}
              </div>
              <p className="how-vote-legend">
                <span><i className="dot top" /> {cropName(topCrop)}</span>
                {explanation.scores.slice(1, 3).filter((sc) => sc.probability > 0.004).map((sc) => (
                  <span key={sc.crop}><i className="dot other" /> {cropName(sc.crop)} · {fmt(explanation.voteCounts[sc.crop] ?? 0, lang)} {s.vote}</span>
                ))}
              </p>
            </div>
          )}

          {stage === 4 && (
            <div className="how-result">
              {photo && !lowData
                ? <img loading="lazy" decoding="async" src={photo} alt={cropName(topCrop)} />
                : <span className="how-result-icon">{CROP_NAMES[topCrop]?.icon}</span>}
              <div>
                <strong>{cropName(topCrop)}</strong>
                <span className="how-result-pct">
                  {fmt(finalVotes, lang)} / {fmt(300, lang)} {s.vote} = {fmt((topProbability * 100).toFixed(1), lang)}% {s.probability}
                </span>
                <span className={`season-badge ${seasonFit === true ? 'fit' : 'caution'}`}>
                  🗓️ {seasonText} · {seasonFit === true ? s.seasonFit : seasonFit === false ? s.seasonMismatch : s.seasonUnknown}
                </span>
              </div>
            </div>
          )}
        </div>

        <p className="how-caption" aria-live="polite">{s.stages[stage]}</p>
        {voiceMsg && <p className="how-voice-msg" role="status">🔇 {voiceMsg}</p>}

        <div className="how-controls">
          {reduced ? (
            <>
              <button className="ghost dark" disabled={stage === 0} onClick={() => setManualStage(stage - 1)}>← {s.prev}</button>
              <button className="primary" disabled={stage === 4} onClick={() => setManualStage(stage + 1)}>{s.next} →</button>
            </>
          ) : (
            <>
              <button className="primary" onClick={togglePlay}>
                {elapsed >= TOTAL ? `↻ ${s.replay}` : playing ? `⏸ ${s.pause}` : `▶ ${s.play}`}
              </button>
              <button className="ghost dark" onClick={replay}>↻ {s.replay}</button>
            </>
          )}
          <button className="ghost dark how-speed" data-speed={speed} onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)} aria-label={lang === 'bn' ? 'গতি' : 'Speed'}>{speed}×</button>
          <button className="ghost dark" onClick={toggleSound} aria-pressed={soundOn}>
            {soundOn ? `🔊 ${s.soundOff}` : `🔇 ${s.soundOn}`}
          </button>
          <button className="ghost dark" onClick={onClose}>{s.close}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
