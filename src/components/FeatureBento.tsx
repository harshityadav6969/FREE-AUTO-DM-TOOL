import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'motion/react';
import { Check, X, ShieldCheck, Play } from 'lucide-react';

const IG_OUT = 'linear-gradient(160deg, #8A3BFF 0%, #5B4FF5 45%, #3D7BF2 100%)';

/** Counts up while `on`, so off-screen cards cost nothing. */
function useTick(ms: number, on: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setN((v) => v + 1), ms);
    return () => clearInterval(t);
  }, [ms, on]);
  return n;
}

/* ---------- the little live scenes ---------- */

const WORDS = ['link pls', 'PRICE?', '😍😍😍', 'kitna hai?', 'send it 🙏', 'guide'];
function AnyWord({ on }: { on: boolean }) {
  const n = useTick(2200, on);
  const w = WORDS[n % WORDS.length];
  return (
    <div className="flex h-full items-center justify-center gap-3 sm:gap-5">
      <div className="w-[46%] max-w-[210px] rounded-2xl border border-white/10 bg-white/[0.04] p-3">
        <p className="text-[11px] text-faint">New comment</p>
        <AnimatePresence mode="wait">
          <motion.p key={n} initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }} transition={{ duration: 0.35 }} className="mt-1 truncate text-[15px] font-semibold text-ink">
            {w}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="relative h-px w-10 shrink-0 overflow-hidden bg-white/10 sm:w-16">
        <motion.span key={n} className="absolute inset-y-0 w-6 bg-gradient-to-r from-transparent via-[#FF9EC4] to-transparent" initial={{ x: -24 }} animate={{ x: 80 }} transition={{ duration: 0.5, delay: 0.2 }} />
      </div>
      <motion.div key={n} initial={{ opacity: 0.4, scale: 0.88 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35, type: 'spring', stiffness: 420, damping: 20 }} className="w-[40%] max-w-[180px] rounded-2xl rounded-br-md px-3 py-2.5 text-[12.5px] leading-snug text-white" style={{ background: IG_OUT }}>
          Here you go! ✨<span className="mt-1 flex items-center gap-1 text-[10.5px] text-white/75"><Check className="size-3" strokeWidth={3} /> DM sent</span>
        </motion.div>
    </div>
  );
}

function Unlimited({ on }: { on: boolean }) {
  const n = useTick(140, on);
  const count = 12480 + n * 3 + ((n * 7) % 5);
  return (
    <div className="flex h-full flex-col items-start justify-center">
      <svg viewBox="0 0 100 40" className="h-9 w-24" fill="none">
        <path d="M50 20c-8-10-14-14-22-14a14 14 0 1 0 0 28c8 0 14-4 22-14s14-14 22-14a14 14 0 1 1 0 28c-8 0-14-4-22-14z" stroke="rgba(255,255,255,.1)" strokeWidth="5" />
        <path d="M50 20c-8-10-14-14-22-14a14 14 0 1 0 0 28c8 0 14-4 22-14s14-14 22-14a14 14 0 1 1 0 28c-8 0-14-4-22-14z" stroke="url(#fb-inf)" strokeWidth="5" strokeLinecap="round" strokeDasharray="40 160" className="animate-[fb-dash_2.4s_linear_infinite]" />
        <defs><linearGradient id="fb-inf" x1="0" x2="1"><stop stopColor="#FEDA75" /><stop offset=".5" stopColor="#FF3B2F" /><stop offset="1" stopColor="#962FBF" /></linearGradient></defs>
      </svg>
      <p className="mt-2 font-display text-4xl tabular-nums text-ink">{count.toLocaleString('en-US')}</p>
      <p className="text-xs text-faint">DMs sent this month · no cap</p>
    </div>
  );
}

