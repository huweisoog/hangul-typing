import { describe, expect, it } from 'vitest';
import {
  ALL_DIRECT_JAMOS,
  ALL_KEYS,
  getJamosForStage,
  JAMO_TO_KEY,
  resolvePhysicalKey,
} from './keymap';
import {
  composePartialSyllable,
  decomposeChar,
  decomposeText,
  extractRequiredJamos,
} from './hangul';
import {
  computeJamoMastery,
  computeRecommendedStage,
  JamoStatsMap,
  selectAdaptiveWords,
} from './adaptive';
import {
  parseCustomBilingualText,
  recordJamoHit,
  recordJamoMiss,
} from '../services/storage';
import { CURRICULUM_WORDS } from '../data/curriculum';
import { VOCAB_DECKS } from '../data/decks';
import { SENTENCE_PACKS } from '../data/sentences';

describe('2-Beolsik Keymap & Hangul Engine', () => {
  it('defines all 26 physical keys and 33 direct Jamo mappings', () => {
    expect(ALL_KEYS).toHaveLength(26);
    expect(ALL_DIRECT_JAMOS).toHaveLength(33);
    expect(JAMO_TO_KEY['ㄱ'].code).toBe('KeyR');
    expect(JAMO_TO_KEY['ㄲ']).toMatchObject({ code: 'KeyR', shift: true });
    expect(JAMO_TO_KEY['ㅏ']).toMatchObject({ code: 'KeyK', shift: false });
    expect(JAMO_TO_KEY['ㅖ']).toMatchObject({ code: 'KeyP', shift: true });
  });

  it('handles authentic 2-Beolsik Shift rollover behavior', () => {
    // Keys with shift variants respond to Shift
    expect(resolvePhysicalKey('KeyQ', false)?.symbol).toBe('ㅂ');
    expect(resolvePhysicalKey('KeyQ', true)?.symbol).toBe('ㅃ');
    expect(resolvePhysicalKey('KeyO', true)?.symbol).toBe('ㅒ');

    // Keys without shift variants still produce their base Jamo even if Shift is held slightly late
    expect(resolvePhysicalKey('KeyK', true)?.symbol).toBe('ㅏ');
    expect(resolvePhysicalKey('KeyS', true)?.symbol).toBe('ㄴ');
  });

  it('decomposes and live-composes simple, compound-vowel, double-batchim, and tense syllables', () => {
    // 한 -> ㅎ ㅏ ㄴ (g k s)
    const han = decomposeChar('한');
    expect(han.strokes.map((s) => s.symbol)).toEqual(['ㅎ', 'ㅏ', 'ㄴ']);
    expect(han.strokes.map((s) => s.qwerty)).toEqual(['g', 'k', 's']);
    expect(composePartialSyllable(han.strokes.slice(0, 1))).toBe('ㅎ');
    expect(composePartialSyllable(han.strokes.slice(0, 2))).toBe('하');
    expect(composePartialSyllable(han.strokes)).toBe('한');

    // 괜 -> ㄱ ㅗ ㅐ ㄴ (r h o s)
    const gwaen = decomposeChar('괜');
    expect(gwaen.strokes.map((s) => s.symbol)).toEqual(['ㄱ', 'ㅗ', 'ㅐ', 'ㄴ']);
    expect(composePartialSyllable(gwaen.strokes.slice(0, 2))).toBe('고');
    expect(composePartialSyllable(gwaen.strokes.slice(0, 3))).toBe('괘');
    expect(composePartialSyllable(gwaen.strokes)).toBe('괜');

    // 닭 -> ㄷ ㅏ ㄹ ㄱ (e k f r)
    const dak = decomposeChar('닭');
    expect(dak.strokes.map((s) => s.symbol)).toEqual(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ']);
    expect(composePartialSyllable(dak.strokes.slice(0, 3))).toBe('달');
    expect(composePartialSyllable(dak.strokes)).toBe('닭');

    // 떡 -> ㄸ ㅓ ㄱ (E j r)
    const tteok = decomposeChar('떡');
    expect(tteok.strokes.map((s) => s.symbol)).toEqual(['ㄸ', 'ㅓ', 'ㄱ']);
    expect(tteok.strokes[0].shift).toBe(true);
    expect(composePartialSyllable(tteok.strokes)).toBe('떡');

    // 있 -> ㅇ ㅣ ㅆ (d l T)
    const it = decomposeChar('있');
    expect(it.strokes.map((s) => s.symbol)).toEqual(['ㅇ', 'ㅣ', 'ㅆ']);
    expect(it.strokes[2].shift).toBe(true);
    expect(composePartialSyllable(it.strokes)).toBe('있');
  });

  it('strictly validates every CURRICULUM_WORDS entry against its declared unlock stage', () => {
    const seen = new Set<string>();
    const violations: string[] = [];

    for (const item of CURRICULUM_WORDS) {
      if (seen.has(item.ko)) {
        violations.push(`Duplicate word: ${item.ko}`);
      }
      seen.add(item.ko);

      const stage = item.stage ?? 5;
      const allowed = getJamosForStage(stage);
      const req = extractRequiredJamos(item.ko);
      const invalid = req.filter((j) => !allowed.has(j));
      if (invalid.length > 0) {
        violations.push(`${item.ko} (stage ${stage}) contains locked Jamos: ${invalid.join(', ')}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it('selects adaptive stage-1 drills containing only Home Row Jamos', () => {
    const stage1Allowed = getJamosForStage(1);
    const words = selectAdaptiveWords(CURRICULUM_WORDS, 1, {}, 12);
    expect(words.length).toBe(12);
    for (const w of words) {
      const req = extractRequiredJamos(w.ko);
      expect(req.every((j) => stage1Allowed.has(j))).toBe(true);
    }
  });

  it('decomposes all vocab decks and bilingual sentences cleanly without errors', () => {
    for (const deck of VOCAB_DECKS) {
      expect(deck.items.length).toBeGreaterThanOrEqual(15);
      for (const item of deck.items) {
        const plans = decomposeText(item.ko);
        expect(plans.length).toBe(Array.from(item.ko).length);
      }
    }

    for (const pack of SENTENCE_PACKS) {
      expect(pack.sentences.length).toBeGreaterThanOrEqual(7);
      for (const s of pack.sentences) {
        const plans = decomposeText(s.ko);
        expect(plans.length).toBe(Array.from(s.ko).length);
      }
    }
  });

  it('tracks per-Jamo mastery, errors, and unlocks Stage 2 automatically once Home Row is mastered', () => {
    let stats: JamoStatsMap = {};
    const stage1 = Array.from(getJamosForStage(1));

    // Before practice, recommended stage is 1
    expect(computeRecommendedStage(stats)).toBe(1);

    // Simulate 10 fast, accurate hits on every Stage 1 key
    for (const j of stage1) {
      for (let i = 0; i < 10; i++) {
        stats = recordJamoHit(stats, j, 260);
      }
      expect(computeJamoMastery(stats[j])).toBeGreaterThanOrEqual(78);
    }

    // Should now recommend Stage 2!
    expect(computeRecommendedStage(stats)).toBe(2);

    // Record a confusion miss and verify tracking
    stats = recordJamoMiss(stats, 'ㄴ', 'ㅇ');
    expect(stats['ㄴ'].misses).toBe(1);
    expect(stats['ㄴ'].confusedWith['ㅇ']).toBe(1);
  });

  it('parses custom bilingual text in multiple separator formats', () => {
    const parsed = parseCustomBilingualText(
      '안녕하세요 | 你好\n감사합니다 :: 谢谢\n커피\t咖啡\n사랑해'
    );
    expect(parsed.map((p) => [p.ko, p.zh])).toEqual([
      ['안녕하세요', '你好'],
      ['감사합니다', '谢谢'],
      ['커피', '咖啡'],
      ['사랑해', ''],
    ]);
  });
});
