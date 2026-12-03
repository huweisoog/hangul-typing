import React from 'react';
import {
  FingerId,
  KEY_BY_CODE,
  KeySpec,
} from '../engine/keymap';
import {
  computeJamoMastery,
  getMasteryTier,
  JamoStatsMap,
} from '../engine/adaptive';
import { HintLevel } from '../services/storage';

interface VirtualKeyboardProps {
  mode: 'practice' | 'heatmap';
  jamoStats: JamoStatsMap;
  hintLevel?: HintLevel;
  showFingerColors?: boolean;
  unlockedJamos?: Set<string> | null;
  targetCode?: string | null;
  targetShift?: boolean;
  targetHand?: 'left' | 'right' | null;
  pressedCode?: string | null;
  errorCode?: string | null;
  hitCode?: string | null;
  hesitating?: boolean;
  selectedInspectCode?: string | null;
  onSelectKey?: (key: KeySpec) => void;
}

interface PhysicalKeyItem {
  code: string;
  span: number; // In 0.25u grid units (row total = 60 = 15u ANSI standard)
  label?: string;
  shiftLabel?: string;
  align?: 'left' | 'right' | 'center';
  isModifier?: boolean;
  isSpace?: boolean;
  isShift?: 'left' | 'right';
}

/**
 * True-proportion ANSI 60% physical keyboard layout (exact 15.0u = 60 grid columns per row).
 * Ensures Q (1.5u), A (1.75u), Z (2.25u) match a real physical laptop/desktop keyboard identically.
 */
const FULL_ANSI_ROWS: PhysicalKeyItem[][] = [
  // Row 0: Number row (13 * 4 + 8 = 60)
  [
    { code: 'Backquote', span: 4, label: '`', shiftLabel: '~' },
    { code: 'Digit1', span: 4, label: '1', shiftLabel: '!' },
    { code: 'Digit2', span: 4, label: '2', shiftLabel: '@' },
    { code: 'Digit3', span: 4, label: '3', shiftLabel: '#' },
    { code: 'Digit4', span: 4, label: '4', shiftLabel: '$' },
    { code: 'Digit5', span: 4, label: '5', shiftLabel: '%' },
    { code: 'Digit6', span: 4, label: '6', shiftLabel: '^' },
    { code: 'Digit7', span: 4, label: '7', shiftLabel: '&' },
    { code: 'Digit8', span: 4, label: '8', shiftLabel: '*' },
    { code: 'Digit9', span: 4, label: '9', shiftLabel: '(' },
    { code: 'Digit0', span: 4, label: '0', shiftLabel: ')' },
    { code: 'Minus', span: 4, label: '-', shiftLabel: '_' },
    { code: 'Equal', span: 4, label: '=', shiftLabel: '+' },
    { code: 'Backspace', span: 8, label: '⌫ Backspace', align: 'right', isModifier: true },
  ],
  // Row 1: Tab + QWERTY + [ ] \ (6 + 12 * 4 + 6 = 60)
  [
    { code: 'Tab', span: 6, label: 'Tab', align: 'left', isModifier: true },
    { code: 'KeyQ', span: 4 },
    { code: 'KeyW', span: 4 },
    { code: 'KeyE', span: 4 },
    { code: 'KeyR', span: 4 },
    { code: 'KeyT', span: 4 },
    { code: 'KeyY', span: 4 },
    { code: 'KeyU', span: 4 },
    { code: 'KeyI', span: 4 },
    { code: 'KeyO', span: 4 },
    { code: 'KeyP', span: 4 },
    { code: 'BracketLeft', span: 4, label: '[', shiftLabel: '{' },
    { code: 'BracketRight', span: 4, label: ']', shiftLabel: '}' },
    { code: 'Backslash', span: 6, label: '\\', shiftLabel: '|' },
  ],
  // Row 2: Caps + ASDFGHJKL + ; ' + Enter (7 + 11 * 4 + 9 = 60)
  [
    { code: 'CapsLock', span: 7, label: 'Caps', align: 'left', isModifier: true },
    { code: 'KeyA', span: 4 },
    { code: 'KeyS', span: 4 },
    { code: 'KeyD', span: 4 },
    { code: 'KeyF', span: 4 },
    { code: 'KeyG', span: 4 },
    { code: 'KeyH', span: 4 },
    { code: 'KeyJ', span: 4 },
    { code: 'KeyK', span: 4 },
    { code: 'KeyL', span: 4 },
    { code: 'Semicolon', span: 4, label: ';', shiftLabel: ':' },
    { code: 'Quote', span: 4, label: "'", shiftLabel: '"' },
    { code: 'Enter', span: 9, label: 'Enter ↵', align: 'right', isModifier: true },
  ],
  // Row 3: LShift + ZXCVBNM + , . / + RShift (9 + 10 * 4 + 11 = 60)
  [
    { code: 'ShiftLeft', span: 9, label: '⇧ Shift', align: 'left', isModifier: true, isShift: 'left' },
    { code: 'KeyZ', span: 4 },
    { code: 'KeyX', span: 4 },
    { code: 'KeyC', span: 4 },
    { code: 'KeyV', span: 4 },
    { code: 'KeyB', span: 4 },
    { code: 'KeyN', span: 4 },
    { code: 'KeyM', span: 4 },
    { code: 'Comma', span: 4, label: ',', shiftLabel: '<' },
    { code: 'Period', span: 4, label: '.', shiftLabel: '>' },
    { code: 'Slash', span: 4, label: '/', shiftLabel: '?' },
    { code: 'ShiftRight', span: 11, label: 'Shift ⇧', align: 'right', isModifier: true, isShift: 'right' },
  ],
  // Row 4: Modifiers + Spacebar (5*3 + 25 + 5*4 = 60)
  [
    { code: 'ControlLeft', span: 5, label: 'Ctrl', isModifier: true },
    { code: 'MetaLeft', span: 5, label: 'Win', isModifier: true },
    { code: 'AltLeft', span: 5, label: 'Alt', isModifier: true },
    { code: 'Space', span: 25, label: 'SPACE · 空格', isSpace: true },
    { code: 'AltRight', span: 5, label: 'Alt', isModifier: true },
    { code: 'Fn', span: 5, label: 'Fn', isModifier: true },
    { code: 'ContextMenu', span: 5, label: 'Menu', isModifier: true },
    { code: 'ControlRight', span: 5, label: 'Ctrl', isModifier: true },
  ],
];

