import React, { useMemo, useState } from 'react';
import {
  ALL_DIRECT_JAMOS,
  ALL_KEYS,
  FINGER_LABELS,
  FINGER_ORDER,
  FingerId,
  JAMO_TO_KEY,
  KeySpec,
} from '../engine/keymap';
import {
  computeJamoMastery,
  getWeakestJamos,
} from '../engine/adaptive';
import { PersistedState } from '../services/storage';
import { VirtualKeyboard } from './VirtualKeyboard';

interface StatsViewProps {
  state: PersistedState;
  onDrillWeakKeys: (jamos: string[]) => void;
  onResetStats: () => void;
}

export const StatsView: React.FC<StatsViewProps> = ({
  state,
  onDrillWeakKeys,
  onResetStats,
}) => {
  const [selectedKey, setSelectedKey] = useState<KeySpec>(ALL_KEYS[13]); // Default KeyF (ㄹ)
  const [confirmReset, setConfirmReset] = useState(false);

  const { jamoStats, sessions, streak } = state;

  const overview = useMemo(() => {
    let totalAttempts = 0;
    let totalHits = 0;
    let mastered = 0;
    for (const j of ALL_DIRECT_JAMOS) {
      const s = jamoStats[j];
      if (!s) continue;
      totalAttempts += s.attempts;
      totalHits += s.hits;
      if (s.attempts >= 8 && computeJamoMastery(s) >= 78) mastered++;
    }
    const overallAcc = totalAttempts > 0 ? Math.round((totalHits / totalAttempts) * 100) : 0;
    const avgCpm =
      sessions.length > 0
        ? Math.round(sessions.reduce((a, s) => a + s.cpm, 0) / sessions.length)
        : 0;
    const bestCpm =
      sessions.length > 0 ? Math.max(...sessions.map((s) => s.cpm)) : 0;
    const totalMin = Math.max(
      sessions.length > 0 ? 1 : 0,
      Math.round(streak.totalPracticeSec / 60)
    );
    return { overallAcc, avgCpm, bestCpm, mastered, totalMin, totalAttempts };
  }, [jamoStats, sessions, streak.totalPracticeSec]);

  const fingerStats = useMemo(() => {
    const map: Record<
      FingerId,
      { attempts: number; hits: number; latencyMs: number; samples: number }
    > = {
      'L-pinky': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'L-ring': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'L-middle': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'L-index': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'R-index': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'R-middle': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'R-ring': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      'R-pinky': { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
      thumb: { attempts: 0, hits: 0, latencyMs: 0, samples: 0 },
    };

    for (const [jamo, stat] of Object.entries(jamoStats)) {
      const m = JAMO_TO_KEY[jamo];
      if (!m) continue;
      const bucket = map[m.finger];
      bucket.attempts += stat.attempts;
      bucket.hits += stat.hits;
      bucket.latencyMs += stat.totalLatencyMs;
      bucket.samples += stat.latencySamples;
    }

    return FINGER_ORDER.map((f) => {
      const b = map[f];
      const acc = b.attempts > 0 ? Math.round((b.hits / b.attempts) * 100) : 0;
      const avgMs = b.samples > 0 ? Math.round(b.latencyMs / b.samples) : 0;
      return { finger: f, ...b, acc, avgMs };
    });
  }, [jamoStats]);

  const handBalance = useMemo(() => {
    let leftAtt = 0,
      leftHit = 0,
      leftMs = 0,
      leftSamples = 0;
    let rightAtt = 0,
      rightHit = 0,
      rightMs = 0,
      rightSamples = 0;

    for (const [jamo, stat] of Object.entries(jamoStats)) {
      const m = JAMO_TO_KEY[jamo];
      if (!m) continue;
      if (m.kind === 'consonant') {
        leftAtt += stat.attempts;
        leftHit += stat.hits;
        leftMs += stat.totalLatencyMs;
        leftSamples += stat.latencySamples;
      } else {
        rightAtt += stat.attempts;
        rightHit += stat.hits;
        rightMs += stat.totalLatencyMs;
        rightSamples += stat.latencySamples;
      }
    }
    return {
      consonantAcc: leftAtt > 0 ? Math.round((leftHit / leftAtt) * 100) : 0,
      consonantMs: leftSamples > 0 ? Math.round(leftMs / leftSamples) : 0,
      vowelAcc: rightAtt > 0 ? Math.round((rightHit / rightAtt) * 100) : 0,
      vowelMs: rightSamples > 0 ? Math.round(rightMs / rightSamples) : 0,
    };
  }, [jamoStats]);

  const weakest = useMemo(() => getWeakestJamos(jamoStats, undefined, 8), [jamoStats]);

  const inspectedBaseStat = jamoStats[selectedKey.jamo];
  const inspectedShiftStat = selectedKey.shiftJamo
    ? jamoStats[selectedKey.shiftJamo]
    : undefined;

  const renderSparkline = () => {
    const recent = [...sessions].slice(0, 24).reverse();
    if (recent.length < 2) {
      return (
        <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '24px 0', textAlign: 'center' }}>
          完成至少 2 轮练习后，这里将绘制你的 CPM 速度成长曲线
        </div>
      );
    }
    const w = 520;
    const h = 130;
    const padX = 16;
    const padY = 16;
    const maxCpm = Math.max(80, ...recent.map((s) => s.cpm)) * 1.1;
    const pts = recent.map((s, i) => {
      const x = padX + (i / (recent.length - 1)) * (w - padX * 2);
      const y = h - padY - (s.cpm / maxCpm) * (h - padY * 2);
      return { x, y, s };
    });
    const pathD = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`;

    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 145, display: 'block' }}>
        <path d={areaD} fill="var(--accent-soft)" />
        <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2">
              <title>{`${p.s.label}: ${p.s.cpm} CPM, ${p.s.accuracy}%`}</title>
            </circle>
          </g>
        ))}
      </svg>
    );
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hangul-review-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top KPI Strip */}
      <div className="stats-kpi-grid">
        <div className="panel-card">
          <span className="kpi-sub">平均速度</span>
          <span className="kpi-big accent">{overview.avgCpm}</span>
          <span className="kpi-sub">最高 {overview.bestCpm} CPM (타)</span>
        </div>
        <div className="panel-card">
          <span className="kpi-sub">综合正确率</span>
          <span className="kpi-big ok">{overview.overallAcc}%</span>
          <span className="kpi-sub">累计击键 {overview.totalAttempts} 次</span>
        </div>
        <div className="panel-card">
          <span className="kpi-sub">已掌握键位</span>
          <span className="kpi-big">
            {overview.mastered}
            <span style={{ fontSize: 16, color: 'var(--text-muted)' }}> / 33</span>
          </span>
          <span className="kpi-sub">含 Shift 紧音与双元音</span>
        </div>
        <div className="panel-card">
          <span className="kpi-sub">连续练习 / 总时长</span>
          <span className="kpi-big">{streak.days} 天</span>
          <span className="kpi-sub">累计约 {overview.totalMin} 分钟</span>
        </div>
      </div>

      {/* Interactive Heatmap Keyboard + Key Detail Inspector */}
      <section className="panel-card">
        <div className="section-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="section-title">2-Beolsik 键位熟练度热力图</h2>
            <p className="section-sub">点击键盘上任意按键，查看该韩文字母的精准速度、正确率与易混淆误触记录</p>
          </div>
        </div>

        <VirtualKeyboard
          mode="heatmap"
          jamoStats={jamoStats}
          selectedInspectCode={selectedKey.code}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        {/* Selected key detail box */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '12px 16px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              style={{
                fontFamily: 'var(--font-ko)',
                fontSize: 30,
                fontWeight: 700,
                width: 48,
                height: 48,
                borderRadius: 10,
                background: 'var(--surface)',
                border: '1px solid var(--border-strong)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {selectedKey.jamo}
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>
                QWERTY <span className="mono">{selectedKey.qwerty.toUpperCase()}</span> →{' '}
                <span style={{ fontFamily: 'var(--font-ko)' }}>{selectedKey.jamo}</span>
                {selectedKey.shiftJamo && (
                  <span style={{ color: 'var(--warn)', marginLeft: 8 }}>
                    Shift+{selectedKey.qwerty.toUpperCase()} → {selectedKey.shiftJamo}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                {FINGER_LABELS[selectedKey.finger].zh} ·{' '}
                {selectedKey.kind === 'consonant' ? '辅音 (左手)' : '元音 (右手)'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: 13 }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>熟练度</div>
              <div className="mono" style={{ fontWeight: 700, fontSize: 16 }}>
                {computeJamoMastery(inspectedBaseStat)}%
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>正确率</div>
              <div className="mono" style={{ fontWeight: 700, fontSize: 16 }}>
                {inspectedBaseStat && inspectedBaseStat.attempts > 0
                  ? `${Math.round((inspectedBaseStat.hits / inspectedBaseStat.attempts) * 100)}%`
                  : '—'}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>平均反应</div>
              <div className="mono" style={{ fontWeight: 700, fontSize: 16 }}>
                {inspectedBaseStat && inspectedBaseStat.latencySamples > 0
                  ? `${Math.round(
                      inspectedBaseStat.totalLatencyMs / inspectedBaseStat.latencySamples
                    )} ms`
                  : '—'}
              </div>
            </div>
            {selectedKey.shiftJamo && (
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>
                  Shift ({selectedKey.shiftJamo}) 熟练度
                </div>
                <div className="mono" style={{ fontWeight: 700, fontSize: 16 }}>
                  {computeJamoMastery(inspectedShiftStat)}%
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Two-Column Analytics: Per-Finger & Weakest Keys */}
      <div className="stats-two-col">
        <section className="panel-card">
          <div className="section-header" style={{ marginBottom: 4 }}>
            <div>
              <h3 className="section-title" style={{ fontSize: 16 }}>
                十指表现 & 左右手平衡
              </h3>
              <p className="section-sub">
                辅音（左手）：{handBalance.consonantAcc}% · {handBalance.consonantMs || '—'}ms
                {'  |  '}
                元音（右手）：{handBalance.vowelAcc}% · {handBalance.vowelMs || '—'}ms
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {fingerStats.map((fs) => (
              <div key={fs.finger} className="finger-bar-row">
                <span style={{ color: 'var(--text-secondary)' }}>
                  {FINGER_LABELS[fs.finger].short}
                </span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${fs.attempts > 0 ? fs.acc : 0}%`,
                      backgroundColor:
                        fs.acc >= 85
                          ? 'var(--ok)'
                          : fs.acc >= 65
                          ? 'var(--warn)'
                          : 'var(--err)',
                    }}
                  />
                </div>
                <span className="mono" style={{ textAlign: 'right', fontSize: 12 }}>
                  {fs.attempts > 0 ? `${fs.acc}%` : '—'}
                </span>
                <span
                  className="mono"
                  style={{ textAlign: 'right', fontSize: 12, color: 'var(--text-muted)' }}
                >
                  {fs.avgMs > 0 ? `${fs.avgMs}ms` : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-card">
          <div className="section-header" style={{ marginBottom: 4 }}>
            <div>
              <h3 className="section-title" style={{ fontSize: 16 }}>
                最需要强化的薄弱键位
              </h3>
              <p className="section-sub">根据错误率与按键延迟自动排序</p>
            </div>
            {weakest.length > 0 && (
              <button
                className="btn-primary"
                onClick={() => onDrillWeakKeys(weakest.slice(0, 5).map((w) => w.jamo))}
              >
                一键强化弱键 →
              </button>
            )}
          </div>

          {weakest.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '16px 0' }}>
              完成一轮练习后，系统会自动识别你最容易按错或犹豫的韩语键位。
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {weakest.map((w) => {
                const map = JAMO_TO_KEY[w.jamo];
                return (
                  <div
                    key={w.jamo}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: 9,
                      background: 'var(--bg-subtle)',
                      fontSize: 13,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong
                        style={{
                          fontFamily: 'var(--font-ko)',
                          fontSize: 18,
                          width: 24,
                          textAlign: 'center',
                        }}
                      >
                        {w.jamo}
                      </strong>
                      <span className="mono" style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        {map?.shift ? `Shift+${map.qwerty}` : map?.qwerty.toUpperCase()}
                      </span>
                      {w.topConfusion && (
                        <span style={{ fontSize: 11.5, color: 'var(--err)' }}>
                          常误按成 {w.topConfusion.typed}
                        </span>
                      )}
                    </div>
                    <div className="mono" style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      <span>熟练 {w.mastery}%</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {w.avgMs > 0 ? `${w.avgMs}ms` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* CPM Progress Chart + History Table */}
      <section className="panel-card">
        <div className="section-header" style={{ marginBottom: 4 }}>
          <div>
            <h3 className="section-title" style={{ fontSize: 16 }}>
              近期速度趋势与训练记录
            </h3>
            <p className="section-sub">全部数据仅存储在你的本地浏览器中，隐私零上传</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-secondary" onClick={exportJson}>
              导出 JSON 备份
            </button>
            {!confirmReset ? (
              <button
                className="btn-secondary"
                onClick={() => setConfirmReset(true)}
                style={{ color: 'var(--err)' }}
              >
                清空统计
              </button>
            ) : (
              <button
                className="btn-primary"
                style={{ background: 'var(--err)' }}
                onClick={() => {
                  onResetStats();
                  setConfirmReset(false);
                }}
              >
                确认清空？
              </button>
            )}
          </div>
        </div>

        {renderSparkline()}

        {sessions.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="history-table">
              <thead>
                <tr>
                  <th>练习项目</th>
                  <th>速度 (CPM)</th>
                  <th>正确率</th>
                  <th>击键数</th>
                  <th>用时</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 12).map((s) => (
                  <tr key={s.id}>
                    <td>{s.label}</td>
                    <td className="mono" style={{ fontWeight: 600, color: 'var(--accent)' }}>
                      {s.cpm} 타
                    </td>
                    <td className="mono">{s.accuracy}%</td>
                    <td className="mono">{s.strokes}</td>
                    <td className="mono">{s.durationSec}s</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {new Date(s.timestamp).toLocaleString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
