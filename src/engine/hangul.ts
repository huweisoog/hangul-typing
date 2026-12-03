import { FingerId, JAMO_TO_KEY, NON_HANGUL_MAP } from './keymap';

export const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const;

export const JUNGSEONG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ',
  'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ',
  'ㅡ', 'ㅢ', 'ㅣ',
] as const;

export const JONGSEONG = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ',
  'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ',
  'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const;

const HANGUL_BASE = 0xac00;
const HANGUL_END = 0xd7a3;

export const COMPOUND_VOWEL_DECOMP: Record<string, [string, string]> = {
  'ㅘ': ['ㅗ', 'ㅏ'],
  'ㅙ': ['ㅗ', 'ㅐ'],
  'ㅚ': ['ㅗ', 'ㅣ'],
  'ㅝ': ['ㅜ', 'ㅓ'],
  'ㅞ': ['ㅜ', 'ㅔ'],
  'ㅟ': ['ㅜ', 'ㅣ'],
  'ㅢ': ['ㅡ', 'ㅣ'],
};

const COMPOUND_VOWEL_COMPOSE: Record<string, string> = Object.fromEntries(
  Object.entries(COMPOUND_VOWEL_DECOMP).map(([comp, [a, b]]) => [`${a}${b}`, comp])
);

export const COMPOUND_FINAL_DECOMP: Record<string, [string, string]> = {
  'ㄳ': ['ㄱ', 'ㅅ'],
  'ㄵ': ['ㄴ', 'ㅈ'],
  'ㄶ': ['ㄴ', 'ㅎ'],
  'ㄺ': ['ㄹ', 'ㄱ'],
  'ㄻ': ['ㄹ', 'ㅁ'],
  'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'],
  'ㄾ': ['ㄹ', 'ㅌ'],
  'ㄿ': ['ㄹ', 'ㅍ'],
  'ㅀ': ['ㄹ', 'ㅎ'],
  'ㅄ': ['ㅂ', 'ㅅ'],
};

const COMPOUND_FINAL_COMPOSE: Record<string, string> = Object.fromEntries(
  Object.entries(COMPOUND_FINAL_DECOMP).map(([comp, [a, b]]) => [`${a}${b}`, comp])
);

export function isHangulSyllable(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= HANGUL_BASE && code <= HANGUL_END;
}

export interface StrokeStep {
  symbol: string;    // Expected Jamo ('ㅎ') or literal (' ', '?')
  isJamo: boolean;
  code: string;      // Physical KeyboardEvent.code ('KeyG')
  qwerty: string;    // Display QWERTY label ('g' or 'Q')
  shift: boolean;
  finger: FingerId;
  role?: 'initial' | 'medial' | 'final';
}

export interface CharPlan {
  char: string;
  isHangul: boolean;
  strokes: StrokeStep[];
}

function makeJamoStroke(jamo: string, role: 'initial' | 'medial' | 'final'): StrokeStep {
  const m = JAMO_TO_KEY[jamo];
  if (!m) {
    throw new Error(`Unsupported Jamo keystroke: ${jamo}`);
  }
  return {
    symbol: jamo,
    isJamo: true,
    code: m.code,
    qwerty: m.qwerty,
    shift: m.shift,
    finger: m.finger,
    role,
  };
}

/**
 * Decomposes a single character (Hangul syllable, standalone Jamo, space, or punctuation)
 * into its exact ordered 2-Beolsik keystroke steps.
 */
