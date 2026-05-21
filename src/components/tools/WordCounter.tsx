'use client';

import { useMemo, useState } from 'react';

const SAMPLE = `Type or paste any text here.

FlowToolkit runs every count locally — your text never leaves the browser. Switch the read-time estimate based on your audience.`;

function countSyllables(word: string): number {
  // Rough English heuristic. Not perfect.
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const m = word.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

export function WordCounter() {
  const [text, setText] = useState(SAMPLE);
  const [wpm, setWpm] = useState(200);

  const stats = useMemo(() => {
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, '').length;
    const words = text.trim().length ? text.trim().split(/\s+/) : [];
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length).length;
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length).length;
    const lines = text === '' ? 0 : text.split(/\n/).length;
    const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);

    const longestWord = words.reduce((a, b) => (b.length > a.length ? b : a), '');
    const avgWord = words.length ? (charsNoSpace / words.length) : 0;
    const avgSentence = sentences ? (words.length / sentences) : 0;

    // Flesch reading ease (English-ish)
    const fre = sentences && words.length
      ? 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syllables / Math.max(1, words.length))
      : NaN;

    const readingSec = words.length / Math.max(1, wpm) * 60;
    const speakingSec = words.length / 130 * 60;

    return { chars, charsNoSpace, words: words.length, sentences, paragraphs, lines, longestWord, avgWord, avgSentence, fre, readingSec, speakingSec };
  }, [text, wpm]);

  function clear() { setText(''); }

  function fmtTime(sec: number): string {
    if (!Number.isFinite(sec) || sec <= 0) return '—';
    if (sec < 60) return `${Math.round(sec)}s`;
    const m = Math.floor(sec / 60);
    const s = Math.round(sec - m * 60);
    return s ? `${m}m ${s}s` : `${m}m`;
  }

  function freBucket(score: number): string {
    if (!Number.isFinite(score)) return '—';
    if (score >= 90) return 'Very easy';
    if (score >= 80) return 'Easy';
    if (score >= 70) return 'Fairly easy';
    if (score >= 60) return 'Standard';
    if (score >= 50) return 'Fairly difficult';
    if (score >= 30) return 'Difficult';
    return 'Very difficult';
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Text</p>
            <button onClick={clear} className="text-xs text-brand">Clear</button>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} className="input-base w-full h-96 resize-y" spellCheck />
        </div>

        <div className="space-y-3">
          <div className="card p-4 grid grid-cols-2 gap-3">
            <Stat label="Words"        value={stats.words.toLocaleString()} />
            <Stat label="Characters"   value={stats.chars.toLocaleString()} />
            <Stat label="No spaces"    value={stats.charsNoSpace.toLocaleString()} />
            <Stat label="Sentences"    value={stats.sentences.toLocaleString()} />
            <Stat label="Paragraphs"   value={stats.paragraphs.toLocaleString()} />
            <Stat label="Lines"        value={stats.lines.toLocaleString()} />
          </div>

          <div className="card p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'rgb(var(--ink-mute))' }}>Reading time</p>
            <div className="flex items-center gap-2">
              <input type="number" min={100} max={800} value={wpm} onChange={(e) => setWpm(parseInt(e.target.value) || 200)} className="input-base w-24" />
              <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>WPM</span>
              <span className="ml-auto text-lg font-bold">{fmtTime(stats.readingSec)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: 'rgb(var(--ink-mute))' }}>Speaking (130 WPM)</span>
              <span className="font-semibold">{fmtTime(stats.speakingSec)}</span>
            </div>
          </div>

          <div className="card p-4 space-y-2 text-xs" style={{ color: 'rgb(var(--ink-soft))' }}>
            <Row label="Avg word length"     value={stats.avgWord ? stats.avgWord.toFixed(1) : '—'} />
            <Row label="Avg words/sentence"  value={stats.avgSentence ? stats.avgSentence.toFixed(1) : '—'} />
            <Row label="Longest word"        value={stats.longestWord || '—'} />
            <Row label="Flesch reading ease" value={`${Number.isFinite(stats.fre) ? stats.fre.toFixed(1) : '—'} (${freBucket(stats.fre)})`} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider" style={{ color: 'rgb(var(--ink-mute))' }}>{label}</p>
      <p className="text-xl font-extrabold gradient-text">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span style={{ color: 'rgb(var(--ink-mute))' }}>{label}</span>
      <span className="font-semibold" style={{ color: 'rgb(var(--ink))' }}>{value}</span>
    </div>
  );
}
