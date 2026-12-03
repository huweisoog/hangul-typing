import React from 'react';
import { HintLevel, SoundProfile, ThemeId, UserSettings } from '../services/storage';

export type AppRoute = 'practice' | 'library' | 'stats' | 'guide';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (r: AppRoute) => void;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const HINT_LABELS: Record<HintLevel, string> = {
  1: 'L1 全提示',
  2: 'L2 隐英文',
  3: 'L3 半盲打',
  4: 'L4 纯盲打',
};

const SOUND_LABELS: Record<SoundProfile, string> = {
  thock: '声: Thock',
  tactile: '声: 段落轴',
  soft: '声: 轻柔',
  off: '声: 静音',
};

const THEMES: { id: ThemeId; title: string; swatch: string }[] = [
  { id: 'paper', title: '浅纸 Paper', swatch: '#faf9f6' },
  { id: 'sepia', title: '羊皮纸 Sepia', swatch: '#f5efe4' },
  { id: 'ink', title: '深墨 Ink', swatch: '#181b21' },
  { id: 'contrast', title: '高对比 Contrast', swatch: '#000000' },
];

export const Header: React.FC<HeaderProps> = ({
  route,
  onNavigate,
  settings,
  onUpdateSettings,
}) => {
  const cycleHint = () => {
    const next = ((settings.hintLevel % 4) + 1) as HintLevel;
    onUpdateSettings({ hintLevel: next });
  };

  const cycleSound = () => {
    const order: SoundProfile[] = ['thock', 'tactile', 'soft', 'off'];
    const next = order[(order.indexOf(settings.sound) + 1) % order.length];
    onUpdateSettings({ sound: next });
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <button className="brand" onClick={() => onNavigate('practice')}>
          <span className="brand-mark">
            한글<span className="brand-dot">.</span>review
          </span>
          <span className="brand-tag">2-Beolsik</span>
        </button>

        <nav className="nav-links" aria-label="主导航">
          {(
            [
              ['practice', '练习'],
              ['library', '词句库'],
              ['stats', '复盘'],
              ['guide', '键位指南'],
            ] as [AppRoute, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              className={`nav-btn ${route === id ? 'active' : ''}`}
              onClick={() => onNavigate(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="header-utils">
          <button
            className={`util-pill ${settings.hintLevel <= 2 ? 'active-pill' : ''}`}
            onClick={cycleHint}
            title="点击切换盲打辅助等级：L1 全提示 → L2 隐藏QWERTY → L3 停顿/错位闪现 → L4 隐藏键盘"
          >
            {HINT_LABELS[settings.hintLevel]}
          </button>

          <button
            className="util-pill"
            onClick={cycleSound}
            title="点击切换机械键盘打字音效"
          >
            {SOUND_LABELS[settings.sound]}
          </button>

          <div className="theme-dots" role="group" aria-label="主题切换">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`theme-dot ${settings.theme === t.id ? 'selected' : ''}`}
                style={{ backgroundColor: t.swatch }}
                title={t.title}
                aria-label={t.title}
                onClick={() => onUpdateSettings({ theme: t.id })}
              />
            ))}
          </div>
        </div>
      </div>
    </header>
  );
};
