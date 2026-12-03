export type Hand = 'left' | 'right';

export type FingerId =
  | 'L-pinky'
  | 'L-ring'
  | 'L-middle'
  | 'L-index'
  | 'R-index'
  | 'R-middle'
  | 'R-ring'
  | 'R-pinky'
  | 'thumb';

export type JamoKind = 'consonant' | 'vowel';

export interface KeySpec {
  code: string;        // KeyboardEvent.code, e.g. 'KeyR'
  qwerty: string;      // Lowercase QWERTY label, e.g. 'r'
  jamo: string;        // Unshifted 2-beolsik Jamo, e.g. 'ㄱ'
  shiftJamo?: string;  // Shifted 2-beolsik Jamo, e.g. 'ㄲ'
  row: 0 | 1 | 2;      // 0 = top (QWERTY), 1 = home (ASDF), 2 = bottom (ZXCV)
  hand: Hand;
  finger: FingerId;
  kind: JamoKind;
  stage: 1 | 2 | 3 | 4; // Unlock stage for the base key (shiftJamo is stage 5)
  unlockOrder: number;  // 1..26 progressive unlock order
  homeBump?: boolean;   // F and J tactile bumps
}

export const FINGER_LABELS: Record<FingerId, { zh: string; short: string; hand: Hand | 'both' }> = {
  'L-pinky':  { zh: '左手小指', short: '左小指', hand: 'left' },
  'L-ring':   { zh: '左手无名指', short: '左无名', hand: 'left' },
  'L-middle': { zh: '左手中指', short: '左中指', hand: 'left' },
  'L-index':  { zh: '左手食指', short: '左食指', hand: 'left' },
  'R-index':  { zh: '右手食指', short: '右食指', hand: 'right' },
  'R-middle': { zh: '右手中指', short: '右中指', hand: 'right' },
  'R-ring':   { zh: '右手无名指', short: '右无名', hand: 'right' },
  'R-pinky':  { zh: '右手小指', short: '右小指', hand: 'right' },
  thumb:      { zh: '大拇指', short: '拇指', hand: 'both' },
};

export const FINGER_ORDER: FingerId[] = [
  'L-pinky',
  'L-ring',
  'L-middle',
  'L-index',
  'R-index',
  'R-middle',
  'R-ring',
  'R-pinky',
];

/**
 * Standard South Korean KS X 5002 2-Beolsik (두벌식) keyboard layout.
 * Left hand = consonants (14 basic + 5 Shift tense)
 * Right hand = vowels (12 basic + 2 Shift, with B='ㅠ' typed by left index on standard QWERTY)
 */