function fingerColor(finger: FingerId): string {
  if (finger.includes('pinky')) return 'var(--f-pinky)';
  if (finger.includes('ring')) return 'var(--f-ring)';
  if (finger.includes('middle')) return 'var(--f-middle)';
  if (finger.includes('index')) return 'var(--f-index)';
  return 'var(--f-thumb)';
}

function masteryColor(mastery: number, attempts: number): string {
  if (attempts === 0) return 'transparent';
  if (mastery >= 78) return 'var(--ok)';
  if (mastery >= 50) return 'var(--warn)';
  return 'var(--err)';
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  mode,
  jamoStats,
  hintLevel = 1,
  showFingerColors = true,
  unlockedJamos = null,
  targetCode = null,
  targetShift = false,
  targetHand = null,
  pressedCode = null,
  errorCode = null,
  hitCode = null,
  hesitating = false,
  selectedInspectCode = null,
  onSelectKey,
}) => {
  const isPractice = mode === 'practice';
  const showAllJamo = !isPractice || hintLevel <= 2;
  const showQwerty = !isPractice || hintLevel === 1;
  const revealTarget =
    isPractice &&
    (hintLevel <= 2 || (hintLevel === 3 && (hesitating || Boolean(errorCode))));

  // Touch-typing best practice: hold opposite-hand Shift!
  const highlightLeftShift = revealTarget && targetShift && targetHand === 'right';
  const highlightRightShift = revealTarget && targetShift && targetHand !== 'right';

  const renderHangulKey = (k: KeySpec, span: number) => {
    const stat = jamoStats[k.jamo];
    const mastery = computeJamoMastery(stat);
    const tier = getMasteryTier(mastery, stat?.attempts ?? 0);
    const isLocked = unlockedJamos ? !unlockedJamos.has(k.jamo) : false;
    const isTarget = revealTarget && targetCode === k.code;
    const isPressed = pressedCode === k.code;
    const isErr = errorCode === k.code;
    const isHit = hitCode === k.code;
    const isInspectSelected = !isPractice && selectedInspectCode === k.code;

    const showKeyLabels = showAllJamo || isTarget || isErr;

    const classNames = [
      'kb-key',
      'kb-hangul-key',
      k.kind === 'vowel' ? 'vowel-side' : '',
      isLocked && isPractice ? 'locked-key' : '',
      !isPractice ? `heat-${tier}` : '',
      isTarget ? 'target-key' : '',
      isTarget && targetShift ? 'shift-active' : '',
      isPressed ? 'pressed' : '',
      isErr ? 'error-key' : '',
      isHit ? 'hit-key' : '',
      isInspectSelected ? 'selected-inspect' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        key={k.code}
        type="button"
        className={classNames}
        style={{ gridColumn: `span ${span}` }}
        tabIndex={-1}
        onClick={() => onSelectKey?.(k)}
        title={`${k.jamo}${k.shiftJamo ? ` / ${k.shiftJamo}` : ''} (${k.qwerty.toUpperCase()}) · 熟练度 ${mastery}%`}
      >
        {/* Top thin mastery progress bar in practice mode */}
        {isPractice && !isLocked && (stat?.attempts ?? 0) > 0 && (
          <span className="kb-mastery-bar">
            <span
              className="kb-mastery-fill"
              style={{
                width: `${Math.max(12, mastery)}%`,
                backgroundColor: masteryColor(mastery, stat?.attempts ?? 0),
              }}
            />
          </span>
        )}

        {/* Shift Jamo top-right */}
        {k.shiftJamo && showKeyLabels && (
          <span className="kb-key-shift">{k.shiftJamo}</span>
        )}

        {/* Main Jamo */}
        <span className="kb-key-jamo" style={{ opacity: showKeyLabels ? 1 : 0.14 }}>
          {k.jamo}
        </span>

        {/* QWERTY corner bridge */}
        {(showQwerty || (isTarget && hintLevel === 3)) && (
          <span className="kb-key-qwerty">{k.qwerty}</span>
        )}

        {/* F / J home row tactile bump */}
        {k.homeBump && <span className="kb-key-bump" />}

        {/* Finger color guide along bottom edge */}
        {showFingerColors && isPractice && !isLocked && (
          <span
            className="kb-finger-strip"
            style={{ backgroundColor: fingerColor(k.finger) }}
          />
        )}
      </button>
    );
  };

  const renderPeripheralKey = (item: PhysicalKeyItem) => {
    const isPressed = pressedCode === item.code;
    const isTarget = revealTarget && targetCode === item.code;
    const isErr = errorCode === item.code;
    const isHit = hitCode === item.code;
    const isTargetShift =
      (item.isShift === 'left' && highlightLeftShift) ||
      (item.isShift === 'right' && highlightRightShift);

    const classNames = [
      'kb-key',
      'kb-periph',
      item.isModifier ? 'kb-mod' : '',
      item.isSpace ? 'kb-space' : '',
      item.align === 'left' ? 'kb-align-left' : '',
      item.align === 'right' ? 'kb-align-right' : '',
      isTarget ? 'target-key' : '',
      isTarget && targetShift ? 'shift-active' : '',
      isTargetShift ? 'target-shift' : '',
      isPressed ? 'pressed' : '',
      isErr ? 'error-key' : '',
      isHit ? 'hit-key' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        key={item.code}
        className={classNames}
        style={{ gridColumn: `span ${item.span}` }}
      >
        {item.shiftLabel && (
          <span className="kb-periph-shift">{item.shiftLabel}</span>
        )}
        <span className="kb-periph-label">{item.label}</span>
      </div>
    );
  };

  return (
    <div className="keyboard-wrapper">
      <div className="kb-ansi-board">
        {FULL_ANSI_ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className={`kb-ansi-row ${rowIdx === 0 ? 'kb-num-row' : ''} ${
              rowIdx === 4 ? 'kb-bottom-row' : ''
            }`}
          >
            {row.map((item) => {
              const hangulSpec = KEY_BY_CODE[item.code];
              if (hangulSpec) {
                return renderHangulKey(hangulSpec, item.span);
              }
              return renderPeripheralKey(item);
            })}
          </div>
        ))}
      </div>

      <div className="kb-legend">
        {isPractice ? (
          <>
            <span className="legend-item">
              <strong style={{ color: 'var(--text)' }}>左手</strong> = 辅音 자음
            </span>
            <span className="legend-item">
              <strong style={{ color: 'var(--text)' }}>右手</strong> = 元音 모음
            </span>
            <span className="legend-item">1:1 标准美式 ANSI 键盘物理对齐 · 突出高亮韩语字母区</span>
            <span className="legend-item">Tab 朗读 · Esc 重来 · Backspace 退格</span>
          </>
        ) : (
          <>
            <span className="legend-item">
              <span
                className="finger-dot"
                style={{
                  background: 'var(--key-locked)',
                  border: '1px solid var(--border-strong)',
                }}
              />
              未练习
            </span>
            <span className="legend-item">
              <span className="finger-dot" style={{ background: 'var(--err)' }} />
              学习中 (&lt;50%)
            </span>
            <span className="legend-item">
              <span className="finger-dot" style={{ background: 'var(--warn)' }} />
              较熟悉 (50-77%)
            </span>
            <span className="legend-item">
              <span className="finger-dot" style={{ background: 'var(--ok)' }} />
              已掌握 (≥78%)
            </span>
            <span className="legend-item">点击任意韩语字母键查看详情</span>
          </>
        )}
      </div>
    </div>
  );
};
