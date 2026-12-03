import React from 'react';
import { CharPlan } from '../engine/hangul';
import { FINGER_LABELS, FingerId, JAMO_TO_KEY } from '../engine/keymap';
import { HintLevel } from '../services/storage';

interface JamoGuideBarProps {
  plan: CharPlan | null;
  strokeIndex: number;
  hintLevel: HintLevel;
  hesitating: boolean;
  errorFlash: boolean;
  lastErrorInfo: string | null;
}

function fingerColorVar(finger: FingerId): string {
  if (finger.includes('pinky')) return 'var(--f-pinky)';
  if (finger.includes('ring')) return 'var(--f-ring)';
  if (finger.includes('middle')) return 'var(--f-middle)';
  if (finger.includes('index')) return 'var(--f-index)';
  return 'var(--f-thumb)';
}

export const JamoGuideBar: React.FC<JamoGuideBarProps> = ({
  plan,
  strokeIndex,
  hintLevel,
  hesitating,
  errorFlash,
  lastErrorInfo,
}) => {
  if (!plan) return null;

  const currentStroke = plan.strokes[strokeIndex] ?? plan.strokes[0];
  const fingerMeta = FINGER_LABELS[currentStroke.finger];
  const jamoMeta = currentStroke.isJamo ? JAMO_TO_KEY[currentStroke.symbol] : null;
  const showQwerty = hintLevel === 1 || (hintLevel === 3 && (hesitating || errorFlash));
  const showChips = hintLevel <= 2 || hesitating || errorFlash;

  return (
    <div className="jamo-guide-bar" aria-live="polite">
      <div className="jamo-guide-left">
        <span className="guide-target-char">
          {plan.char === ' ' ? '␣' : plan.char}
        </span>

        {showChips ? (
          <>
            <span className="guide-arrow">→</span>
            <div className="jamo-steps">
              {plan.strokes.map((st, idx) => {
                const isDone = idx < strokeIndex;
                const isCurrent = idx === strokeIndex;
                return (
                  <span
                    key={`${st.symbol}-${idx}`}
                    className={`jamo-chip ${isDone ? 'done' : ''} ${
                      isCurrent ? 'current' : ''
                    } ${isCurrent && errorFlash ? 'error-shake' : ''}`}
                  >
                    {st.shift && <span className="shift-badge">Shift</span>}
                    <span className="jamo-chip-symbol">
                      {st.symbol === ' ' ? 'Space' : st.symbol}
                    </span>
                    {showQwerty && (
                      <span className="jamo-chip-qwerty">
                        {st.qwerty === 'Space' ? 'Space' : st.qwerty.toUpperCase()}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </>
        ) : (
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            盲打模式 · 停顿超过 1.5 秒或按错时自动轻柔提示键位
          </span>
        )}
      </div>

      <div className="jamo-guide-right">
        {lastErrorInfo && (
          <span style={{ color: 'var(--err)', fontWeight: 500 }}>
            {lastErrorInfo}
          </span>
        )}
        {showChips && (
          <span className="finger-pill">
            <span
              className="finger-dot"
              style={{ backgroundColor: fingerColorVar(currentStroke.finger) }}
            />
            <span>{fingerMeta.zh}</span>
            {jamoMeta && (
              <span style={{ color: 'var(--text-muted)' }}>
                · {jamoMeta.kind === 'consonant' ? '辅音' : '元音'}
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  );
};