export const KEYBOARD_ROWS: KeySpec[][] = [
  // Row 0: Q W E R T Y U I O P
  [
    { code: 'KeyQ', qwerty: 'q', jamo: 'ㅂ', shiftJamo: 'ㅃ', row: 0, hand: 'left',  finger: 'L-pinky',  kind: 'consonant', stage: 2, unlockOrder: 13 },
    { code: 'KeyW', qwerty: 'w', jamo: 'ㅈ', shiftJamo: 'ㅉ', row: 0, hand: 'left',  finger: 'L-ring',   kind: 'consonant', stage: 2, unlockOrder: 14 },
    { code: 'KeyE', qwerty: 'e', jamo: 'ㄷ', shiftJamo: 'ㄸ', row: 0, hand: 'left',  finger: 'L-middle', kind: 'consonant', stage: 2, unlockOrder: 12 },
    { code: 'KeyR', qwerty: 'r', jamo: 'ㄱ', shiftJamo: 'ㄲ', row: 0, hand: 'left',  finger: 'L-index',  kind: 'consonant', stage: 2, unlockOrder: 10 },
    { code: 'KeyT', qwerty: 't', jamo: 'ㅅ', shiftJamo: 'ㅆ', row: 0, hand: 'left',  finger: 'L-index',  kind: 'consonant', stage: 2, unlockOrder: 11 },
    { code: 'KeyY', qwerty: 'y', jamo: 'ㅛ',                  row: 0, hand: 'right', finger: 'R-index',  kind: 'vowel',     stage: 3, unlockOrder: 18 },
    { code: 'KeyU', qwerty: 'u', jamo: 'ㅕ',                  row: 0, hand: 'right', finger: 'R-index',  kind: 'vowel',     stage: 3, unlockOrder: 17 },
    { code: 'KeyI', qwerty: 'i', jamo: 'ㅑ',                  row: 0, hand: 'right', finger: 'R-middle', kind: 'vowel',     stage: 3, unlockOrder: 21 },
    { code: 'KeyO', qwerty: 'o', jamo: 'ㅐ', shiftJamo: 'ㅒ', row: 0, hand: 'right', finger: 'R-ring',   kind: 'vowel',     stage: 3, unlockOrder: 19 },
    { code: 'KeyP', qwerty: 'p', jamo: 'ㅔ', shiftJamo: 'ㅖ', row: 0, hand: 'right', finger: 'R-pinky',  kind: 'vowel',     stage: 3, unlockOrder: 20 },
  ],
  // Row 1 (Home Row): A S D F G H J K L
  [
    { code: 'KeyA', qwerty: 'a', jamo: 'ㅁ', row: 1, hand: 'left',  finger: 'L-pinky',  kind: 'consonant', stage: 1, unlockOrder: 1 },
    { code: 'KeyS', qwerty: 's', jamo: 'ㄴ', row: 1, hand: 'left',  finger: 'L-ring',   kind: 'consonant', stage: 1, unlockOrder: 2 },
    { code: 'KeyD', qwerty: 'd', jamo: 'ㅇ', row: 1, hand: 'left',  finger: 'L-middle', kind: 'consonant', stage: 1, unlockOrder: 3 },
    { code: 'KeyF', qwerty: 'f', jamo: 'ㄹ', row: 1, hand: 'left',  finger: 'L-index',  kind: 'consonant', stage: 1, unlockOrder: 4, homeBump: true },
    { code: 'KeyG', qwerty: 'g', jamo: 'ㅎ', row: 1, hand: 'left',  finger: 'L-index',  kind: 'consonant', stage: 1, unlockOrder: 5 },
    { code: 'KeyH', qwerty: 'h', jamo: 'ㅗ', row: 1, hand: 'right', finger: 'R-index',  kind: 'vowel',     stage: 1, unlockOrder: 6 },
    { code: 'KeyJ', qwerty: 'j', jamo: 'ㅓ', row: 1, hand: 'right', finger: 'R-index',  kind: 'vowel',     stage: 1, unlockOrder: 7, homeBump: true },
    { code: 'KeyK', qwerty: 'k', jamo: 'ㅏ', row: 1, hand: 'right', finger: 'R-middle', kind: 'vowel',     stage: 1, unlockOrder: 8 },
    { code: 'KeyL', qwerty: 'l', jamo: 'ㅣ', row: 1, hand: 'right', finger: 'R-ring',   kind: 'vowel',     stage: 1, unlockOrder: 9 },
  ],
  // Row 2: Z X C V B N M
  [
    { code: 'KeyZ', qwerty: 'z', jamo: 'ㅋ', row: 2, hand: 'left',  finger: 'L-pinky',  kind: 'consonant', stage: 4, unlockOrder: 24 },
    { code: 'KeyX', qwerty: 'x', jamo: 'ㅌ', row: 2, hand: 'left',  finger: 'L-ring',   kind: 'consonant', stage: 4, unlockOrder: 25 },
    { code: 'KeyC', qwerty: 'c', jamo: 'ㅊ', row: 2, hand: 'left',  finger: 'L-middle', kind: 'consonant', stage: 4, unlockOrder: 23 },
    { code: 'KeyV', qwerty: 'v', jamo: 'ㅍ', row: 2, hand: 'left',  finger: 'L-index',  kind: 'consonant', stage: 4, unlockOrder: 26 },
    { code: 'KeyB', qwerty: 'b', jamo: 'ㅠ', row: 2, hand: 'left',  finger: 'L-index',  kind: 'vowel',     stage: 3, unlockOrder: 22 },
    { code: 'KeyN', qwerty: 'n', jamo: 'ㅜ', row: 2, hand: 'right', finger: 'R-index',  kind: 'vowel',     stage: 3, unlockOrder: 16 },
    { code: 'KeyM', qwerty: 'm', jamo: 'ㅡ', row: 2, hand: 'right', finger: 'R-index',  kind: 'vowel',     stage: 3, unlockOrder: 15 },
  ],
];

