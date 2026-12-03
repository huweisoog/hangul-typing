import { ALL_DIRECT_JAMOS, getJamosForStage, STAGES } from './keymap';
import { extractRequiredJamos } from './hangul';

export interface JamoStats {
  attempts: number;
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencySamples: number;
  confusedWith: Record<string, number>;
  lastPracticedAt: number;
}

export type JamoStatsMap = Record<string, JamoStats>;

export interface VocabItem {
  ko: string;
  zh: string;
  romaja?: string;
  pos?: string;
  stage?: 1 | 2 | 3 | 4 | 5;
}

export function createEmptyJamoStats(): JamoStats {
  return {
    attempts: 0,
    hits: 0,
    misses: 0,
    totalLatencyMs: 0,
    latencySamples: 0,
    confusedWith: {},
    lastPracticedAt: 0,
  };
}

/**
 * Computes a 0..100 mastery score for a single Jamo based on:
 * - Accuracy (weight 50%)
 * - Speed toward a target latency of 320ms/stroke (weight 35%)
 * - Sample confidence (ramps to full credit at 12+ attempts, weight 15%)
 */
export function computeJamoMastery(stat?: JamoStats): number {
  if (!stat || stat.attempts === 0) return 0;

  const accuracy = stat.hits / stat.attempts; // 0..1
  const avgMs =
    stat.latencySamples > 0 ? stat.totalLatencyMs / stat.latencySamples : 900;
  // 280ms -> 1.0, 1200ms -> 0.0
  const speedScore = Math.max(0, Math.min(1, (1200 - avgMs) / (1200 - 280)));
  const confidence = Math.min(1, stat.attempts / 12);

  const raw = (accuracy * 0.55 + speedScore * 0.35 + 0.1) * confidence * 100;
  return Math.round(Math.max(0, Math.min(100, raw)));
}

export function getMasteryTier(
  mastery: number,
  attempts: number
): 'unseen' | 'learning' | 'familiar' | 'mastered' {
  if (attempts === 0) return 'unseen';
  if (mastery >= 78 && attempts >= 8) return 'mastered';
  if (mastery >= 50) return 'familiar';
  return 'learning';
}

/**
 * Checks whether all Jamos in a stage have reached sufficient mastery to unlock the next stage.
 */
export function computeRecommendedStage(stats: JamoStatsMap): 1 | 2 | 3 | 4 | 5 {
  let unlocked: 1 | 2 | 3 | 4 | 5 = 1;
  for (const stage of STAGES) {
    if (stage.id === 5) break;
    const jamos = stage.newJamos;
    const masteredCount = jamos.filter((j) => {
      const s = stats[j];
      return s && s.attempts >= 6 && computeJamoMastery(s) >= 62;
    }).length;
    if (masteredCount >= Math.ceil(jamos.length * 0.78)) {
      unlocked = (stage.id + 1) as 1 | 2 | 3 | 4 | 5;
    } else {
      break;
    }
  }
  return unlocked;
}

export interface WeakKeyInfo {
  jamo: string;
  mastery: number;
  accuracy: number;
  avgMs: number;
  attempts: number;
  misses: number;
  topConfusion?: { typed: string; count: number };
}

export function getWeakestJamos(
  stats: JamoStatsMap,
  allowedJamos?: Set<string>,
  limit = 6
): WeakKeyInfo[] {
  const candidates = (allowedJamos ? Array.from(allowedJamos) : ALL_DIRECT_JAMOS)
    .map((jamo) => {
      const s = stats[jamo] ?? createEmptyJamoStats();
      const mastery = computeJamoMastery(s);
      const accuracy = s.attempts > 0 ? Math.round((s.hits / s.attempts) * 100) : 0;
      const avgMs =
        s.latencySamples > 0 ? Math.round(s.totalLatencyMs / s.latencySamples) : 0;
      let topConfusion: { typed: string; count: number } | undefined;
      for (const [typed, count] of Object.entries(s.confusedWith)) {
        if (!topConfusion || count > topConfusion.count) {
          topConfusion = { typed, count };
        }
      }
      return {
        jamo,
        mastery,
        accuracy,
        avgMs,
        attempts: s.attempts,
        misses: s.misses,
        topConfusion,
      };
    })
    .filter((k) => k.attempts > 0 || allowedJamos?.has(k.jamo));

  candidates.sort((a, b) => {
    // Prioritize attempted weak keys, then unseen unlocked keys
    if (a.mastery !== b.mastery) return a.mastery - b.mastery;
    return b.misses - a.misses;
  });

  return candidates.slice(0, limit);
}

/**
 * Selects a balanced drill batch of words strictly within the unlocked stage,
 * dynamically weighted toward words containing the user's weakest or newly unlocked Jamo.
 */
export function selectAdaptiveWords(
  pool: VocabItem[],
  maxStage: 1 | 2 | 3 | 4 | 5,
  stats: JamoStatsMap,
  count = 10,
  focusJamos?: string[]
): VocabItem[] {
  const allowed = getJamosForStage(maxStage);
  const stageDef = STAGES.find((s) => s.id === maxStage)!;
  const stageNewSet = new Set(stageDef.newJamos);
  const focusSet = focusJamos && focusJamos.length > 0 ? new Set(focusJamos) : null;

  const eligible = pool.filter((item) => {
    const req = extractRequiredJamos(item.ko);
    return req.length > 0 && req.every((j) => allowed.has(j));
  });

  if (eligible.length === 0) return [];

  const scored = eligible.map((item) => {
    const req = extractRequiredJamos(item.ko);
    let weight = 1;
    let containsNewStageKey = false;
    let containsFocusKey = false;

    for (const j of req) {
      const m = computeJamoMastery(stats[j]);
      // Lower mastery -> higher weight
      weight += (105 - m) / 30;
      if (stageNewSet.has(j)) containsNewStageKey = true;
      if (focusSet?.has(j)) containsFocusKey = true;
    }

    if (focusSet) {
      weight *= containsFocusKey ? 5.5 : 0.4;
    } else if (maxStage > 1 && containsNewStageKey) {
      // Strongly emphasize newly introduced stage keys so the user drills them right away!
      weight *= 2.8;
    }

    // Add gentle randomness so rounds feel fresh
    weight *= 0.7 + Math.random() * 0.6;

    return { item, weight };
  });

  const picked: VocabItem[] = [];
  const used = new Set<string>();
  const available = [...scored];

  while (picked.length < count && available.length > 0) {
    const totalW = available.reduce((acc, s) => acc + s.weight, 0);
    let r = Math.random() * totalW;
    let chosenIdx = 0;
    for (let i = 0; i < available.length; i++) {
      r -= available[i].weight;
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    const chosen = available.splice(chosenIdx, 1)[0].item;
    if (!used.has(chosen.ko)) {
      used.add(chosen.ko);
      picked.push(chosen);
    }
  }

  return picked;
}
