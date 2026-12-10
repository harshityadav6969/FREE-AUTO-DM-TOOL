import { useEffect, useRef } from 'react';

/** Two glowing tapes crossing the page in an X, with text crawling along each one. */

type Tape = { d: string; fill: string; ink: string; speed: number; text: string; width: number };

const UNIT_A = 'Every comment answered  ✦  Murmur  ✦  ';
const UNIT_B = 'Unlimited DMs for $4  ✦  Murmur  ✦  ';

// Two strips crossing once, in the middle: cream behind, Instagram gradient in front.
const TAPES: Tape[] = [
  { d: 'M -120 92 C 380 120, 1000 250, 1560 286', fill: 'url(#tp-yellow)', ink: '#2B1E00', speed: 30, text: UNIT_A, width: 48 },
  { d: 'M -120 292 C 420 262, 1040 128, 1560 96', fill: 'url(#tp-ig)', ink: '#FFFFFF', speed: -36, text: UNIT_B, width: 48 },
];

export default function TapeStripes({ className = '' }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = svg.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paths = TAPES.map((_, k) => root.querySelector<SVGTextPathElement>(`#tp-text-${k}`)!);
    const units = TAPES.map((_, k) => root.querySelector<SVGTextElement>(`#tp-unit-${k}`)!.getComputedTextLength() || 400);
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(root);
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || reduced) return;
      const t = (now - t0) / 1000;
      TAPES.forEach((tape, k) => {
        const u = units[k];
        const off = (((t * tape.speed) % u) + u) % u;
        paths[k].setAttribute('startOffset', String(off - u));
      });
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <div className={`pointer-events-none relative w-full overflow-hidden ${className}`} aria-hidden>
      <svg ref={svg} viewBox="0 30 1440 320" preserveAspectRatio="xMidYMid slice" className="size-full">
        <defs>
          <linearGradient id="tp-yellow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF6C9" />
            <stop offset=".5" stopColor="#FEDA75" />
            <stop offset="1" stopColor="#F4C24A" />
          </linearGradient>
          <linearGradient id="tp-ig" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FF8A3D" />
            <stop offset=".35" stopColor="#FF3B2F" />
            <stop offset=".7" stopColor="#D62976" />
            <stop offset="1" stopColor="#962FBF" />
          </linearGradient>
          <filter id="tp-glow" x="-10%" y="-80%" width="120%" height="260%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="tp-shadow" x="-10%" y="-80%" width="120%" height="260%">
            <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#000" floodOpacity=".75" />
          </filter>
          {TAPES.map((t, k) => <path key={k} id={`tp-path-${k}`} d={t.d} />)}
        </defs>

        {/* hidden single units, used to measure one repeat */}
        <g opacity="0">
          {TAPES.map((t, k) => <text key={k} id={`tp-unit-${k}`} className="tape-text">{t.text}</text>)}
        </g>

        {TAPES.map((t, k) => (
          <g key={k}>
            {/* soft coloured glow */}
            <use href={`#tp-path-${k}`} stroke={t.fill} strokeWidth={t.width + 14} fill="none" filter="url(#tp-glow)" opacity=".5" />
            {/* the tape itself; the front one casts a shadow on the one behind */}
            <use href={`#tp-path-${k}`} stroke={t.fill} strokeWidth={t.width} fill="none" filter={k > 0 ? 'url(#tp-shadow)' : undefined} />
            <use href={`#tp-path-${k}`} stroke="#fff" strokeOpacity=".4" strokeWidth="1.5" fill="none" transform={`translate(0 ${-t.width / 2 + 2.5})`} />
            <use href={`#tp-path-${k}`} stroke="#000" strokeOpacity=".18" strokeWidth="1.5" fill="none" transform={`translate(0 ${t.width / 2 - 2.5})`} />
            <text className="tape-text" fill={t.ink} dy="7.5">
              <textPath id={`tp-text-${k}`} href={`#tp-path-${k}`} startOffset="0">{t.text.repeat(8)}</textPath>
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