export const ALL_KEYS: KeySpec[] = KEYBOARD_ROWS.flat();

export const KEY_BY_CODE: Record<string, KeySpec> = Object.fromEntries(
  ALL_KEYS.map((k) => [k.code, k])
);

export interface JamoKeyMapping {
  jamo: string;
  code: string;
  qwerty: string;
  shift: boolean;
  finger: FingerId;
  hand: Hand;
  kind: JamoKind;
  stage: 1 | 2 | 3 | 4 | 5;
}

export const JAMO_TO_KEY: Record<string, JamoKeyMapping> = {};

for (const key of ALL_KEYS) {
  JAMO_TO_KEY[key.jamo] = {
    jamo: key.jamo,
    code: key.code,
    qwerty: key.qwerty,
    shift: false,
    finger: key.finger,
    hand: key.hand,
    kind: key.kind,
    stage: key.stage,
  };
  if (key.shiftJamo) {
    JAMO_TO_KEY[key.shiftJamo] = {
      jamo: key.shiftJamo,
      code: key.code,
      qwerty: key.qwerty.toUpperCase(),
      shift: true,
      finger: key.finger,
      hand: key.hand,
      kind: key.kind,
      stage: 5,
    };
  }
}

export const ALL_DIRECT_JAMOS: string[] = Object.keys(JAMO_TO_KEY);

export interface StageDefinition {
  id: 1 | 2 | 3 | 4 | 5;
  title: string;
  shortTitle: string;
  subtitle: string;
  newJamos: string[];
  mnemonic: string;
}

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    title: '阶段 1 · 基准行核心',
    shortTitle: '基准行 (9键)',
    subtitle: '保持英文标准手位 ASDF / JKL;（食指放 F/J，内伸按 G/H），即可拼出 40+ 真实韩语词',
    newJamos: ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
    mnemonic: '手位同英文 ASDF / JKL;（食指按 F/G 与 J/H）：左 ASDFG = ㅁㄴㅇㄹㅎ；右 HJKL = ㅗㅓㅏㅣ（上ㅗ左ㅓ右ㅏ竖ㅣ）',
  },
  {
    id: 2,
    title: '阶段 2 · 高频辅音上排',
    shortTitle: '高频辅音 (+5键)',
    subtitle: '加入左手上排 ㅂ ㅈ ㄷ ㄱ ㅅ，瞬间解锁日常核心词汇',
    newJamos: ['ㄱ', 'ㅅ', 'ㄷ', 'ㅂ', 'ㅈ'],
    mnemonic: '左手上排 QWERT = ㅂ ㅈ ㄷ ㄱ ㅅ（这 5 个键按住 Shift 就是全部 5 个紧音！）',
  },
  {
    id: 3,
    title: '阶段 3 · 全部基础元音',
    shortTitle: '全元音 (+8键)',
    subtitle: '右手上排 YUIOP 与下排 BNM，24 个基础字母全解锁',
    newJamos: ['ㅡ', 'ㅜ', 'ㅕ', 'ㅛ', 'ㅐ', 'ㅔ', 'ㅑ', 'ㅠ'],
    mnemonic: '每组元音纵向成对：ㅗ(H)上是ㅛ(Y)、ㅓ(J)上是ㅕ(U)、ㅏ(K)上是ㅑ(I)；ㅜ(N)左是ㅠ(B)右是ㅡ(M)',
  },
  {
    id: 4,
    title: '阶段 4 · 送气辅音下排',
    shortTitle: '送气辅音 (+4键)',
    subtitle: '左手下排 ZXCV = ㅋ ㅌ ㅊ ㅍ，全部 26 个物理键位掌握完毕',
    newJamos: ['ㅊ', 'ㅋ', 'ㅌ', 'ㅍ'],
    mnemonic: '左手下排 ZXCV 全是送气音：ㅋ(Z) ㅌ(X) ㅊ(C) ㅍ(V)',
  },
  {
    id: 5,
    title: '阶段 5 · Shift 紧音与双元音',
    shortTitle: 'Shift 紧音 (+7)',
    subtitle: '按住异侧 Shift 输入 ㅃ ㅉ ㄸ ㄲ ㅆ 与 ㅒ ㅖ，实现完整韩语盲打',
    newJamos: ['ㅆ', 'ㄲ', 'ㅃ', 'ㄸ', 'ㅉ', 'ㅖ', 'ㅒ'],
    mnemonic: '只有上排 7 个键有 Shift 变体：左 QWERT → ㅃㅉㄸㄲㅆ，右 OP → ㅒㅖ',
  },
];

