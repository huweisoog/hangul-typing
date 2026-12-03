import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CharPlan,
  composePartialSyllable,
  decomposeText,
} from '../engine/hangul';
import {
  getJamosForStage,
  JAMO_TO_KEY,
  KEY_BY_CODE,
  resolvePhysicalKey,
  STAGES,
} from '../engine/keymap';
import {
  computeJamoMastery,
  computeRecommendedStage,
  getWeakestJamos,
  JamoStatsMap,
  selectAdaptiveWords,
  VocabItem,
} from '../engine/adaptive';
import { CURRICULUM_WORDS } from '../data/curriculum';
import { VOCAB_DECKS } from '../data/decks';
import { SENTENCE_PACKS, SentenceItem } from '../data/sentences';
import {
  CustomEntry,
  SessionRecord,
  UserSettings,
} from '../services/storage';
import { playCompleteChime, playErrorSound, playKeySound } from '../services/sound';
import {
  getKoreanVoices,
  isSpeechSupported,
  KoreanVoiceOption,
  speakKorean,
  subscribeVoicesChanged,
} from '../services/speech';
import { JamoGuideBar } from './JamoGuideBar';
import { VirtualKeyboard } from './VirtualKeyboard';

export type PracticeMode = 'adaptive' | 'deck' | 'sentence' | 'weak' | 'custom';

export interface PracticeLaunchConfig {
  mode: PracticeMode;
  deckId?: string;
  sentencePackId?: string;
  focusJamos?: string[];
  nonce: number;
}

interface PracticeViewProps {
  settings: UserSettings;
  jamoStats: JamoStatsMap;
  customEntries: CustomEntry[];
  launchConfig: PracticeLaunchConfig;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onRecordHit: (jamo: string, latencyMs: number) => void;
  onRecordMiss: (expectedJamo: string, typedSymbol: string) => void;
  onCompleteSession: (record: SessionRecord) => void;
  onGoStats: () => void;
  onGoLibrary: () => void;
}

interface WordSpan {
  item: VocabItem;
  startIdx: number;
  endIdx: number; // exclusive
}

interface RoundSummary {
  cpm: number;
  wpm: number;
  accuracy: number;
  durationSec: number;
  strokes: number;
  errors: number;
  weakThisRound: { jamo: string; misses: number }[];
  practicedItems: { ko: string; zh: string }[];
  unlockedStage?: 1 | 2 | 3 | 4 | 5;
}