const MATCHES = [
  { t: 'LINK', ok: true },
  { t: 'link??', ok: true },
  { t: 'free iphone link', ok: false },
];
function Smart({ on }: { on: boolean }) {
  const n = useTick(650, on);
  const shown = n % 6; // 0..2 reveal, then hold
  return (
    <div className="flex h-full flex-col justify-center gap-1.5">
      {MATCHES.map((m, k) => (
        <div key={m.t} className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-[12.5px]">
          <span className={m.ok ? 'text-ink' : 'text-faint line-through decoration-white/30'}>{m.t}</span>
          <AnimatePresence>
            {shown > k && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 20 }} className={`grid size-5 place-items-center rounded-full ${m.ok ? 'bg-mint/15 text-mint' : 'bg-coral/15 text-coral'}`}>
                {m.ok ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

const REPLIES = ['Sent! Check your DMs 💌', 'Done ✅ look in your inbox', 'In your DMs 👀', 'Just sent it, enjoy ✨'];
function Rotate({ on }: { on: boolean }) {
  const n = useTick(1700, on);
  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-[11px] text-faint">Public reply #{(n % REPLIES.length) + 1}</p>
      <div className="relative mt-1.5 h-10 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div key={n} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} className="absolute inset-x-0 top-0 rounded-2xl bg-white/[0.06] px-3 py-2 text-[13px] text-ink">
            {REPLIES[n % REPLIES.length]}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-2 flex gap-1">
        {REPLIES.map((_, k) => <span key={k} className={`h-1 rounded-full transition-all duration-500 ${k === n % REPLIES.length ? 'w-5 bg-coral' : 'w-1.5 bg-white/15'}`} />)}
      </div>
    </div>
  );
}

function DmKeyword({ on }: { on: boolean }) {
  const n = useTick(900, on);
  const step = n % 6; // 0 incoming, 1-2 typing, 3-5 reply
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 text-[12.5px]">
      <motion.div key={`in-${Math.floor(n / 6)}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="self-start rounded-2xl rounded-bl-md bg-[#2C2C2E] px-3 py-1.5 text-white">PRICE</motion.div>
      <div className="h-8 self-end">
        <AnimatePresence mode="wait">
          {step >= 1 && step <= 2 && (
            <motion.div key="dots" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-1 rounded-2xl px-3 py-2.5" style={{ background: IG_OUT }}>
              {[0, 1, 2].map((k) => <motion.span key={k} className="size-1.5 rounded-full bg-white" animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 0.8, repeat: Infinity, delay: k * 0.15 }} />)}
            </motion.div>
          )}
          {step >= 3 && (
            <motion.div key="reply" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="rounded-2xl rounded-br-md px-3 py-1.5 text-white" style={{ background: IG_OUT }}>
              Starts at $49, here’s the menu 👇
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Safe() {
  return (
    <div className="flex h-full items-center gap-4">
      <div className="relative grid size-14 shrink-0 place-items-center">
        {[0, 1].map((k) => <span key={k} className="absolute inset-0 rounded-full border border-mint/40 animate-[fb-ping_2.4s_ease-out_infinite]" style={{ animationDelay: `${k * 1.2}s` }} />)}
        <div className="grid size-12 place-items-center rounded-full bg-mint/10"><ShieldCheck className="size-6 text-mint" /></div>
      </div>
      <ul className="space-y-1 text-[12px] text-muted">
        {['Official API', '1 reply each', 'No duplicates'].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="size-3 text-mint" strokeWidth={3} />{t}</li>)}
      </ul>
    </div>
  );
}

function PerReel({ on }: { on: boolean }) {
  const n = useTick(1800, on);
  const all = n % 2 === 1;
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <div className="flex items-center gap-2 text-[11.5px]">
        <span className={all ? 'text-faint' : 'text-ink'}>This reel</span>
        <span className="relative h-5 w-9 rounded-full bg-white/10">
          <motion.span className="absolute top-0.5 size-4 rounded-full bg-gradient-to-br from-[#FF8A3D] to-[#D62976]" animate={{ left: all ? 18 : 2 }} transition={{ type: 'spring', stiffness: 400, damping: 28 }} />
        </span>
        <span className={all ? 'text-ink' : 'text-faint'}>All reels</span>
      </div>
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((k) => {
          const lit = all || k === 1;
          return (
            <motion.div key={k} animate={{ opacity: lit ? 1 : 0.3, scale: lit ? 1 : 0.94 }} transition={{ duration: 0.35, delay: all ? k * 0.06 : 0 }} className={`grid h-12 flex-1 place-items-center rounded-lg ${lit ? 'ig-gradient' : 'bg-white/10'}`}>
              <Play className="size-3.5 fill-white text-white" />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- card shell with a cursor spotlight ---------- */

function Card({ title, body, wide, index, children }: { title: string; body: string; wide?: boolean; index: number; children: (on: boolean) => ReactNode; key?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-10% 0px' });
  const reduced = useReducedMotion();
  const on = inView && !reduced;
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
      className={`group relative rounded-3xl bg-white/[0.07] p-px transition-transform duration-300 hover:-translate-y-1 ${wide ? 'md:col-span-2' : ''}`}
    >
      {/* border glow that follows the cursor */}
      <div className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: 'radial-gradient(260px circle at var(--mx) var(--my), rgba(255,138,61,.7), rgba(214,41,118,.45) 40%, transparent 70%)' }} />
      <div className="relative h-full overflow-hidden rounded-[23px] bg-[#0E0B0F] p-6">
        <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: 'radial-gradient(320px circle at var(--mx) var(--my), rgba(214,41,118,.12), transparent 65%)' }} />
        <div className="relative h-[120px]">{children(on)}</div>
        <h3 className="relative mt-5 text-lg font-semibold text-ink">{title}</h3>
        <p className="relative mt-1.5 text-sm text-muted">{body}</p>
      </div>
    </motion.div>
  );
}

const ITEMS: { title: string; body: string; wide?: boolean; scene: (on: boolean) => ReactNode }[] = [
  { title: 'Any-word triggers', body: 'Reply to every single comment, or only keywords. Your call, per reel.', wide: true, scene: (on) => <AnyWord on={on} /> },
  { title: 'Unlimited DMs', body: 'No message caps on Pro. $4, flat.', scene: (on) => <Unlimited on={on} /> },
  { title: 'Smart matching', body: 'Multiple keywords, exact word or contains, exclude words, emoji-safe.', scene: (on) => <Smart on={on} /> },
  { title: 'Public replies that rotate', body: 'Murmur rotates your replies so it never looks like a bot.', scene: (on) => <Rotate on={on} /> },
  { title: 'DM keyword replies', body: 'Someone DMs “PRICE”? They get an instant answer too.', scene: (on) => <DmKeyword on={on} /> },
  { title: 'Safe by design', body: 'Official Instagram API, one reply per comment, duplicate protection.', scene: () => <Safe /> },
  { title: 'Per-reel or global', body: 'Different message on every reel, or one rule for everything.', scene: (on) => <PerReel on={on} /> },
];

export default function FeatureBento() {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2 lg:grid-cols-4">
      {ITEMS.map((it, k) => (
        <Card key={it.title} title={it.title} body={it.body} wide={it.wide} index={k}>{it.scene}</Card>
      ))}
    </div>
  );
}
