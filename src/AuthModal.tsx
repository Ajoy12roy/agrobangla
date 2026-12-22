import React, { useEffect, useState } from 'react';
import { supabaseReady, signIn, signUp, resetPassword, resendConfirmation, authErrorKind, signInWithGoogle } from './lib/supabase';
type Lang = 'bn' | 'en';
type Mode = 'login' | 'signup' | 'forgot';
const L = {
  bn: { login: 'লগইন', signup: 'নতুন অ্যাকাউন্ট', welcome: 'আবার স্বাগতম 🌱', join: 'AgroBangla-তে যোগ দিন 🌾', sub: 'জমি, ফসল বাছাইয়ের ইতিহাস আর বাজারের বিজ্ঞাপন রাখতে লগইন করুন।', name: 'আপনার নাম', email: 'ইমেইল', pass: 'পাসওয়ার্ড', forgot: 'পাসওয়ার্ড ভুলে গেছেন?', sendReset: 'রিসেট লিংক পাঠান', resetSent: 'ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। ইনবক্স আর স্প্যাম ফোল্ডার দেখুন।', noAccount: 'অ্যাকাউন্ট নেই?', haveAccount: 'আগেই অ্যাকাউন্ট আছে?', backLogin: 'লগইনে ফিরুন', ok: 'সফল হয়েছে ✓', checkMail: 'অ্যাকাউন্ট তৈরি হয়েছে। ইমেইলে নিশ্চিতকরণ লিংক পাঠানো হয়েছে — সেটিতে ক্লিক করে তারপর লগইন করুন।', busy: 'অপেক্ষা করুন…', google: 'Google দিয়ে লগইন', or: 'অথবা', direct: 'নতুন অ্যাকাউন্ট খুললেই সরাসরি লগইন হয়ে যাবে।', close: 'বন্ধ করুন', emailErr: 'সঠিক ইমেইল দিন।', passErr: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে।', nameErr: 'নাম দিন।', show: 'পাসওয়ার্ড দেখুন', hide: 'পাসওয়ার্ড লুকান', caps: 'Caps Lock চালু আছে', resend: 'নিশ্চিতকরণ ইমেইল আবার পাঠান', resent: 'নিশ্চিতকরণ ইমেইল আবার পাঠানো হয়েছে। ইনবক্স আর স্প্যাম ফোল্ডার দেখুন।', invalid: 'এই ইমেইল-পাসওয়ার্ডে লগইন হয়নি। অ্যাকাউন্ট না থাকলে আগে “নতুন অ্যাকাউন্ট” থেকে অ্যাকাউন্ট খুলুন, আর অ্যাকাউন্ট থাকলে পাসওয়ার্ড ঠিক আছে কিনা দেখুন।', unconfirmed: 'ইমেইল এখনো নিশ্চিত করা হয়নি। ইমেইলে পাঠানো নিশ্চিতকরণ লিংকে ক্লিক করুন, তারপর লগইন করুন।', already: 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন, পাসওয়ার্ড মনে না থাকলে “পাসওয়ার্ড ভুলে গেছেন?” চাপুন।', weak: 'পাসওয়ার্ড দুর্বল। কমপক্ষে ৬ অক্ষরের শক্ত পাসওয়ার্ড দিন।', rate: 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।', network: 'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।', emailBad: 'এই ইমেইল ঠিকানা গ্রহণ হয়নি। সঠিক ইমেইল দিন।', other: 'হয়নি — আবার চেষ্টা করুন। সমস্যা থাকলে পাসওয়ার্ড রিসেট করে দেখুন।' },
  en: { login: 'Login', signup: 'Create account', welcome: 'Welcome back 🌱', join: 'Join AgroBangla 🌾', sub: 'Log in to save your plots, ML history and marketplace listings.', name: 'Your name', email: 'Email', pass: 'Password', forgot: 'Forgot password?', sendReset: 'Send reset link', resetSent: 'A password reset link was sent to your email. Check inbox and spam.', noAccount: 'No account yet?', haveAccount: 'Already have an account?', backLogin: 'Back to login', ok: 'Done ✓', checkMail: 'Account created. A confirmation link was sent to your email — click it, then log in.', busy: 'Please wait…', google: 'Continue with Google', or: 'or', direct: 'Creating an account logs you in right away.', close: 'Close', emailErr: 'Enter a valid email.', passErr: 'Password must be at least 6 characters.', nameErr: 'Enter your name.', show: 'Show password', hide: 'Hide password', caps: 'Caps Lock is on', resend: 'Resend confirmation email', resent: 'Confirmation email resent. Check inbox and spam.', invalid: 'Login failed with this email and password. If you have no account yet, create one first; otherwise check your password.', unconfirmed: 'Your email is not confirmed yet. Click the confirmation link in your email, then log in.', already: 'An account already exists with this email. Log in, or use “Forgot password?” if needed.', weak: 'Password is too weak. Use at least 6 characters.', rate: 'Too many attempts. Wait a little and try again.', network: 'No internet connection. Check your connection and try again.', emailBad: 'This email address was not accepted. Enter a valid email.', other: 'Failed — try again. If it persists, reset your password.' },
};
export default function AuthModal({ lang, open, onClose, onAuthed }: { lang: Lang; open: boolean; onClose: () => void; onAuthed: (email: string, name: string) => void }) {
  const t = L[lang];
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pass, setPass] = useState('');
  const [msg, setMsg] = useState(''); const [kind, setKind] = useState(''); const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false); const [caps, setCaps] = useState(false);
  const [shake, setShake] = useState(0); const [success, setSuccess] = useState(false);
  useEffect(() => { if (!open) return; setMsg(''); setKind(''); setBusy(false); setSuccess(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey); }, [open, onClose]);
  if (!open) return null;
  const fail = (raw: string | null) => { const k = authErrorKind(raw); setKind(k);
    setMsg(k === 'invalid' ? t.invalid : k === 'unconfirmed' ? t.unconfirmed : k === 'already' ? t.already : k === 'weak' ? t.weak : k === 'rate' ? t.rate : k === 'network' ? t.network : k === 'email' ? t.emailBad : t.other);
    setShake((s) => s + 1); };
  const submit = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setKind('email'); setMsg(t.emailErr); setShake((s) => s + 1); return; }
    if (mode === 'signup' && !name.trim()) { setKind(''); setMsg(t.nameErr); setShake((s) => s + 1); return; }
    if (mode !== 'forgot' && pass.length < 6) { setKind('weak'); setMsg(t.passErr); setShake((s) => s + 1); return; }
    setBusy(true); setMsg(''); setKind('');
    try {
      if (mode === 'forgot') { const r = await resetPassword(email.trim()); if (r.error) fail(r.error); else setMsg(t.resetSent); return; }
      const r = mode === 'signup' ? await signUp(email.trim(), pass, name.trim()) : await signIn(email.trim(), pass);
      if (r.error) { fail(r.error); return; }
      if (mode === 'signup' && supabaseReady && !r.session) { setKind('unconfirmed'); setMsg(t.checkMail); setMode('login'); return; }
      setSuccess(true); setTimeout(() => { onAuthed(email.trim(), name.trim()); onClose(); }, 750);
    } catch (e) { fail(e instanceof Error ? e.message : 'network'); } finally { setBusy(false); }
  };
  const resend = async () => { setBusy(true); try { const r = await resendConfirmation(email.trim()); if (r.error) fail(r.error); else { setKind(''); setMsg(t.resent); } } finally { setBusy(false); } };
  const switchMode = (m: Mode) => { setMode(m); setMsg(''); setKind(''); };
  return (
    <div className="pv2-overlay auth-overlay" onClick={onClose}>
      <div key={shake} className={`panel pv2-modal auth-modal${shake ? ' auth-shake' : ''}`} role="dialog" aria-modal="true" aria-label={mode === 'signup' ? t.signup : t.login} onClick={(e) => e.stopPropagation()}>
        {success ? <div className="auth-success" role="status"><span className="auth-check">✓</span><strong>{t.ok}</strong></div> : (<>
        <div className="pv2-modal-head"><h3>{mode === 'signup' ? t.join : t.welcome}</h3>
          <button className="pv2-close" onClick={onClose} aria-label={t.close}>✕</button></div>
        <p className="auth-sub">{t.sub}</p>
        {mode !== 'forgot' && <><button type="button" className="google-btn" disabled={busy} onClick={async () => { setBusy(true); const r = await signInWithGoogle(); if (r.error) { fail(r.error); setBusy(false); } }}><span className="google-g" aria-hidden="true">G</span>{t.google}</button>
        <div className="auth-or" aria-hidden="true">{t.or}</div></>}
        {mode !== 'forgot' && <div className="auth-tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>{t.login}</button>
          <button role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => switchMode('signup')}>{t.signup}</button></div>}
        <form className="auth-form" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {mode === 'signup' && <label className="field auth-field"><span>{t.name}</span>
            <span className="auth-input"><i aria-hidden="true">👤</i><input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={lang === 'bn' ? 'যেমন: আপনার নাম' : 'e.g. Your name'} /></span></label>}
          <label className="field auth-field"><span>{t.email}</span>
            <span className="auth-input"><i aria-hidden="true">✉️</i><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></span></label>
          {mode !== 'forgot' && <label className="field auth-field"><span>{t.pass}</span>
            <span className="auth-input"><i aria-hidden="true">🔒</i>
              <input type={showPass ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={pass} onChange={(e) => setPass(e.target.value)}
                onKeyDown={(e) => setCaps(Boolean(e.getModifierState && e.getModifierState('CapsLock')))}
                onKeyUp={(e) => setCaps(Boolean(e.getModifierState && e.getModifierState('CapsLock')))} placeholder="••••••••" />
              <button type="button" className="auth-eye" aria-label={showPass ? t.hide : t.show} title={showPass ? t.hide : t.show} onClick={() => setShowPass((s) => !s)}>{showPass ? '🙈' : '👁️'}</button></span>
            {caps && <small className="auth-caps">⚠️ {t.caps}</small>}</label>}
          {mode === 'login' && <div className="auth-forgot-row"><button type="button" className="auth-link" onClick={() => switchMode('forgot')}>{t.forgot}</button></div>}
          {msg && <p className="warn amber auth-msg" role="status">{msg}</p>}
          {kind === 'unconfirmed' && <button type="button" className="auth-resend" disabled={busy} onClick={resend}>✉️ {t.resend}</button>}
          {kind === 'invalid' && mode === 'login' && <button type="button" className="auth-resend" onClick={() => switchMode('signup')}>🌱 {t.signup}</button>}
          {kind === 'already' && mode === 'signup' && <button type="button" className="auth-resend" onClick={() => switchMode('login')}>🔐 {t.login}</button>}
          <button className="primary auth-submit" type="submit" disabled={busy}>{busy ? t.busy : mode === 'forgot' ? t.sendReset : mode === 'signup' ? t.signup : `🔐 ${t.login}`}</button>
        </form>
        <div className="auth-divider" aria-hidden="true"><span /></div>
        <div className="auth-switch">{mode === 'forgot'
          ? <button className="auth-link" onClick={() => switchMode('login')}>{t.backLogin}</button>
          : <span>{mode === 'login' ? t.noAccount : t.haveAccount}{' '}<button className="auth-link" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? t.signup : t.login}</button></span>}</div>
        </>)}
      </div>
    </div>
  );
}
