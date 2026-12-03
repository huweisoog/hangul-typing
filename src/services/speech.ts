export interface KoreanVoiceOption {
  name: string;
  label: string;
  score: number;
  voice: SpeechSynthesisVoice;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function scoreKoreanVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  let score = 30;

  // Prefer cloud Neural / Natural human-sounding voices strongly over legacy SAPI5 voices
  if (/natural|neural/.test(name)) score += 60;
  if (/online/.test(name)) score += 15;
  if (/sunhi/.test(name)) score += 12; // Microsoft SunHi Online (Natural) - clear female Korean
  if (/injoon|hyunsu|yujin|seohyeon/.test(name)) score += 8;
  if (/google/.test(name)) score += 55; // Google 한국의 (Chrome neural voice)
  if (/yuna|sora/.test(name)) score += 40; // macOS Korean voices

  // Demote legacy robotic Windows offline SAPI voice (Microsoft Heami Desktop)
  if (/heami/.test(name) && !/natural|neural|online/.test(name)) {
    score = 10;
  }

  // Slight preference for non-local (cloud neural) when otherwise tied
  if (!v.localService) score += 5;

  return score;
}

function formatVoiceLabel(v: SpeechSynthesisVoice): string {
  const n = v.name;
  if (/sunhi/i.test(n)) return 'SunHi (自然女声)';
  if (/injoon/i.test(n)) return 'InJoon (自然男声)';
  if (/hyunsu/i.test(n)) return 'Hyunsu (自然男声)';
  if (/yujin/i.test(n)) return 'YuJin (自然女声)';
  if (/google/i.test(n)) return 'Google 韩语';
  if (/yuna/i.test(n)) return 'Yuna (韩语)';
  if (/heami/i.test(n)) return 'Heami (离线机械)';
  return n.replace(/^Microsoft\s+/i, '').replace(/\s*-\s*Korean.*$/i, '').trim() || n;
}

export function getKoreanVoices(): KoreanVoiceOption[] {
  if (!isSpeechSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  const koVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));

  return koVoices
    .map((voice) => ({
      name: voice.name,
      label: formatVoiceLabel(voice),
      score: scoreKoreanVoice(voice),
      voice,
    }))
    .sort((a, b) => b.score - a.score);
}

export function pickKoreanVoice(preferredName?: string): SpeechSynthesisVoice | null {
  const ranked = getKoreanVoices();
  if (ranked.length === 0) return null;

  if (preferredName) {
    const exact = ranked.find((item) => item.name === preferredName);
    if (exact) return exact.voice;
  }

  return ranked[0].voice;
}

export function subscribeVoicesChanged(callback: () => void): () => void {
  if (!isSpeechSupported()) return () => {};
  const handler = () => callback();
  window.speechSynthesis.addEventListener?.('voiceschanged', handler);
  return () => {
    window.speechSynthesis.removeEventListener?.('voiceschanged', handler);
  };
}

export function speakKorean(
  text: string,
  options?: { rate?: number; voiceName?: string }
): void {
  if (!isSpeechSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = options?.rate ?? 0.94;
    const voice = pickKoreanVoice(options?.voiceName);
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted environments
  }
}
