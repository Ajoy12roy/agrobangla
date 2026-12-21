import React, { useEffect, useState } from 'react';
import { DISTRICTS } from './data';
import { load, store, toast, validPhone } from './lib/pro';
import { fetchPublic } from './lib/supabase';
import { submitOrQueue, notifyEvent } from './lib/queue';
import type { Lang } from './V12';

const L = {
  bn: {
    title: 'কৃষক সমাজ', text: 'অন্য কৃষকদের প্রশ্ন করুন, উত্তর দিন, বিশেষজ্ঞের পরামর্শ চান আর নিজের সফলতার গল্প শেয়ার করুন।',
    ask: 'প্রশ্ন করুন', name: 'আপনার নাম', district: 'জেলা', qTitle: 'প্রশ্নের শিরোনাম', qBody: 'বিস্তারিত লিখুন',
    post: 'পোস্ট করুন', posted: 'প্রশ্ন পোস্ট হয়েছে।', queued: 'ইন্টারনেট এলে প্রশ্নটি পাঠানো হবে।',
    noQ: 'এখনো কোনো প্রশ্ন নেই। প্রথম প্রশ্নটি আপনিই করুন।', answer: 'উত্তর দিন', yourAnswer: 'আপনার উত্তর লিখুন',
    answered: 'উত্তর দেওয়া হয়েছে।', answers: 'টি উত্তর', like: 'পছন্দ', fillAll: 'নাম, শিরোনাম ও বিস্তারিত লিখুন।',
    expert: 'বিশেষজ্ঞের পরামর্শ চান', expertText: 'ফসলের সমস্যা লিখে পাঠান। দল যাচাই করে আপনার সঙ্গে যোগাযোগ করবে।',
    phone: 'মোবাইল নম্বর', crop: 'ফসল', problem: 'সমস্যার বিবরণ', send: 'পাঠান',
    expertSent: 'অনুরোধ পাঠানো হয়েছে।', badPhone: 'সঠিক মোবাইল নম্বর দিন।',
    stories: 'সফলতার গল্প', storyText: 'আপনার চাষের অভিজ্ঞতা অন্য কৃষককে সাহস দেবে।',
    noStory: 'এখনো কোনো গল্প শেয়ার হয়নি। আপনার গল্পটাই প্রথম হোক।', yourStory: 'আপনার গল্প লিখুন',
    storySent: 'গল্প শেয়ার হয়েছে, ধন্যবাদ।', localNote: '',
  },
  en: {
    title: 'Farmer community', text: 'Ask fellow farmers, answer questions, request expert advice and share your success story.',
    ask: 'Ask a question', name: 'Your name', district: 'District', qTitle: 'Question title', qBody: 'Write details',
    post: 'Post', posted: 'Question posted.', queued: 'Your post will send when internet returns.',
    noQ: 'No questions yet. Ask the first one.', answer: 'Answer', yourAnswer: 'Write your answer',
    answered: 'Answer posted.', answers: 'answers', like: 'Like', fillAll: 'Write name, title and details.',
    expert: 'Request expert advice', expertText: 'Describe your crop problem. The team will review it and contact you.',
    phone: 'Mobile number', crop: 'Crop', problem: 'Problem details', send: 'Send',
    expertSent: 'Request sent.', badPhone: 'Enter a valid mobile number.',
    stories: 'Success stories', storyText: 'Your farming experience can encourage another farmer.',
    noStory: 'No story shared yet. Let yours be the first.', yourStory: 'Write your story',
    storySent: 'Story shared, thank you.', localNote: '',
  },
};

interface Answer { name: string; body: string; best?: boolean; }
interface Question { reported?: boolean; id: number; name: string; district: string; title: string; body: string; likes: number; liked?: boolean; answers: Answer[]; remote?: boolean; }
interface Story { name: string; district: string; crop: string; story: string; }

