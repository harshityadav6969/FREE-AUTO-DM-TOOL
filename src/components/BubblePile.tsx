import { useEffect, useRef, useState } from 'react';

/** A heap of little chat bubbles with faces that tumble in and get nudged by the cursor. */

const COLORS: [string, string][] = [
  ['#FEDA75', '#FF8A3D'], ['#FF8A3D', '#FF3B2F'], ['#FF5A7A', '#D62976'], ['#D62976', '#962FBF'],
  ['#B05CFF', '#962FBF'], ['#7C8BFF', '#4F5BD5'], ['#FFB199', '#FF6A3D'], ['#F4EFE8', '#CFC7BF'],
];

type Face = 0 | 1 | 2 | 3 | 4;

function Bubble({ c, face, flip, dots }: { c: [string, string]; face: Face; flip: boolean; dots: boolean }) {
  const id = `${c[0].slice(1)}${c[1].slice(1)}`;
  const ink = c[0] === '#F4EFE8' ? '#3A2E2A' : '#2A0F1F';
  return (
    <svg viewBox="0 0 100 96" className="size-full overflow-visible" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></linearGradient>
        <radialGradient id={`h${id}`} cx="0.3" cy="0.2" r="0.6"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <path d="M50 6C25 6 6 22 6 43c0 12 6 22 16 29l-4 16c-.5 2 1.6 3.4 3.2 2.3L36 79c4.4 1 9 1.6 14 1.6 25 0 44-16 44-37.3S75 6 50 6Z" fill={`url(#b${id})`} transform="translate(0 4)" opacity=".35" />
      <path d="M50 6C25 6 6 22 6 43c0 12 6 22 16 29l-4 16c-.5 2 1.6 3.4 3.2 2.3L36 79c4.4 1 9 1.6 14 1.6 25 0 44-16 44-37.3S75 6 50 6Z" fill={`url(#b${id})`} />
      <path d="M50 6C25 6 6 22 6 43c0 12 6 22 16 29l-4 16c-.5 2 1.6 3.4 3.2 2.3L36 79c4.4 1 9 1.6 14 1.6 25 0 44-16 44-37.3S75 6 50 6Z" fill={`url(#h${id})`} />
      <path d="M24 22c6-7 14-10 24-10" stroke="#fff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" fill="none" />
      <g transform={flip ? 'translate(100 0) scale(-1 1)' : undefined} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
        {dots ? (
          <g fill={ink} stroke="none"><circle cx="34" cy="44" r="5" /><circle cx="50" cy="44" r="5" /><circle cx="66" cy="44" r="5" /></g>
        ) : (
          <>
            {face === 0 && <><circle cx="38" cy="40" r="3.5" fill={ink} stroke="none" /><circle cx="62" cy="40" r="3.5" fill={ink} stroke="none" /><path d="M41 52q9 8 18 0" /></>}
            {face === 1 && <><path d="M33 41q5-5 10 0M57 41q5-5 10 0" /><path d="M42 52q8 6 16 0" /></>}
            {face === 2 && <><circle cx="38" cy="40" r="3.5" fill={ink} stroke="none" /><path d="M57 40h10" /><path d="M43 53q7 4 14 0" /></>}
            {face === 3 && <><path d="M33 39l8 3M67 39l-8 3" /><ellipse cx="50" cy="54" rx="5" ry="6" fill={ink} stroke="none" /></>}
            {face === 4 && <><ellipse cx="38" cy="41" rx="3.5" ry="5" fill={ink} stroke="none" /><ellipse cx="62" cy="41" rx="3.5" ry="5" fill={ink} stroke="none" /><path d="M44 53h12" /></>}
            <circle cx="28" cy="50" r="4" fill="#FF6A8A" fillOpacity=".45" stroke="none" />
            <circle cx="72" cy="50" r="4" fill="#FF6A8A" fillOpacity=".45" stroke="none" />
          </>
        )}
      </g>
    </svg>
  );
}

type Body = { x: number; y: number; px: number; py: number; r: number; a: number; va: number };