export function decomposeChar(ch: string): CharPlan {
  if (isHangulSyllable(ch)) {
    const offset = ch.charCodeAt(0) - HANGUL_BASE;
    const choIdx = Math.floor(offset / 588);
    const jungIdx = Math.floor((offset % 588) / 28);
    const jongIdx = offset % 28;

    const strokes: StrokeStep[] = [];
    const cho = CHOSEONG[choIdx];
    strokes.push(makeJamoStroke(cho, 'initial'));

    const jung = JUNGSEONG[jungIdx];
    const compV = COMPOUND_VOWEL_DECOMP[jung];
    if (compV) {
      strokes.push(makeJamoStroke(compV[0], 'medial'));
      strokes.push(makeJamoStroke(compV[1], 'medial'));
    } else {
      strokes.push(makeJamoStroke(jung, 'medial'));
    }

    if (jongIdx > 0) {
      const jong = JONGSEONG[jongIdx];
      const compF = COMPOUND_FINAL_DECOMP[jong];
      if (compF) {
        strokes.push(makeJamoStroke(compF[0], 'final'));
        strokes.push(makeJamoStroke(compF[1], 'final'));
      } else {
        strokes.push(makeJamoStroke(jong, 'final'));
      }
    }

    return { char: ch, isHangul: true, strokes };
  }

  // Standalone Jamo (e.g., ㅋㅋㅋ)
  if (JAMO_TO_KEY[ch]) {
    const m = JAMO_TO_KEY[ch];
    return {
      char: ch,
      isHangul: true,
      strokes: [
        {
          symbol: ch,
          isJamo: true,
          code: m.code,
          qwerty: m.qwerty,
          shift: m.shift,
          finger: m.finger,
          role: m.kind === 'consonant' ? 'initial' : 'medial',
        },
      ],
    };
  }

  // Space, punctuation, or digit
  const nonHangul = NON_HANGUL_MAP[ch];
  if (nonHangul) {
    return {
      char: ch,
      isHangul: false,
      strokes: [
        {
          symbol: ch,
          isJamo: false,
          code: nonHangul.code,
          qwerty: nonHangul.qwerty,
          shift: nonHangul.shift,
          finger: nonHangul.finger,
        },
      ],
    };
  }

  // Fallback for any other ASCII letter/symbol
  const lower = ch.toLowerCase();
  const isUpper = ch !== lower && ch === ch.toUpperCase();
  const isLetter = /^[a-z]$/.test(lower);
  return {
    char: ch,
    isHangul: false,
    strokes: [
      {
        symbol: ch,
        isJamo: false,
        code: isLetter ? `Key${lower.toUpperCase()}` : '',
        qwerty: ch,
        shift: isUpper,
        finger: 'R-index',
      },
    ],
  };
}

/**
 * Decomposes an entire string into an array of per-character stroke plans.
 */
export function decomposeText(text: string): CharPlan[] {
  return Array.from(text).map(decomposeChar);
}

/**
 * Extracts all unique direct 2-Beolsik Jamo required to type a Korean string.
 */
export function extractRequiredJamos(text: string): string[] {
  const seen = new Set<string>();
  for (const plan of decomposeText(text)) {
    for (const stroke of plan.strokes) {
      if (stroke.isJamo) seen.add(stroke.symbol);
    }
  }
  return Array.from(seen);
}

/**
 * Composes a partial or complete sequence of Jamo strokes belonging to a single Hangul syllable
 * into the live intermediate syllable preview (e.g., ['ㅎ'] -> 'ㅎ', ['ㅎ','ㅏ'] -> '하', ['ㅎ','ㅏ','ㄴ'] -> '한').
 */
export function composePartialSyllable(strokes: StrokeStep[]): string {
  if (strokes.length === 0) return '';
  if (!strokes[0].isJamo) return strokes.map((s) => s.symbol).join('');

  const initialStrokes = strokes.filter((s) => s.role === 'initial');
  const medialStrokes = strokes.filter((s) => s.role === 'medial');
  const finalStrokes = strokes.filter((s) => s.role === 'final');

  if (initialStrokes.length === 0) {
    return strokes.map((s) => s.symbol).join('');
  }

  const cho = initialStrokes[0].symbol;
  if (medialStrokes.length === 0) {
    return cho;
  }

  const choIdx = CHOSEONG.indexOf(cho as (typeof CHOSEONG)[number]);
  if (choIdx < 0) return strokes.map((s) => s.symbol).join('');

  let jung = medialStrokes[0].symbol;
  if (medialStrokes.length >= 2) {
    const combined = COMPOUND_VOWEL_COMPOSE[`${medialStrokes[0].symbol}${medialStrokes[1].symbol}`];
    if (combined) jung = combined;
  }
  const jungIdx = JUNGSEONG.indexOf(jung as (typeof JUNGSEONG)[number]);
  if (jungIdx < 0) return strokes.map((s) => s.symbol).join('');

  let jongIdx = 0;
  if (finalStrokes.length === 1) {
    const idx = JONGSEONG.indexOf(finalStrokes[0].symbol as (typeof JONGSEONG)[number]);
    if (idx > 0) jongIdx = idx;
  } else if (finalStrokes.length >= 2) {
    const combined = COMPOUND_FINAL_COMPOSE[`${finalStrokes[0].symbol}${finalStrokes[1].symbol}`];
    const idx = combined ? JONGSEONG.indexOf(combined as (typeof JONGSEONG)[number]) : -1;
    if (idx > 0) jongIdx = idx;
  }

  return String.fromCharCode(HANGUL_BASE + (choIdx * 21 + jungIdx) * 28 + jongIdx);
}
