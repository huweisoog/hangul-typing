import { createEmptyJamoStats, JamoStatsMap, VocabItem } from '../engine/adaptive';

export type ThemeId = 'paper' | 'ink' | 'sepia' | 'contrast';
export type SoundProfile = 'thock' | 'tactile' | 'soft' | 'off';
export type HintLevel = 1 | 2 | 3 | 4;

export interface UserSettings {
  theme: ThemeId;
  sound: SoundProfile;
  hintLevel: HintLevel;
  showTranslation: boolean;
  showRomaja: boolean;
  showFingerColors: boolean;
  autoSpeak: boolean;
  voiceName: string;
  selectedStage: 1 | 2 | 3 | 4 | 5;
  autoUnlockStage: boolean;
}

export interface SessionRecord {
  id: string;
  timestamp: number;
  mode: 'adaptive' | 'deck' | 'sentence' | 'weak' | 'custom';
  label: string;
  cpm: number;
  wpm: number;
  accuracy: number;
  durationSec: number;
  strokes: number;
  errors: number;
}

export interface CustomEntry {
  id: string;
  ko: string;
  zh: string;
}

export interface PersistedState {
  settings: UserSettings;
  jamoStats: JamoStatsMap;
  sessions: SessionRecord[];
  customEntries: CustomEntry[];
  streak: {
    lastPracticeDate: string; // YYYY-MM-DD
    days: number;
    totalPracticeSec: number;
  };
}

const STORAGE_KEY = 'hangul_review_state_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'paper',
  sound: 'thock',
  hintLevel: 1,
  showTranslation: true,
  showRomaja: false,
  showFingerColors: true,
  autoSpeak: false,
  voiceName: '',
  selectedStage: 1,
  autoUnlockStage: true,
};

export const DEFAULT_CUSTOM_ENTRIES: CustomEntry[] = [
  { id: 'ce1', ko: '한국어 타자 연습이 점점 재미있어져요.', zh: '韩语打字练习越来越有意思了。' },
  { id: 'ce2', ko: '오늘 배운 단어를 바로 써 보고 싶어요.', zh: '想马上用一下今天学到的单词。' },
  { id: 'ce3', ko: '서울 여행 갈 때 카페에서 직접 주문할 거예요.', zh: '去首尔旅行时我要在咖啡馆亲自点单。' },
];

export function createDefaultState(): PersistedState {
  return {
    settings: { ...DEFAULT_SETTINGS },
    jamoStats: {},
    sessions: [],
    customEntries: [...DEFAULT_CUSTOM_ENTRIES],
    streak: {
      lastPracticeDate: '',
      days: 0,
      totalPracticeSec: 0,
    },
  };
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = createDefaultState();
    return {
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      jamoStats: parsed.jamoStats ?? {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, 150) : [],
      customEntries:
        Array.isArray(parsed.customEntries) && parsed.customEntries.length > 0
          ? parsed.customEntries
          : defaults.customEntries,
      streak: { ...defaults.streak, ...(parsed.streak ?? {}) },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues silently
  }
}

export function recordJamoHit(
  stats: JamoStatsMap,
  jamo: string,
  latencyMs: number
): JamoStatsMap {
  const prev = stats[jamo] ?? createEmptyJamoStats();
  const clampedLatency = latencyMs > 30 && latencyMs < 4000 ? latencyMs : 0;
  return {
    ...stats,
    [jamo]: {
      ...prev,
      attempts: prev.attempts + 1,
      hits: prev.hits + 1,
      totalLatencyMs: prev.totalLatencyMs + clampedLatency,
      latencySamples: prev.latencySamples + (clampedLatency > 0 ? 1 : 0),
      lastPracticedAt: Date.now(),
    },
  };
}

export function recordJamoMiss(
  stats: JamoStatsMap,
  expectedJamo: string,
  typedSymbol: string
): JamoStatsMap {
  const prev = stats[expectedJamo] ?? createEmptyJamoStats();
  const nextConfused = { ...prev.confusedWith };
  if (typedSymbol && typedSymbol !== expectedJamo) {
    nextConfused[typedSymbol] = (nextConfused[typedSymbol] ?? 0) + 1;
  }
  return {
    ...stats,
    [expectedJamo]: {
      ...prev,
      attempts: prev.attempts + 1,
      misses: prev.misses + 1,
      confusedWith: nextConfused,
      lastPracticedAt: Date.now(),
    },
  };
}

export function updateStreak(
  prev: PersistedState['streak'],
  addedSec: number
): PersistedState['streak'] {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  if (prev.lastPracticeDate === today) {
    return {
      ...prev,
      totalPracticeSec: prev.totalPracticeSec + Math.max(1, Math.round(addedSec)),
    };
  }

  const yesterday = new Date(now.getTime() - 86400000);
  const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(yesterday.getDate()).padStart(2, '0')}`;

  const nextDays = prev.lastPracticeDate === yStr ? prev.days + 1 : 1;
  return {
    lastPracticeDate: today,
    days: nextDays,
    totalPracticeSec: prev.totalPracticeSec + Math.max(1, Math.round(addedSec)),
  };
}

/**
 * Parses pasted bilingual lines formatted as:
 *   한국어 문장 | 中文翻译
 *   한국어 단어 :: 中文释义
 *   한국어 단어<TAB>中文释义
 *   纯韩语行（无翻译也支持）
 */
export function parseCustomBilingualText(raw: string): CustomEntry[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, i) => {
    const sepMatch = line.match(/^(.+?)\s*(?:\||::|\t|｜)\s*(.+)$/);
    if (sepMatch) {
      return {
        id: `custom-${Date.now()}-${i}`,
        ko: sepMatch[1].trim(),
        zh: sepMatch[2].trim(),
      };
    }
    return {
      id: `custom-${Date.now()}-${i}`,
      ko: line,
      zh: '',
    };
  });
}

export function customEntriesToVocab(entries: CustomEntry[]): VocabItem[] {
  return entries.map((e) => ({ ko: e.ko, zh: e.zh }));
}