function shuffleSlice<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  settings,
  jamoStats,
  customEntries,
  launchConfig,
  onUpdateSettings,
  onRecordHit,
  onRecordMiss,
  onCompleteSession,
  onGoStats,
  onGoLibrary,
}) => {
  const [mode, setMode] = useState<PracticeMode>(launchConfig.mode);
  const [deckId, setDeckId] = useState<string>(launchConfig.deckId ?? VOCAB_DECKS[0].id);
  const [sentencePackId, setSentencePackId] = useState<string>(
    launchConfig.sentencePackId ?? SENTENCE_PACKS[0].id
  );
  const [focusJamos, setFocusJamos] = useState<string[]>(launchConfig.focusJamos ?? []);
  const [sentenceOffset, setSentenceOffset] = useState(0);

  // Active round content
  const [wordBatch, setWordBatch] = useState<VocabItem[]>([]);
  const [sentenceBatch, setSentenceBatch] = useState<SentenceItem[]>([]);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(0);

  // Cursor state inside current decomposed character array
  const [charIdx, setCharIdx] = useState(0);
  const [strokeIdx, setStrokeIdx] = useState(0);

  // Live metrics & feedback
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [correctStrokes, setCorrectStrokes] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundMisses, setRoundMisses] = useState<Record<string, number>>({});
  const [elapsedTick, setElapsedTick] = useState(0);

  // Visual key feedback
  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [hitCode, setHitCode] = useState<string | null>(null);
  const [lastErrorInfo, setLastErrorInfo] = useState<string | null>(null);
  const [hesitating, setHesitating] = useState(false);

  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [voiceOptions, setVoiceOptions] = useState<KoreanVoiceOption[]>(() =>
    getKoreanVoices()
  );

  useEffect(() => {
    const refresh = () => setVoiceOptions(getKoreanVoices());
    refresh();
    return subscribeVoicesChanged(refresh);
  }, []);

  const lastStrokeAtRef = useRef<number>(0);
  const jamoStatsRef = useRef(jamoStats);
  jamoStatsRef.current = jamoStats;

  // Sync external launch config (e.g. clicked "Start" from Library or Stats)
  useEffect(() => {
    setMode(launchConfig.mode);
    if (launchConfig.deckId) setDeckId(launchConfig.deckId);
    if (launchConfig.sentencePackId) {
      setSentencePackId(launchConfig.sentencePackId);
      setSentenceOffset(0);
    }
    setFocusJamos(launchConfig.focusJamos ?? []);
  }, [launchConfig]);

  const isSentenceLayout = useMemo(() => {
    if (mode === 'sentence') return true;
    if (mode === 'custom') {
      return customEntries.some((e) => e.ko.length > 10 || e.ko.includes(' '));
    }
    return false;
  }, [mode, customEntries]);

  const resetRoundMetrics = useCallback(() => {
    setCharIdx(0);
    setStrokeIdx(0);
    setStartedAt(null);
    setCorrectStrokes(0);
    setErrorCount(0);
    setStreak(0);
    setRoundMisses({});
    setElapsedTick(0);
    setErrorCode(null);
    setHitCode(null);
    setLastErrorInfo(null);
    setHesitating(false);
    setSummary(null);
    lastStrokeAtRef.current = 0;
  }, []);

  const buildNewRound = useCallback(
    (
      targetMode: PracticeMode,
      targetStage: 1 | 2 | 3 | 4 | 5,
      targetDeckId: string,
      targetPackId: string,
      targetFocus: string[],
      nextSentOffset = 0
    ) => {
      resetRoundMetrics();
      setActiveSentenceIdx(0);

      if (targetMode === 'adaptive') {
        const words = selectAdaptiveWords(
          CURRICULUM_WORDS,
          targetStage,
          jamoStatsRef.current,
          10
        );
        setWordBatch(words);
        setSentenceBatch([]);
      } else if (targetMode === 'weak') {
        const weakList =
          targetFocus.length > 0
            ? targetFocus
            : getWeakestJamos(jamoStatsRef.current, undefined, 5).map((w) => w.jamo);
        const allPool: VocabItem[] = [
          ...CURRICULUM_WORDS,
          ...VOCAB_DECKS.flatMap((d) => d.items),
        ];
        // Deduplicate by ko
        const dedup = Array.from(new Map(allPool.map((x) => [x.ko, x])).values());
        const words = selectAdaptiveWords(dedup, 5, jamoStatsRef.current, 10, weakList);
        setWordBatch(words);
        setSentenceBatch([]);
      } else if (targetMode === 'deck') {
        const deck = VOCAB_DECKS.find((d) => d.id === targetDeckId) ?? VOCAB_DECKS[0];
        setWordBatch(shuffleSlice(deck.items, 10));
        setSentenceBatch([]);
      } else if (targetMode === 'sentence') {
        const pack =
          SENTENCE_PACKS.find((p) => p.id === targetPackId) ?? SENTENCE_PACKS[0];
        const batchSize = Math.min(4, pack.sentences.length);
        const items: SentenceItem[] = [];
        for (let i = 0; i < batchSize; i++) {
          items.push(pack.sentences[(nextSentOffset + i) % pack.sentences.length]);
        }
        setSentenceBatch(items);
        setWordBatch([]);
      } else if (targetMode === 'custom') {
        const valid = customEntries.filter((e) => e.ko.trim().length > 0);
        if (valid.some((e) => e.ko.length > 10 || e.ko.includes(' '))) {
          setSentenceBatch(
            valid.map((e) => ({ id: e.id, ko: e.ko.trim(), zh: e.zh.trim() }))
          );
          setWordBatch([]);
        } else {
          setWordBatch(valid.map((e) => ({ ko: e.ko.trim(), zh: e.zh.trim() })));
          setSentenceBatch([]);
        }
      }
    },
    [customEntries, resetRoundMetrics]
  );

  // Build round whenever mode / stage / deck / pack / launch changes
  useEffect(() => {
    buildNewRound(
      mode,
      settings.selectedStage,
      deckId,
      sentencePackId,
      focusJamos,
      sentenceOffset
    );
  }, [
    mode,
    settings.selectedStage,
    deckId,
    sentencePackId,
    focusJamos,
    launchConfig.nonce,
    buildNewRound,
    sentenceOffset,
  ]);

  // Construct active text & CharPlans
  const { plans, wordSpans, activeSentence } = useMemo(() => {
    if (isSentenceLayout) {
      const sent = sentenceBatch[activeSentenceIdx] ?? null;
      return {
        plans: sent ? decomposeText(sent.ko) : ([] as CharPlan[]),
        wordSpans: [] as WordSpan[],
        activeSentence: sent,
      };
    }

    const spans: WordSpan[] = [];
    const allPlans: CharPlan[] = [];
    wordBatch.forEach((item, idx) => {
      const start = allPlans.length;
      const itemPlans = decomposeText(item.ko);
      allPlans.push(...itemPlans);
      const end = allPlans.length;
      spans.push({ item, startIdx: start, endIdx: end });
      if (idx < wordBatch.length - 1) {
        allPlans.push(...decomposeText(' '));
      }
    });

    return {
      plans: allPlans,
      wordSpans: spans,
      activeSentence: null as SentenceItem | null,
    };
  }, [isSentenceLayout, sentenceBatch, activeSentenceIdx, wordBatch]);

  const currentPlan = plans[charIdx] ?? null;
  const currentStroke = currentPlan ? currentPlan.strokes[strokeIdx] ?? null : null;

  // Live timer tick
  useEffect(() => {
    if (!startedAt || summary) return;
    const id = window.setInterval(() => setElapsedTick((t) => t + 1), 400);
    return () => window.clearInterval(id);
  }, [startedAt, summary]);

  // Hesitation detector (for L3 semi-blind gentle reveal after 1.5s)
  useEffect(() => {
    if (summary || !currentStroke) {
      setHesitating(false);
      return;
    }
    setHesitating(false);
    const id = window.setTimeout(() => setHesitating(true), 1500);
    return () => window.clearTimeout(id);
  }, [charIdx, strokeIdx, activeSentenceIdx, summary, currentStroke]);

  // Active word lookup for TTS
  const activeWordSpan = useMemo(() => {
    return wordSpans.find((s) => charIdx >= s.startIdx && charIdx < s.endIdx) ?? null;
  }, [wordSpans, charIdx]);

  const speakWithPref = useCallback(
    (text: string) => {
      speakKorean(text, { voiceName: settings.voiceName || undefined });
    },
    [settings.voiceName]
  );

  const speakCurrent = useCallback(() => {
    if (activeSentence) {
      speakWithPref(activeSentence.ko);
    } else if (activeWordSpan) {
      speakWithPref(activeWordSpan.item.ko);
    }
  }, [activeSentence, activeWordSpan, speakWithPref]);

  const finishRound = useCallback(
    (finalStrokes: number, finalErrors: number, finalMisses: Record<string, number>) => {
      const now = Date.now();
      const durationSec = Math.max(1, (now - (startedAt ?? now - 1000)) / 1000);
      const cpm = Math.round((finalStrokes / durationSec) * 60);
      const wpm = Math.round(cpm / 5);
      const total = finalStrokes + finalErrors;
      const accuracy = total > 0 ? Math.round((finalStrokes / total) * 100) : 100;

      playCompleteChime(settings.sound);

      const weakThisRound = Object.entries(finalMisses)
        .map(([jamo, misses]) => ({ jamo, misses }))
        .sort((a, b) => b.misses - a.misses)
        .slice(0, 6);

      const practicedItems = isSentenceLayout
        ? sentenceBatch.map((s) => ({ ko: s.ko, zh: s.zh }))
        : wordBatch.map((w) => ({ ko: w.ko, zh: w.zh }));

      // Check if adaptive mode unlocked a higher stage
      let unlockedStage: 1 | 2 | 3 | 4 | 5 | undefined;
      if (mode === 'adaptive' && settings.autoUnlockStage && settings.selectedStage < 5) {
        const rec = computeRecommendedStage(jamoStatsRef.current);
        if (rec > settings.selectedStage) {
          unlockedStage = rec;
        }
      }

      const modeLabel =
        mode === 'adaptive'
          ? `阶段 ${settings.selectedStage} · ${STAGES[settings.selectedStage - 1].shortTitle}`
          : mode === 'deck'
          ? VOCAB_DECKS.find((d) => d.id === deckId)?.title ?? '词库练习'
          : mode === 'sentence'
          ? SENTENCE_PACKS.find((p) => p.id === sentencePackId)?.title ?? '双语句子'
          : mode === 'weak'
          ? '弱键专项强化'
          : '自定义韩中文本';

      onCompleteSession({
        id: `sess-${now}`,
        timestamp: now,
        mode,
        label: modeLabel,
        cpm,
        wpm,
        accuracy,
        durationSec: Math.round(durationSec),
        strokes: finalStrokes,
        errors: finalErrors,
      });

      setSummary({
        cpm,
        wpm,
        accuracy,
        durationSec: Math.round(durationSec),
        strokes: finalStrokes,
        errors: finalErrors,
        weakThisRound,
        practicedItems,
        unlockedStage,
      });
    },
    [
      startedAt,
      settings.sound,
      settings.autoUnlockStage,
      settings.selectedStage,
      isSentenceLayout,
      sentenceBatch,
      wordBatch,
      mode,
      deckId,
      sentencePackId,
      onCompleteSession,
    ]
  );

  const handleNextRound = useCallback(() => {
    if (mode === 'sentence') {
      const pack =
        SENTENCE_PACKS.find((p) => p.id === sentencePackId) ?? SENTENCE_PACKS[0];
      const nextOff = (sentenceOffset + Math.min(4, pack.sentences.length)) % pack.sentences.length;
      setSentenceOffset(nextOff);
      buildNewRound(mode, settings.selectedStage, deckId, sentencePackId, focusJamos, nextOff);
    } else {
      buildNewRound(mode, settings.selectedStage, deckId, sentencePackId, focusJamos, 0);
    }
  }, [
    mode,
    sentencePackId,
    sentenceOffset,
    settings.selectedStage,
    deckId,
    focusJamos,
    buildNewRound,
  ]);

  // Global physical keyboard listener — immune to OS IME language state!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Highlight pressed modifier / key
      setPressedCode(e.code);

      if (e.code === 'Escape') {
        e.preventDefault();
        resetRoundMetrics();
        setActiveSentenceIdx(0);
        return;
      }

      if (e.code === 'Tab') {
        e.preventDefault();
        speakCurrent();
        return;
      }

      if (summary) {
        if (e.code === 'Enter') {
          e.preventDefault();
          handleNextRound();
        }
        return;
      }

      // Ignore standalone modifier keys
      if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'CapsLock'
      ) {
        return;
      }

      if (e.code === 'Backspace') {
        e.preventDefault();
        if (strokeIdx > 0) {
          setStrokeIdx((s) => s - 1);
          setErrorCode(null);
          setLastErrorInfo(null);
        } else if (charIdx > 0) {
          const prevChar = charIdx - 1;
          const prevPlan = plans[prevChar];
          setCharIdx(prevChar);
          setStrokeIdx(Math.max(0, prevPlan.strokes.length - 1));
          setErrorCode(null);
          setLastErrorInfo(null);
        }
        return;
      }

      if (!currentPlan || !currentStroke) return;

      const resolved = resolvePhysicalKey(e.code, e.shiftKey, e.key);
      if (!resolved) return;

      // Prevent browser space scrolling or slash quick-find
      if (e.code === 'Space' || e.code === 'Slash' || e.code === 'Quote') {
        e.preventDefault();
      }

      const now = Date.now();
      if (!startedAt) {
        setStartedAt(now);
      }

      const isMatch = resolved.symbol === currentStroke.symbol;

      if (isMatch) {
        const latency = lastStrokeAtRef.current > 0 ? now - lastStrokeAtRef.current : 0;
        lastStrokeAtRef.current = now;

        if (currentStroke.isJamo) {
          onRecordHit(currentStroke.symbol, latency);
        }

        playKeySound(settings.sound, e.code === 'Space');
        setHitCode(e.code);
        setErrorCode(null);
        setLastErrorInfo(null);
        window.setTimeout(() => setHitCode((prev) => (prev === e.code ? null : prev)), 130);

        const nextCorrect = correctStrokes + 1;
        setCorrectStrokes(nextCorrect);
        setStreak((s) => s + 1);

        // Advance cursor
        if (strokeIdx + 1 < currentPlan.strokes.length) {
          setStrokeIdx(strokeIdx + 1);
        } else {
          // Completed a character! Check if a word just finished for auto-speak
          if (!isSentenceLayout && settings.autoSpeak) {
            const finishedSpan = wordSpans.find((sp) => sp.endIdx - 1 === charIdx);
            if (finishedSpan) {
              speakWithPref(finishedSpan.item.ko);
            }
          }

          if (charIdx + 1 < plans.length) {
            setCharIdx(charIdx + 1);
            setStrokeIdx(0);
          } else {
            // Finished entire current sentence or entire word batch!
            if (isSentenceLayout && activeSentence && settings.autoSpeak) {
              speakWithPref(activeSentence.ko);
            }

            if (isSentenceLayout && activeSentenceIdx + 1 < sentenceBatch.length) {
              setActiveSentenceIdx((idx) => idx + 1);
              setCharIdx(0);
              setStrokeIdx(0);
            } else {
              finishRound(nextCorrect, errorCount, roundMisses);
            }
          }
        }
      } else {
        // Mistyped key
        playErrorSound(settings.sound);
        setErrorCode(e.code);
        setStreak(0);
        setErrorCount((err) => err + 1);

        if (currentStroke.isJamo) {
          onRecordMiss(currentStroke.symbol, resolved.symbol);
          setRoundMisses((prev) => ({
            ...prev,
            [currentStroke.symbol]: (prev[currentStroke.symbol] ?? 0) + 1,
          }));
        }

        const expectedDesc = currentStroke.shift
          ? `Shift+${currentStroke.qwerty.toUpperCase()} (${currentStroke.symbol})`
          : `${currentStroke.qwerty.toUpperCase()} (${currentStroke.symbol === ' ' ? '空格' : currentStroke.symbol})`;
        const typedDesc = resolved.keySpec
          ? `${resolved.keySpec.qwerty.toUpperCase()} (${resolved.symbol})`
          : resolved.symbol;
        setLastErrorInfo(`按成了 ${typedDesc} · 应按 ${expectedDesc}`);

        window.setTimeout(() => {
          setErrorCode((prev) => (prev === e.code ? null : prev));
        }, 320);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setPressedCode((prev) => (prev === e.code ? null : prev));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    summary,
    currentPlan,
    currentStroke,
    charIdx,
    strokeIdx,
    plans,
    startedAt,
    correctStrokes,
    errorCount,
    roundMisses,
    settings.sound,
    settings.autoSpeak,
    isSentenceLayout,
    wordSpans,
    activeSentence,
    activeSentenceIdx,
    sentenceBatch.length,
    onRecordHit,
    onRecordMiss,
    finishRound,
    handleNextRound,
    resetRoundMetrics,
    speakCurrent,
    speakWithPref,
  ]);

  // Live computed CPM & Accuracy
  const liveStats = useMemo(() => {
    void elapsedTick;
    const elapsedSec = startedAt ? Math.max(0.8, (Date.now() - startedAt) / 1000) : 0;
    const cpm = elapsedSec > 0 ? Math.round((correctStrokes / elapsedSec) * 60) : 0;
    const total = correctStrokes + errorCount;
    const accuracy = total > 0 ? Math.round((correctStrokes / total) * 100) : 100;
    return { cpm, accuracy };
  }, [startedAt, correctStrokes, errorCount, elapsedTick]);

  // Unlocked keys set (only restricts visual keys in adaptive mode)
  const unlockedJamos = useMemo(() => {
    if (mode !== 'adaptive') return null;
    return getJamosForStage(settings.selectedStage);
  }, [mode, settings.selectedStage]);

  // Stage mastery calculation for current adaptive stage
  const currentStageMeta = STAGES[settings.selectedStage - 1];
  const stageMasteryPct = useMemo(() => {
    const jamos = currentStageMeta.newJamos;
    const avg =
      jamos.reduce((acc, j) => acc + computeJamoMastery(jamoStats[j]), 0) /
      jamos.length;
    return Math.round(avg);
  }, [currentStageMeta, jamoStats]);

  const targetHand = useMemo(() => {
    if (!currentStroke) return null;
    const spec = KEY_BY_CODE[currentStroke.code];
    if (spec) return spec.hand;
    if (currentStroke.finger.startsWith('R-')) return 'right';
    if (currentStroke.finger.startsWith('L-')) return 'left';
    return null;
  }, [currentStroke]);

  const renderCharSlot = (plan: CharPlan, idx: number) => {
    if (plan.char === ' ') {
      const stateClass =
        idx < charIdx ? 'done' : idx === charIdx ? 'active' : 'upcoming';
      return (
        <span key={idx} className={`space-token ${stateClass}`}>
          {idx === charIdx ? '␣' : '·'}
        </span>
      );
    }

    const isDone = idx < charIdx;
    const isActive = idx === charIdx;

    if (isActive) {
      const partial =
        strokeIdx > 0
          ? composePartialSyllable(plan.strokes.slice(0, strokeIdx))
          : '';
      return (
        <span
          key={idx}
          className={`syllable-slot active ${errorCode ? 'slot-err' : ''}`}
        >
          <span className="syllable-ghost">
            {partial && <span className="syllable-target-hint">{plan.char}</span>}
            <span>{partial || plan.char}</span>
          </span>
        </span>
      );
    }

    return (
      <span key={idx} className={`syllable-slot ${isDone ? 'done' : 'upcoming'}`}>
        {plan.char}
      </span>
    );
  };

  const drillWeakFromSummary = () => {
    if (!summary) return;
    const weakKeys = summary.weakThisRound.map((w) => w.jamo);
    setMode('weak');
    setFocusJamos(weakKeys);
    buildNewRound('weak', 5, deckId, sentencePackId, weakKeys, 0);
  };

  return (
    <>
      {/* Top Practice Mode & Live Metrics Bar */}
      <div className="control-bar">
        <div className="mode-tabs" role="tablist" aria-label="练习模式">
          {(
            [
              ['adaptive', '自适应解锁'],
              ['deck', '词库练习'],
              ['sentence', '双语句子'],
              ['weak', '弱键强化'],
              ['custom', '自定义'],
            ] as [PracticeMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              className={`mode-tab ${mode === id ? 'active' : ''}`}
              onClick={() => {
                setMode(id);
                if (id !== 'weak') setFocusJamos([]);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="live-metrics">
          <div className="metric-chip" title="韩语打字速度（每分钟击键数 / 타수）">
            <span className="metric-val">{liveStats.cpm}</span>
            <span className="metric-label">CPM 타</span>
          </div>
          <div className="metric-chip">
            <span className="metric-val">{liveStats.accuracy}%</span>
            <span className="metric-label">正确率</span>
          </div>
          <div className="metric-chip">
            <span className="metric-val">{streak}</span>
            <span className="metric-label">连击</span>
          </div>
          <button
            className="mini-toggle"
            onClick={() =>
              buildNewRound(
                mode,
                settings.selectedStage,
                deckId,
                sentencePackId,
                focusJamos,
                sentenceOffset
              )
            }
            title="换一组新词 / 重置 (Esc)"
          >
            换一组
          </button>
        </div>
      </div>

      {/* Context Row: Stage pills / Deck picker / Inline toggles */}
      <div className="sub-context-bar">
        <div className="stage-pills">
          {mode === 'adaptive' &&
            STAGES.map((st) => {
              const recommended = computeRecommendedStage(jamoStats);
              return (
                <button
                  key={st.id}
                  className={`stage-pill ${
                    settings.selectedStage === st.id ? 'active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ selectedStage: st.id })}
                  title={st.subtitle}
                >
                  {st.id <= recommended && <span className="dot-unlocked" />}
                  <span>
                    S{st.id} {st.shortTitle}
                  </span>
                </button>
              );
            })}

          {mode === 'deck' && (
            <>
              <select
                className="deck-select"
                value={deckId}
                onChange={(e) => setDeckId(e.target.value)}
                aria-label="选择词汇主题"
              >
                {VOCAB_DECKS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.items.length}词)
                  </option>
                ))}
              </select>
              <button className="mini-toggle" onClick={onGoLibrary}>
                浏览全部词库 →
              </button>
            </>
          )}

          {mode === 'sentence' && (
            <>
              <select
                className="deck-select"
                value={sentencePackId}
                onChange={(e) => {
                  setSentencePackId(e.target.value);
                  setSentenceOffset(0);
                }}
                aria-label="选择双语句子包"
              >
                {SENTENCE_PACKS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.sentences.length}句)
                  </option>
                ))}
              </select>
              <button className="mini-toggle" onClick={onGoLibrary}>
                浏览全部句库 →
              </button>
            </>
          )}

          {mode === 'weak' && (
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              正在针对薄弱键位加权出题：
              <strong style={{ color: 'var(--accent)', fontFamily: 'var(--font-ko)' }}>
                {(focusJamos.length > 0
                  ? focusJamos
                  : getWeakestJamos(jamoStats, undefined, 5).map((w) => w.jamo)
                ).join(' · ') || '综合强化'}
              </strong>
            </span>
          )}

          {mode === 'custom' && (
            <button className="mini-toggle on" onClick={onGoLibrary}>
              编辑自定义韩中内容 ({customEntries.length}条)
            </button>
          )}
        </div>

        <div className="toggle-cluster">
          <button
            className={`mini-toggle ${settings.showTranslation ? 'on' : ''}`}
            onClick={() =>
              onUpdateSettings({ showTranslation: !settings.showTranslation })
            }
          >
            中文翻译 {settings.showTranslation ? '开' : '关'}
          </button>
          <button
            className={`mini-toggle ${settings.showRomaja ? 'on' : ''}`}
            onClick={() => onUpdateSettings({ showRomaja: !settings.showRomaja })}
          >
            罗马音 {settings.showRomaja ? '开' : '关'}
          </button>
          {isSpeechSupported() && (
            <button
              className={`mini-toggle ${settings.autoSpeak ? 'on' : ''}`}
              onClick={() => onUpdateSettings({ autoSpeak: !settings.autoSpeak })}
              title="打完每个词或句子后自动朗读韩语发音"
            >
              自动朗读 {settings.autoSpeak ? '开' : '关'}
            </button>
          )}
          {voiceOptions.length > 1 && (
            <select
              className="deck-select"
              style={{ fontSize: 12, padding: '3px 8px' }}
              value={settings.voiceName || voiceOptions[0].name}
              onChange={(e) => {
                const nextVoice = e.target.value;
                onUpdateSettings({ voiceName: nextVoice });
                speakKorean('안녕하세요', { voiceName: nextVoice });
              }}
              title="选择韩语朗读音色（优先推荐自然人声 / Google 韩语）"
              aria-label="选择韩语朗读音色"
            >
              {voiceOptions.map((v) => (
                <option key={v.name} value={v.name}>
                  音色: {v.label}
                </option>
              ))}
            </select>
          )}
          <button
            className={`mini-toggle ${settings.showFingerColors ? 'on' : ''}`}
            onClick={() =>
              onUpdateSettings({ showFingerColors: !settings.showFingerColors })
            }
          >
            指法色带
          </button>
        </div>
      </div>

      {/* Stage Mnemonic Tip in Adaptive Mode */}
      {mode === 'adaptive' && !summary && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '8px 14px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            fontSize: 12.5,
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            <strong style={{ color: 'var(--text)' }}>{currentStageMeta.title}：</strong>
            {currentStageMeta.mnemonic}
          </span>
          <span className="mono" style={{ whiteSpace: 'nowrap', color: 'var(--accent)', fontWeight: 600 }}>
            本阶段熟练度 {stageMasteryPct}%
          </span>
        </div>
      )}

      {/* Active Jamo Decomposition Ribbon */}
      {!summary && settings.hintLevel < 4 && (
        <JamoGuideBar
          plan={currentPlan}
          strokeIndex={strokeIdx}
          hintLevel={settings.hintLevel}
          hesitating={hesitating}
          errorFlash={Boolean(errorCode)}
          lastErrorInfo={lastErrorInfo}
        />
      )}

      {/* Main Typing Stage OR Round Summary Card */}
      <section className={`typing-stage ${errorCode ? 'error-flash' : ''}`}>
        {summary ? (
          <div className="summary-card">
            <div className="summary-top">
              <div className="summary-kpis">
                <div className="kpi-block">
                  <span className="kpi-big accent">{summary.cpm}</span>
                  <span className="kpi-sub">速度 CPM (타수)</span>
                </div>
                <div className="kpi-block">
                  <span className="kpi-big ok">{summary.accuracy}%</span>
                  <span className="kpi-sub">正确率</span>
                </div>
                <div className="kpi-block">
                  <span className="kpi-big">{summary.strokes}</span>
                  <span className="kpi-sub">正确击键</span>
                </div>
                <div className="kpi-block">
                  <span className="kpi-big">{summary.durationSec}s</span>
                  <span className="kpi-sub">用时</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn-primary" onClick={handleNextRound}>
                  下一组练习 (Enter)
                </button>
                {summary.weakThisRound.length > 0 && (
                  <button className="btn-secondary" onClick={drillWeakFromSummary}>
                    强化本轮错键
                  </button>
                )}
                <button className="btn-secondary" onClick={onGoStats}>
                  查看复盘统计
                </button>
              </div>
            </div>

            {summary.unlockedStage && (
              <div className="unlock-banner">
                <span>
                  🎉 太棒了！你已掌握当前阶段，成功解锁「
                  {STAGES[summary.unlockedStage - 1].title}」
                </span>
                <button
                  className="btn-primary"
                  onClick={() => {
                    onUpdateSettings({ selectedStage: summary.unlockedStage });
                    setSummary(null);
                  }}
                >
                  立即进入阶段 {summary.unlockedStage} →
                </button>
              </div>
            )}

            {summary.weakThisRound.length > 0 && (
              <div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 8 }}>
                  本轮易错键位（记住它们的英文 QWERTY 对应）：
                </div>
                <div className="mnemonic-row">
                  {summary.weakThisRound.map((w) => {
                    const map = JAMO_TO_KEY[w.jamo];
                    return (
                      <span key={w.jamo} className="key-pair-chip">
                        <span className="key-pair-k">{w.jamo}</span>
                        <span className="key-pair-q">
                          {map?.shift ? `Shift+${map.qwerty}` : map?.qwerty.toUpperCase()}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--err)' }}>
                          错 {w.misses} 次
                        </span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 8 }}>
                本轮学到的韩语（点击任意词条可听韩语发音）：
              </div>
              <div className="summary-words-grid">
                {summary.practicedItems.map((it, idx) => (
                  <button
                    key={`${it.ko}-${idx}`}
                    type="button"
                    className="learned-pill"
                    onClick={() => speakWithPref(it.ko)}
                  >
                    <span className="learned-ko">{it.ko}</span>
                    {it.zh && <span className="learned-zh">{it.zh}</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : isSentenceLayout && activeSentence ? (
          <div className="sentence-stage">
            <div className="sentence-progress-row">
              <span>
                第 {activeSentenceIdx + 1} / {sentenceBatch.length} 句
              </span>
              {isSpeechSupported() && (
                <button
                  type="button"
                  className="speak-btn"
                  onClick={() => speakWithPref(activeSentence.ko)}
                >
                  🔊 朗读本句 (Tab)
                </button>
              )}
            </div>

            <div className="sentence-ko-line">
              {plans.map((plan, idx) => renderCharSlot(plan, idx))}
            </div>

            {settings.showTranslation && activeSentence.zh && (
              <div className="sentence-zh-line">{activeSentence.zh}</div>
            )}

            {settings.showRomaja && activeSentence.romaja && (
              <div className="sentence-romaja-line">{activeSentence.romaja}</div>
            )}

            {settings.showTranslation &&
              activeSentence.gloss &&
              activeSentence.gloss.length > 0 && (
                <div className="sentence-gloss-row">
                  {activeSentence.gloss.map((g, i) => (
                    <span key={i} className="gloss-chip">
                      <span className="gloss-ko">{g.ko}</span>
                      <span className="gloss-zh">{g.zh}</span>
                    </span>
                  ))}
                </div>
              )}

            {sentenceBatch[activeSentenceIdx + 1] && (
              <div className="sentence-next-preview">
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>下一句预告</span>
                <span className="sentence-next-ko">
                  {sentenceBatch[activeSentenceIdx + 1].ko}
                </span>
                {settings.showTranslation && (
                  <span className="sentence-next-zh">
                    {sentenceBatch[activeSentenceIdx + 1].zh}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="word-stream">
              {wordSpans.map((span, wIdx) => {
                const isDoneWord = charIdx >= span.endIdx;
                const isActiveWord = charIdx >= span.startIdx && charIdx < span.endIdx;
                const spaceIdxAfter =
                  wIdx < wordSpans.length - 1 ? span.endIdx : null;
                return (
                  <React.Fragment key={`${span.item.ko}-${wIdx}`}>
                    <div
                      className={`word-unit ${isActiveWord ? 'active-word' : ''} ${
                        isDoneWord ? 'done-word' : ''
                      }`}
                      onClick={() => speakWithPref(span.item.ko)}
                      title="点击朗读这个韩语词"
                    >
                      <div className="word-ko">
                        {plans
                          .slice(span.startIdx, span.endIdx)
                          .map((plan, offset) =>
                            renderCharSlot(plan, span.startIdx + offset)
                          )}
                      </div>
                      {settings.showTranslation && span.item.zh && (
                        <div className="word-zh">{span.item.zh}</div>
                      )}
                      {settings.showRomaja && span.item.romaja && (
                        <div className="word-romaja">{span.item.romaja}</div>
                      )}
                    </div>
                    {spaceIdxAfter !== null && charIdx === spaceIdxAfter && (
                      <div
                        style={{
                          alignSelf: 'center',
                          fontSize: 12,
                          color: 'var(--accent)',
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 6,
                          background: 'var(--accent-soft)',
                        }}
                      >
                        Space ␣
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="stage-footer-hint">
              <span>
                直接用键盘敲击即可开始计时（点击任意韩语词或按 Tab 可听发音）
              </span>
              {activeWordSpan && isSpeechSupported() && (
                <button
                  type="button"
                  className="speak-btn"
                  onClick={() => speakWithPref(activeWordSpan.item.ko)}
                >
                  🔊 朗读「{activeWordSpan.item.ko}」
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Interactive 2-Beolsik Virtual Keyboard (hidden only in L4 Blind Zen mode) */}
      {!summary && settings.hintLevel < 4 && (
        <VirtualKeyboard
          mode="practice"
          jamoStats={jamoStats}
          hintLevel={settings.hintLevel}
          showFingerColors={settings.showFingerColors}
          unlockedJamos={unlockedJamos}
          targetCode={currentStroke?.code ?? null}
          targetShift={currentStroke?.shift ?? false}
          targetHand={targetHand}
          pressedCode={pressedCode}
          errorCode={errorCode}
          hitCode={hitCode}
          hesitating={hesitating}
        />
      )}

      {!summary && settings.hintLevel === 4 && (
        <div
          style={{
            textAlign: 'center',
            fontSize: 12.5,
            color: 'var(--text-muted)',
            padding: '8px 0',
          }}
        >
          纯盲打模式（L4）已开启 · 点击顶部「L4 纯盲打」可随时唤回虚拟键盘提示
        </div>
      )}
    </>
  );
};
