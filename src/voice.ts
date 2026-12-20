export type VoiceLang = 'bn' | 'en';

const BN_ONES = ['শূন্য','এক','দুই','তিন','চার','পাঁচ','ছয়','সাত','আট','নয়','দশ','এগারো','বারো','তেরো','চৌদ্দ','পনেরো','ষোলো','সতেরো','আঠারো','উনিশ','বিশ','একুশ','বাইশ','তেইশ','চব্বিশ','পঁচিশ','ছাব্বিশ','সাতাশ','আঠাশ','ঊনত্রিশ','ত্রিশ','একত্রিশ','বত্রিশ','তেত্রিশ','চৌত্রিশ','পঁয়ত্রিশ','ছত্রিশ','সাঁইত্রিশ','আটত্রিশ','ঊনচল্লিশ','চল্লিশ','একচল্লিশ','বিয়াল্লিশ','তেতাল্লিশ','চুয়াল্লিশ','পঁয়তাল্লিশ','ছেচল্লিশ','সাতচল্লিশ','আটচল্লিশ','ঊনপঞ্চাশ','পঞ্চাশ','একান্ন','বাহান্ন','তিপ্পান্ন','চুয়ান্ন','পঞ্চান্ন','ছাপ্পান্ন','সাতান্ন','আটান্ন','ঊনষাট','ষাট','একষট্টি','বাষট্টি','তেষট্টি','চৌষট্টি','পঁয়ষট্টি','ছেষট্টি','সাতষট্টি','আটষট্টি','ঊনসত্তর','সত্তর','একাত্তর','বাহাত্তর','তিয়াত্তর','চুয়াত্তর','পঁচাত্তর','ছিয়াত্তর','সাতাত্তর','আটাত্তর','ঊনআশি','আশি','একাশি','বিরাশি','তিরাশি','চুরাশি','পঁচাশি','ছিয়াশি','সাতাশি','আটাশি','ঊননব্বই','নব্বই','একানব্বই','বিরানব্বই','তিরানব্বই','চুরানব্বই','পঁচানব্বই','ছিয়ানব্বই','সাতানব্বই','আটানব্বই','নিরানব্বই'];
function bnWords(n: number): string {
  if (n < 100) return BN_ONES[n];
  if (n < 1000) { const h = Math.floor(n / 100); const r = n % 100; return BN_ONES[h] + 'শো' + (r ? ' ' + BN_ONES[r] : ''); }
  const th = Math.floor(n / 1000); const r = n % 1000;
  return bnWords(th) + ' হাজার' + (r ? ' ' + bnWords(r) : '');
}
function bnSpeechText(text: string): string {
  return text.replace(/%/g, ' শতাংশ')
    .replace(/\d+(?:\.\d+)?/g, (m) => {
      if (m.includes('.')) { const [a, b] = m.split('.'); return bnWords(+a) + ' দশমিক ' + b.split('').map((d) => BN_ONES[+d]).join(' '); }
      return bnWords(+m);
    });
}
export function pickVoice(lang: VoiceLang): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices();
  if (lang === 'bn') {
    return voices.find((v) => v.lang.toLowerCase() === 'bn-bd')
      || voices.find((v) => v.lang.toLowerCase().startsWith('bn'))
      || voices.find((v) => /bangla|bengali/i.test(v.name)) || null;
  }
  return voices.find((v) => v.lang.toLowerCase() === 'en-us')
    || voices.find((v) => v.lang.toLowerCase().startsWith('en')) || null;
}
export function speakText(text: string, lang: VoiceLang, onNoVoice?: () => void) {
  if (!('speechSynthesis' in window)) { onNoVoice?.(); return; }
  const doSpeak = () => {
    const voice = pickVoice(lang);
    if (lang === 'bn' && !voice) { onNoVoice?.(); return; }
    const spoken = lang === 'bn' ? bnSpeechText(text) : text.replace(/%/g, ' percent');
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    try { if (voice) u.voice = voice; } catch { }
    u.rate = 0.95;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  };
  if (speechSynthesis.getVoices().length === 0) {
    let done = false;
    const once = () => { if (!done) { done = true; doSpeak(); } };
    speechSynthesis.addEventListener('voiceschanged', once, { once: true });
    setTimeout(once, 700);
  } else doSpeak();
}
export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