export default function CommunityPage({ lang }: { lang: Lang }) {
  const t = L[lang];
  const profile = load<{ name?: string; district?: string }>('ab-profile', {});
  const [questions, setQuestions] = useState<Question[]>(() => load('ab-community', []));
  const [stories, setStories] = useState<Story[]>(() => load('ab-stories', []));
  const [name, setName] = useState(profile.name || '');
  const [district, setDistrict] = useState(profile.district || 'Mymensingh');
  const [qTitle, setQTitle] = useState('');
  const [qBody, setQBody] = useState('');
  const [answerDraft, setAnswerDraft] = useState<Record<number, string>>({});
  const [expert, setExpert] = useState({ phone: '', crop: '', problem: '' });
  const [story, setStory] = useState({ crop: '', text: '' });
  const [sortMode, setSortMode] = useState<'trending' | 'newest' | 'unanswered'>('trending');

  useEffect(() => {
    let alive = true;
    Promise.all([fetchPublic('community_questions', 40), fetchPublic('community_answers', 80), fetchPublic('success_stories', 30)])
      .then(([qs, ans, sts]) => {
        if (!alive) return;
        if (qs.length) {
          const remote: Question[] = qs.map((r) => ({
            id: Number(r.id), name: String(r.name || ''), district: String(r.district || ''),
            title: String(r.title || ''), body: String(r.body || ''), likes: Number(r.likes || 0), remote: true,
            answers: ans.filter((a) => String(a.question_title || '') === String(r.title || ''))
              .map((a) => ({ name: String(a.name || ''), body: String(a.body || '') })),
          }));
          setQuestions((local) => [...remote, ...local.filter((x) => !remote.some((r) => r.title === x.title && r.name === x.name))]);
        }
        if (sts.length) {
          const remote: Story[] = sts.map((r) => ({ name: String(r.name || ''), district: String(r.district || ''), crop: String(r.crop || ''), story: String(r.story || '') }));
          setStories((local) => [...remote, ...local.filter((x) => !remote.some((r) => r.story === x.story))]);
        }
      }).catch(() => { });
    return () => { alive = false; };
  }, []);

  const saveQuestions = (next: Question[]) => { setQuestions(next); store('ab-community', next.filter((x) => !x.remote)); };

  const ask = async () => {
    if (!name.trim() || !qTitle.trim() || !qBody.trim()) { toast(t.fillAll); return; }
    const q: Question = { id: Date.now(), name: name.trim(), district, title: qTitle.trim(), body: qBody.trim(), likes: 0, answers: [] };
    saveQuestions([q, ...questions]);
    setQTitle(''); setQBody('');
    const res = await submitOrQueue('community_questions', { name: q.name, district: q.district, title: q.title, body: q.body });
    toast(res === 'queued' ? t.queued : t.posted);
    notifyEvent('👨‍🌾', `আপনার প্রশ্ন পোস্ট হয়েছে: ${q.title}`, `Your question was posted: ${q.title}`, 'community');
  };

  const answer = async (q: Question) => {
    const body = (answerDraft[q.id] || '').trim();
    if (!body || !name.trim()) { toast(t.fillAll); return; }
    saveQuestions(questions.map((x) => x.id === q.id ? { ...x, answers: [...x.answers, { name: name.trim(), body }] } : x));
    setAnswerDraft({ ...answerDraft, [q.id]: '' });
    const res = await submitOrQueue('community_answers', { question_title: q.title, name: name.trim(), body });
    toast(res === 'queued' ? t.queued : t.answered);
  };

  const like = (q: Question) => {
    saveQuestions(questions.map((x) => x.id === q.id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x));
  };

  const sendExpert = async () => {
    if (!name.trim() || !expert.problem.trim()) { toast(t.fillAll); return; }
    if (!validPhone(expert.phone)) { toast(t.badPhone); return; }
    const row = { name: name.trim(), phone: expert.phone.trim(), district, crop: expert.crop.trim(), problem: expert.problem.trim() };
    store('ab-expert-requests', [row, ...load<unknown[]>('ab-expert-requests', [])]);
    const res = await submitOrQueue('expert_requests', row);
    setExpert({ phone: '', crop: '', problem: '' });
    toast(res === 'queued' ? t.queued : t.expertSent);
    notifyEvent('🎓', 'বিশেষজ্ঞের পরামর্শের অনুরোধ পাঠানো হয়েছে।', 'Expert advice request sent.', 'community');
  };

  const sendStory = async () => {
    if (!name.trim() || !story.text.trim()) { toast(t.fillAll); return; }
    const s: Story = { name: name.trim(), district, crop: story.crop.trim(), story: story.text.trim() };
    const next = [s, ...stories];
    setStories(next); store('ab-stories', next);
    setStory({ crop: '', text: '' });
    const res = await submitOrQueue('success_stories', { ...s });
    toast(res === 'queued' ? t.queued : t.storySent);
  };

  const report = (q: Question) => { if (!confirm(lang === 'bn' ? 'এই পোস্টটি রিপোর্ট করবেন?' : 'Report this post?')) return; saveQuestions(questions.map((x) => x.id === q.id ? { ...x, reported: true } : x)); toast(lang === 'bn' ? 'রিপোর্ট পাঠানো হয়েছে। ধন্যবাদ।' : 'Report sent. Thank you.'); };
  const markBest = (q: Question, idx: number) => { saveQuestions(questions.map((x) => x.id === q.id ? { ...x, answers: x.answers.map((a, i) => ({ ...a, best: i === idx })) } : x)); toast(lang === 'bn' ? 'সেরা উত্তর নির্বাচন হয়েছে ✓' : 'Best answer selected ✓'); };
  const districtName = (en: string) => { const d = DISTRICTS.find((x) => x.en === en); return d ? (lang === 'bn' ? d.bn : d.en) : en; };
  const districtOptions = DISTRICTS.map((d) => <option key={d.en} value={d.en}>{lang === 'bn' ? d.bn : d.en}</option>);

  return (
    <section className="section page">
      <h2>👨‍🌾 {t.title}</h2>
      <p className="lead">{t.text}</p>

      <div className="panel pro-panel">
        <h3>❓ {t.ask}</h3>
        <div className="p12-form">
          <label className="field">{t.name}<input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">{t.district}<select value={district} onChange={(e) => setDistrict(e.target.value)}>{districtOptions}</select></label>
          <label className="field">{t.qTitle}<input value={qTitle} onChange={(e) => setQTitle(e.target.value)} /></label>
          <label className="field">{t.qBody}<textarea rows={3} value={qBody} onChange={(e) => setQBody(e.target.value)} /></label>
        </div>
        <button className="primary" onClick={ask}>{t.post}</button>
      </div>

      <div className="row action-row" role="group" aria-label={lang === 'bn' ? 'প্রশ্ন সাজান' : 'Sort questions'}>
        {([['trending', lang === 'bn' ? '🔥 জনপ্রিয়' : '🔥 Trending'], ['newest', lang === 'bn' ? '🕒 নতুন' : '🕒 Newest'], ['unanswered', lang === 'bn' ? '❓ উত্তর বাকি' : '❓ Unanswered']] as const).map(([mode, label]) => (
          <button key={mode} className={sortMode === mode ? 'chip on' : 'chip'} aria-pressed={sortMode === mode} onClick={() => setSortMode(mode)}>{label}</button>))}
      </div>
      <div className="v12-qa-list">
        {questions.filter((q) => !q.reported && (sortMode !== 'unanswered' || q.answers.length === 0)).length === 0 && <p className="v12-empty panel">{sortMode === 'unanswered' && questions.length > 0 ? (lang === 'bn' ? 'সব প্রশ্নের উত্তর দেওয়া হয়েছে।' : 'All questions are answered.') : t.noQ}</p>}
        {questions.filter((q) => !q.reported && (sortMode !== 'unanswered' || q.answers.length === 0))
          .slice().sort((a, b) => sortMode === 'trending' ? (b.likes * 3 + b.answers.length * 2) - (a.likes * 3 + a.answers.length * 2) : b.id - a.id)
          .map((q) => (
          <article key={q.id} className="panel pro-panel v12-qa">
            <h4>{q.title}</h4>
            <p>{q.body}</p>
            <small>{q.name} · {districtName(q.district)} · {q.answers.length} {t.answers}</small>
            <div className="row action-row">
              <button className={`ghost dark small-btn${q.liked ? ' v12-liked' : ''}`} aria-pressed={Boolean(q.liked)} onClick={() => like(q)}>👍 {t.like} ({q.likes})</button>
              <button className="ghost dark small-btn" onClick={() => report(q)}>🚩 {lang === 'bn' ? 'রিপোর্ট' : 'Report'}</button>
            </div>
            {q.answers.map((a, i) => <p key={i} className="v12-answer">{a.best && <span className="v14-badge">⭐ {lang === 'bn' ? 'সেরা উত্তর' : 'Best answer'}</span>} <strong>{a.name}:</strong> {a.body} {!a.best && <button className="ghost dark small-btn" onClick={() => markBest(q, i)}>{lang === 'bn' ? 'সেরা উত্তর করুন' : 'Mark best'}</button>}</p>)}
            <div className="v12-answer-row">
              <input value={answerDraft[q.id] || ''} placeholder={t.yourAnswer} aria-label={t.yourAnswer}
                onChange={(e) => setAnswerDraft({ ...answerDraft, [q.id]: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') answer(q); }} />
              <button className="ghost dark small-btn" onClick={() => answer(q)}>{t.answer}</button>
            </div>
          </article>))}
      </div>

      <div className="panel pro-panel">
        <h3>🎓 {t.expert}</h3>
        <p className="lead small">{t.expertText}</p>
        <div className="p12-form">
          <label className="field">{t.phone}<input value={expert.phone} onChange={(e) => setExpert({ ...expert, phone: e.target.value })} inputMode="tel" /></label>
          <label className="field">{t.crop}<input value={expert.crop} onChange={(e) => setExpert({ ...expert, crop: e.target.value })} /></label>
          <label className="field">{t.problem}<textarea rows={3} value={expert.problem} onChange={(e) => setExpert({ ...expert, problem: e.target.value })} /></label>
        </div>
        <button className="primary" onClick={sendExpert}>{t.send}</button>
      </div>

      <div className="panel pro-panel">
        <h3>🌟 {t.stories}</h3>
        <p className="lead small">{t.storyText}</p>
        {stories.length === 0 && <p className="v12-empty">{t.noStory}</p>}
        {stories.map((s, i) => (
          <article key={i} className="pro-review v12-story">
            <p>{s.story}</p>
            <small>{s.name} · {districtName(s.district)}{s.crop ? ` · ${s.crop}` : ''}</small>
          </article>))}
        <div className="p12-form">
          <label className="field">{t.crop}<input value={story.crop} onChange={(e) => setStory({ ...story, crop: e.target.value })} /></label>
          <label className="field">{t.yourStory}<textarea rows={3} value={story.text} onChange={(e) => setStory({ ...story, text: e.target.value })} /></label>
        </div>
        <button className="primary" onClick={sendStory}>{t.post}</button>
      </div>
    </section>
  );
}
