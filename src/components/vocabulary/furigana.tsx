/** Tampilkan kata dengan furigana (<ruby>) bila kata memakai kanji; kana murni ditampilkan apa adanya. */
export function Furigana({ word, reading, className }: { word: string; reading: string; className?: string }) {
  if (word === reading) return <span lang="ja" className={className}>{word}</span>;
  return (
    <ruby lang="ja" className={className}>
      {word}
      <rp>(</rp><rt>{reading}</rt><rp>)</rp>
    </ruby>
  );
}