export default function BubblePile({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const [count, setCount] = useState(0);
  const specs = useRef<{ c: [string, string]; face: Face; flip: boolean; dots: boolean; s: number }[]>([]);

  useEffect(() => {
    const el = host.current!;
    const w0 = el.clientWidth;
    const n = Math.round(Math.min(46, Math.max(18, w0 / 30)));
    specs.current = Array.from({ length: n }, (_, k) => ({
      c: COLORS[k % COLORS.length],
      face: (k * 7 % 5) as Face,
      flip: k % 3 === 0,
      dots: k % 9 === 4,
      s: 0.75 + ((k * 37) % 10) / 22,
    }));
    setCount(n);
  }, []);

  useEffect(() => {
    if (!count) return;
    const el = host.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = el.clientWidth, H = el.clientHeight;
    const base = Math.max(34, Math.min(56, W / 22));
    const bodies: Body[] = specs.current.map((s, k) => {
      const r = base * s * 0.5;
      const x = r + Math.random() * (W - 2 * r);
      const y = reduced ? H - r - Math.random() * H * 0.4 : -r - k * 26 - Math.random() * 120;
      return { x, y, px: x + (Math.random() - 0.5) * 3, py: y, r, a: (Math.random() - 0.5) * 0.8, va: 0 };
    });

    const mouse = { x: -999, y: -999, active: false };
    const onMove = (e: PointerEvent) => { const b = el.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; mouse.active = true; };
    const onLeave = () => { mouse.active = false; };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    let started = reduced;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) started = true; running = e.isIntersecting; }, { threshold: 0.15 });
    let running = false;
    io.observe(el);
    const ro = new ResizeObserver(() => { W = el.clientWidth; H = el.clientHeight; });
    ro.observe(el);

    let raf = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      if (!running && started) { /* paused off-screen */ }
      if (!started || !running) return;
      for (const b of bodies) {
        const vx = (b.x - b.px) * 0.985, vy = (b.y - b.py) * 0.985;
        b.px = b.x; b.py = b.y;
        b.x += vx; b.y += vy + 0.45;
        b.a += b.va; b.va *= 0.9;
        if (mouse.active) {
          const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy), R = b.r + 46;
          if (d < R && d > 0.01) { const f = (R - d) / R * 2.4; b.x += dx / d * f; b.y += dy / d * f; b.va += (dx > 0 ? 1 : -1) * 0.004; }
        }
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
            const d2 = dx * dx + dy * dy;
            if (d2 < min * min && d2 > 0.0001) {
              const d = Math.sqrt(d2), o = (min - d) / 2, nx = dx / d, ny = dy / d;
              a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
              a.va -= nx * 0.002; b.va += nx * 0.002;
            }
          }
          if (a.y > H - a.r) { a.y = H - a.r; a.va += (a.x - a.px) * 0.004; }
          if (a.x < a.r) a.x = a.r;
          if (a.x > W - a.r) a.x = W - a.r;
        }
      }
      bodies.forEach((b, k) => {
        const node = els.current[k];
        if (node) node.style.transform = `translate3d(${b.x - b.r * 1.08}px, ${b.y - b.r * 1.08}px, 0) rotate(${b.a}rad)`;
      });
    };
    step();
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); };
  }, [count]);

  const base = typeof window !== 'undefined' ? Math.max(34, Math.min(56, (host.current?.clientWidth ?? 1200) / 22)) : 48;
  return (
    <div ref={host} className={`relative overflow-hidden ${className}`} aria-hidden>
      {specs.current.slice(0, count).map((s, k) => (
        <div
          key={k}
          ref={(n) => { els.current[k] = n; }}
          className="absolute left-0 top-0 will-change-transform"
          style={{ width: base * s.s * 1.08, height: base * s.s * 1.08, transform: 'translate3d(-200px,-200px,0)', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,.45))' }}
        >
          <Bubble c={s.c} face={s.face} flip={s.flip} dots={s.dots} />
        </div>
      ))}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-night to-transparent" />
    </div>
  );
}
