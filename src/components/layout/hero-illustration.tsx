/** Lapisan-lapisan ilustrasi hero (SVG murni, dekoratif). Dipakai HeroIllustration dan AuthScene (parallax). */
export const PETAL_PATH = "M0 0 C 8 -10 22 -6 20 6 C 18 18 4 20 0 12 C -4 20 -18 18 -20 6 C -22 -6 -8 -10 0 0 Z";
export const STATIC_PETALS: [number, number, number][] = [[60, 70, -20], [330, 40, 25], [380, 150, 10], [40, 190, 35], [300, 240, -15], [120, 30, 15]];

export const HeroSun = () => <circle cx="220" cy="170" r="110" fill="#E85D5D" opacity="0.92" />;
export const HeroRange = () => <path d="M0 330 L150 190 L190 225 L235 150 L290 215 L335 180 L440 330 Z" fill="#8f8a80" opacity="0.35" />;
export const HeroMountain = () => (
  <>
    <path d="M70 340 L220 120 L370 340 Z" fill="#3b4a5a" />
    <path d="M220 120 L186 170 L205 160 L220 182 L236 160 L254 170 Z" fill="#FFF8ED" />
  </>
);
export const HeroGround = () => <rect x="0" y="330" width="440" height="70" fill="#8BC9A8" opacity="0.55" />;
export const HeroTorii = () => (
  <g fill="#252525">
    <rect x="300" y="255" width="9" height="85" rx="2" />
    <rect x="352" y="255" width="9" height="85" rx="2" />
    <rect x="288" y="244" width="85" height="11" rx="3" fill="#C94545" />
    <path d="M280 236 Q330 252 381 236 L381 246 Q330 262 280 246 Z" fill="#C94545" />
    <rect x="300" y="274" width="61" height="7" rx="2" fill="#C94545" />
  </g>
);
export const HeroPetals = () => (
  <>
    {STATIC_PETALS.map(([x, y, r], i) => (
      <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d={PETAL_PATH} fill="#F4B6C2" />
    ))}
  </>
);

/** Ilustrasi hero: Gunung Fuji, matahari terbit, torii, dan kelopak sakura. */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 440 400" role="img" aria-label="Ilustrasi Gunung Fuji, torii, dan bunga sakura" className={className}>
      <HeroSun />
      <HeroRange />
      <HeroMountain />
      <HeroGround />
      <HeroTorii />
      <HeroPetals />
    </svg>
  );
}
