import React from 'react';
import { KEYBOARD_ROWS, STAGES } from '../engine/keymap';

interface GuideViewProps {
  onStartStage: (stage: 1 | 2 | 3 | 4 | 5) => void;
}

export const GuideView: React.FC<GuideViewProps> = ({ onStartStage }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="panel-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
          <div>
            <h2 className="section-title" style={{ fontSize: 20 }}>
              给英文盲打者的 2-Beolsik（두벌식）速成指南
            </h2>
            <p className="section-sub" style={{ marginTop: 4 }}>
              你已经拥有完整的 QWERTY 英文盲打肌肉记忆——韩语两套式键盘是世界上最符合人体工学、最有规律的布局，记住下面 4 条规律，30 分钟即可上手！
            </p>
          </div>
          <button className="btn-primary" onClick={() => onStartStage(1)}>
            从阶段 1 基准行开始练习 →
          </button>
        </div>
      </section>

      <div className="guide-grid">
        {/* Rule 1 */}
        <div className="panel-card">
          <span className="badge-pill" style={{ alignSelf: 'flex-start' }}>规律 1 · 左右分治</span>
          <h3 style={{ margin: 0, fontSize: 16 }}>左手全辅音，右手全元音</h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            韩文每个音节都是「辅音 + 元音 (+ 收音辅音)」，因此打韩语天然形成极有节奏感的<strong>左 → 右 → 左</strong>交替击键。
            唯一的小例外是下排中间的 <strong className="mono">B = ㅠ</strong>（在英文指法里通常用左手食指按，但属于元音）。
          </p>
        </div>

        {/* Rule 2 */}
        <div className="panel-card">
          <span className="badge-pill" style={{ alignSelf: 'flex-start' }}>规律 2 · 基准行秒记</span>
          <h3 style={{ margin: 0, fontSize: 16 }}>手位与英文完全一致（ASDF / JKL;）</h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            <strong>基准手位一毫米都不用改</strong>：左手放 <strong>A S D F</strong>（食指在凸点 <strong>F</strong>，向右伸按 <strong>G</strong>），右手放 <strong>J K L ;</strong>（食指仍在凸点 <strong>J</strong>，向左伸按 <strong>H</strong>）。
            右手基准行 <strong>H J K L</strong> 对应 <strong>ㅗ ㅓ ㅏ ㅣ</strong>，开口方向正好是「<strong>上 ㅗ · 左 ㅓ · 右 ㅏ · 竖 ㅣ</strong>」；
            左手 <strong>A S D F G</strong> 对应 <strong>ㅁ ㄴ ㅇ ㄹ ㅎ</strong>。
          </p>
          <div className="mnemonic-row">
            {[
              ['A', 'ㅁ'], ['S', 'ㄴ'], ['D', 'ㅇ'], ['F', 'ㄹ'], ['G', 'ㅎ'],
              ['H', 'ㅗ'], ['J', 'ㅓ'], ['K', 'ㅏ'], ['L', 'ㅣ'],
            ].map(([q, k]) => (
              <span key={q} className="key-pair-chip">
                <span className="key-pair-q">{q}</span>
                <span className="key-pair-k">{k}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Rule 3 */}
        <div className="panel-card">
          <span className="badge-pill" style={{ alignSelf: 'flex-start' }}>规律 3 · 纵向加一横</span>
          <h3 style={{ margin: 0, fontSize: 16 }}>上排元音就是基准行「加一笔」</h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            完全不需要死记右手上排！只要把手指<strong>向上伸一格</strong>，就是在原元音上多加一短横：
            <strong className="mono">H(ㅗ) → Y(ㅛ)</strong>，
            <strong className="mono">J(ㅓ) → U(ㅕ)</strong>，
            <strong className="mono">K(ㅏ) → I(ㅑ)</strong>。
            而右上角的 <strong>O(ㅐ) · P(ㅔ)</strong> 按 Shift 就是加一笔的 <strong>ㅒ · ㅖ</strong>！
          </p>
          <div className="mnemonic-row">
            {[
              ['Y / H', 'ㅛ / ㅗ'],
              ['U / J', 'ㅕ / ㅓ'],
              ['I / K', 'ㅑ / ㅏ'],
              ['O', 'ㅐ / ㅒ'],
              ['P', 'ㅔ / ㅖ'],
            ].map(([q, k]) => (
              <span key={q} className="key-pair-chip">
                <span className="key-pair-q">{q}</span>
                <span className="key-pair-k" style={{ fontSize: 14 }}>{k}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Rule 4 */}
        <div className="panel-card">
          <span className="badge-pill" style={{ alignSelf: 'flex-start' }}>规律 4 · 左手三排分工</span>
          <h3 style={{ margin: 0, fontSize: 16 }}>上排变紧音，下排全送气</h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            左手上排 <strong>Q W E R T = ㅂ ㅈ ㄷ ㄱ ㅅ</strong>，恰好是韩语全部 5 个能双写的松音——按住右手 <strong>Shift</strong> 就是 <strong>ㅃ ㅉ ㄸ ㄲ ㅆ</strong>！
            左手下排 <strong>Z X C V = ㅋ ㅌ ㅊ ㅍ</strong>，清一色是送气音！
          </p>
          <div className="mnemonic-row">
            {[
              ['Q', 'ㅂ', 'ㅃ'],
              ['W', 'ㅈ', 'ㅉ'],
              ['E', 'ㄷ', 'ㄸ'],
              ['R', 'ㄱ', 'ㄲ'],
              ['T', 'ㅅ', 'ㅆ'],
            ].map(([q, k, s]) => (
              <span key={q} className="key-pair-chip">
                <span className="key-pair-q">{q}</span>
                <span className="key-pair-k">{k}</span>
                <span className="key-pair-s">{s}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Compound Vowels & Double Batchim Cheat Sheet */}
      <section className="panel-card">
        <h3 className="section-title" style={{ fontSize: 16 }}>
          复合元音与双收音怎么打？（直接按书写顺序连续敲两键）
        </h3>
        <div className="mnemonic-row" style={{ gap: 10 }}>
          {[
            ['ㅘ', 'ㅗ+ㅏ', 'H + K'],
            ['ㅙ', 'ㅗ+ㅐ', 'H + O'],
            ['ㅚ', 'ㅗ+ㅣ', 'H + L'],
            ['ㅝ', 'ㅜ+ㅓ', 'N + J'],
            ['ㅞ', 'ㅜ+ㅔ', 'N + P'],
            ['ㅟ', 'ㅜ+ㅣ', 'N + L'],
            ['ㅢ', 'ㅡ+ㅣ', 'M + L'],
            ['ㄺ (닭)', 'ㄹ+ㄱ', 'F + R'],
            ['ㄶ (많)', 'ㄴ+ㅎ', 'S + G'],
            ['ㅄ (없)', 'ㅂ+ㅅ', 'Q + T'],
          ].map(([comp, parts, keys]) => (
            <span key={comp} className="key-pair-chip" style={{ padding: '6px 12px' }}>
              <span className="key-pair-k">{comp}</span>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{parts}</span>
              <span className="key-pair-q">{keys}</span>
            </span>
          ))}
        </div>
      </section>

      {/* 5-Stage Roadmap */}
      <section className="panel-card">
        <h3 className="section-title" style={{ fontSize: 16 }}>
          推荐 5 阶段训练路线（与顶部 L1 → L4 盲打辅助阶梯配合使用）
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {STAGES.map((st) => (
            <div
              key={st.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {st.title}{' '}
                  <span style={{ fontFamily: 'var(--font-ko)', color: 'var(--accent)', marginLeft: 6 }}>
                    {st.newJamos.join(' ')}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  {st.subtitle}
                </div>
              </div>
              <button className="btn-secondary" onClick={() => onStartStage(st.id)}>
                进入阶段 {st.id}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Full Key Reference */}
      <section className="panel-card">
        <h3 className="section-title" style={{ fontSize: 16 }}>
          完整 26 键对照速查表
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="mnemonic-row">
              {row.map((k) => (
                <span key={k.code} className="key-pair-chip">
                  <span className="key-pair-q">{k.qwerty.toUpperCase()}</span>
                  <span className="key-pair-k">{k.jamo}</span>
                  {k.shiftJamo && <span className="key-pair-s">{k.shiftJamo}</span>}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
