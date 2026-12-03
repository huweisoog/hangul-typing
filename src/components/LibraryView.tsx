import React, { useState } from 'react';
import { VOCAB_DECKS } from '../data/decks';
import { SENTENCE_PACKS } from '../data/sentences';
import { CustomEntry, parseCustomBilingualText } from '../services/storage';
import { speakKorean } from '../services/speech';

interface LibraryViewProps {
  customEntries: CustomEntry[];
  onSaveCustomEntries: (entries: CustomEntry[]) => void;
  onLaunchDeck: (deckId: string) => void;
  onLaunchSentencePack: (packId: string) => void;
  onLaunchCustom: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  customEntries,
  onSaveCustomEntries,
  onLaunchDeck,
  onLaunchSentencePack,
  onLaunchCustom,
}) => {
  const [rawText, setRawText] = useState(() =>
    customEntries
      .map((e) => (e.zh ? `${e.ko} | ${e.zh}` : e.ko))
      .join('\n')
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveAndPractice = (launchAfter: boolean) => {
    const parsed = parseCustomBilingualText(rawText);
    if (parsed.length === 0) return;
    onSaveCustomEntries(parsed);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
    if (launchAfter) {
      onLaunchCustom();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Vocabulary Decks */}
      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title">主题韩中词库（{VOCAB_DECKS.length} 套）</h2>
            <p className="section-sub">
              每个韩语词正下方带中文翻译与可选罗马音，边练键位边记高频词
            </p>
          </div>
        </div>

        <div className="card-grid">
          {VOCAB_DECKS.map((deck) => (
            <div key={deck.id} className="panel-card interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge-pill">{deck.badge}</span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {deck.items.length} 词
                </span>
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{deck.title}</h3>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {deck.subtitle}
                </p>
              </div>
              <div className="preview-chips">
                {deck.items.slice(0, 4).map((w) => (
                  <span
                    key={w.ko}
                    className="preview-chip"
                    onClick={() => speakKorean(w.ko)}
                    style={{ cursor: 'pointer' }}
                    title="点击听发音"
                  >
                    <strong style={{ fontFamily: 'var(--font-ko)' }}>{w.ko}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>{w.zh}</span>
                  </span>
                ))}
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                <button
                  className="btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => onLaunchDeck(deck.id)}
                >
                  开始练习
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bilingual Sentence Packs */}
      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title">场景双语句子库（{SENTENCE_PACKS.length} 套）</h2>
            <p className="section-sub">
              整句盲打 + 下方完整中文翻译 + 重点词汇拆解，练出真实韩语表达语感
            </p>
          </div>
        </div>

        <div className="card-grid">
          {SENTENCE_PACKS.map((pack) => (
            <div key={pack.id} className="panel-card interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge-pill">{pack.badge}</span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {pack.sentences.length} 句
                </span>
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{pack.title}</h3>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {pack.subtitle}
                </p>
              </div>
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--bg-subtle)',
                  fontSize: 12.5,
                }}
              >
                <div style={{ fontFamily: 'var(--font-ko)', fontWeight: 600, color: 'var(--text)' }}>
                  {pack.sentences[0].ko}
                </div>
                <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                  {pack.sentences[0].zh}
                </div>
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                <button
                  className="btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => onLaunchSentencePack(pack.id)}
                >
                  开始句子练习
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Bilingual Text Editor */}
      <section className="panel-card">
        <div className="section-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="section-title">自定义韩中双语练习本</h2>
            <p className="section-sub">
              粘贴你自己的韩语课本单词、歌词或台词。格式：每行一条，用 <code>|</code> 分隔韩语与中文翻译（不带翻译也支持），数据仅保存在本地浏览器。
            </p>
          </div>
        </div>

        <textarea
          className="custom-textarea"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={'안녕하세요 | 你好\n오늘도 좋은 하루 보내세요. | 祝你今天也度过美好的一天。'}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            已解析 {parseCustomBilingualText(rawText).length} 条练习内容
            {savedNotice && <strong style={{ color: 'var(--ok)', marginLeft: 8 }}>✓ 已保存到本地</strong>}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-secondary"
              onClick={() => handleSaveAndPractice(false)}
            >
              仅保存
            </button>
            <button
              className="btn-primary"
              onClick={() => handleSaveAndPractice(true)}
            >
              保存并立即开始打字 →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