export function getJamosForStage(maxStage: 1 | 2 | 3 | 4 | 5): Set<string> {
  const set = new Set<string>();
  for (const s of STAGES) {
    if (s.id <= maxStage) {
      for (const j of s.newJamos) set.add(j);
    }
  }
  return set;
}

/**
 * Physical key mapping for punctuation and digits so sentences work smoothly
 * without relying on OS IME state.
 */
export interface NonHangulKeySpec {
  char: string;
  code: string;
  shift: boolean;
  qwerty: string;
  finger: FingerId;
}

export const NON_HANGUL_MAP: Record<string, NonHangulKeySpec> = {
  ' ': { char: ' ', code: 'Space', shift: false, qwerty: 'Space', finger: 'thumb' },
  '.': { char: '.', code: 'Period', shift: false, qwerty: '.', finger: 'R-ring' },
  ',': { char: ',', code: 'Comma', shift: false, qwerty: ',', finger: 'R-middle' },
  '?': { char: '?', code: 'Slash', shift: true, qwerty: '?', finger: 'R-pinky' },
  '!': { char: '!', code: 'Digit1', shift: true, qwerty: '!', finger: 'L-pinky' },
  '~': { char: '~', code: 'Backquote', shift: true, qwerty: '~', finger: 'L-pinky' },
  '-': { char: '-', code: 'Minus', shift: false, qwerty: '-', finger: 'R-pinky' },
  ':': { char: ':', code: 'Semicolon', shift: true, qwerty: ':', finger: 'R-pinky' },
  "'": { char: "'", code: 'Quote', shift: false, qwerty: "'", finger: 'R-pinky' },
  '0': { char: '0', code: 'Digit0', shift: false, qwerty: '0', finger: 'R-pinky' },
  '1': { char: '1', code: 'Digit1', shift: false, qwerty: '1', finger: 'L-pinky' },
  '2': { char: '2', code: 'Digit2', shift: false, qwerty: '2', finger: 'L-ring' },
  '3': { char: '3', code: 'Digit3', shift: false, qwerty: '3', finger: 'L-middle' },
  '4': { char: '4', code: 'Digit4', shift: false, qwerty: '4', finger: 'L-index' },
  '5': { char: '5', code: 'Digit5', shift: false, qwerty: '5', finger: 'L-index' },
  '6': { char: '6', code: 'Digit6', shift: false, qwerty: '6', finger: 'R-index' },
  '7': { char: '7', code: 'Digit7', shift: false, qwerty: '7', finger: 'R-index' },
  '8': { char: '8', code: 'Digit8', shift: false, qwerty: '8', finger: 'R-middle' },
  '9': { char: '9', code: 'Digit9', shift: false, qwerty: '9', finger: 'R-ring' },
};

/**
 * Resolve a physical KeyboardEvent into either a Korean 2-Beolsik Jamo or a literal character.
 * Uses KeyboardEvent.code so it works identically regardless of OS IME (EN / ZH / KO).
 */
export function resolvePhysicalKey(
  code: string,
  shiftKey: boolean,
  fallbackKey?: string
): { symbol: string; isJamo: boolean; keySpec?: KeySpec } | null {
  const keySpec = KEY_BY_CODE[code];
  if (keySpec) {
    // Authentic KS 2-Beolsik behavior: Shift only switches keys that actually have a shiftJamo.
    // Pressing Shift+K right after Shift+Q still produces ㅏ without penalizing fast rollovers!
    const symbol = shiftKey && keySpec.shiftJamo ? keySpec.shiftJamo : keySpec.jamo;
    return { symbol, isJamo: true, keySpec };
  }

  for (const spec of Object.values(NON_HANGUL_MAP)) {
    if (spec.code === code && spec.shift === shiftKey) {
      return { symbol: spec.char, isJamo: false };
    }
  }

  if (fallbackKey && fallbackKey.length === 1) {
    return { symbol: fallbackKey, isJamo: false };
  }
  return null;
}
