import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Zap } from 'lucide-react';

type Item = { handle: string; text: string; kw: string | null; dm?: string; link?: string; hue: number };

const POOL: Item[] = [
  { handle: 'ananya.makes', text: 'need the preset LINK pls', kw: 'link', dm: 'Here you go, Ananya! The preset pack is inside.', link: 'Summer presets · 12 files', hue: 330 },
  { handle: 'kabir_eats', text: 'this looks unreal 😭', kw: null, hue: 20 },
  { handle: 'rohit.lifts', text: 'PLAN', kw: 'plan', dm: 'Your free 4-week plan is ready, Rohit.', link: '4-week strength plan', hue: 280 },
  { handle: 'mira.draws', text: 'how did you edit this', kw: null, hue: 45 },
  { handle: 'thestudio.co', text: 'what’s the price for brands?', kw: 'price', dm: 'Thanks for asking! Packages start at $49.', link: 'Rates & packages', hue: 350 },
  { handle: 'spam.bot.991', text: 'free link to win iphone', kw: 'skip', hue: 200 },
  { handle: 'neha.travels', text: 'link?? 🙏', kw: 'link', dm: 'Sent! The full itinerary is in here.', link: 'Bali itinerary · PDF', hue: 300 },
  { handle: 'dev.codes', text: 'saving this for later', kw: null, hue: 10 },
];

type Row = Item & { id: number };

/**
 * Live relay: comments stream into a frosted feed, the rules engine stamps
 * each one (matched / skipped), and a DM card writes itself for every match.
 */
export default function CommentToDm({ compact = false }: { compact?: boolean }) {
  const [rows, setRows] = useState<Row[]>(() => POOL.slice(0, 3).reverse().map((p, k) => ({ ...p, id: k })));
  const [dm, setDm] = useState<Row | null>({ ...POOL[0], id: 0 });
  const [typing, setTyping] = useState(false);
  const [sent, setSent] = useState(1284);
  const next = useRef(3);
  const id = useRef(3);

  useEffect(() => {
    const t = setInterval(() => {
      const item = POOL[next.current % POOL.length];
      next.current += 1;
      const row = { ...item, id: id.current++ };
      setRows((r) => [row, ...r].slice(0, compact ? 3 : 4));
      if (item.kw && item.kw !== 'skip') {
        setTyping(true);
        setTimeout(() => { setDm(row); setTyping(false); setSent((n) => n + 1); }, 900);
      }
    }, 2100);
    return () => clearInterval(t);
  }, [compact]);

  return (
    <div className={`relative mx-auto select-none ${compact ? 'w-[320px] pb-24' : 'w-[440px] max-w-full pb-28 pt-10'}`}>
      {/* Rule card */}
      {!compact && (
        <div className="glass absolute -left-6 top-0 z-20 rotate-[-4deg] rounded-2xl px-4 py-3 shadow-2xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">Rule · Summer reel</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-muted">if comment has</span>
            {['link', 'plan', 'price'].map((k) => <span key={k} className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-ink">{k}</span>)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
            <span className="text-muted">but not</span>
            <span className="rounded-md bg-coral/15 px-1.5 py-0.5 font-mono text-coral line-through decoration-coral/60">win</span>
          </div>
        </div>
      )}

      {/* Feed */}
      <div className="glass relative overflow-hidden rounded-[1.75rem] p-4 shadow-[0_40px_120px_-40px_rgba(214,41,118,.45)]">
        <div className="mb-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-[11px] font-medium text-ink">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-coral opacity-70" /><span className="relative inline-flex size-2 rounded-full bg-coral" /></span>
            Live comments
          </div>
          <span className="font-mono text-[10px] text-faint">{sent.toLocaleString()} DMs today</span>
        </div>

        <div className={`relative ${compact ? 'h-[198px]' : 'h-[268px]'}`}>
          <AnimatePresence initial={false}>
            {rows.map((r) => <CommentRow key={r.id} row={r} />)}
          </AnimatePresence>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-night/80 to-transparent" />
      </div>

      {/* DM card */}
      <div className={`absolute z-20 ${compact ? '-right-2 bottom-0 w-[250px]' : '-right-8 bottom-0 w-[290px]'} rotate-[3deg]`}>
        <div className="ig-ring !rounded-[1.4rem] shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]">
          <div className="rounded-[1.3rem] bg-night-2/95 p-3.5 backdrop-blur-xl">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] text-muted">
                <img src="/murmur-icon.svg" alt="" className="size-4 rounded-[5px]" />
                <span>DM to</span>
                <span className="font-semibold text-ink">{dm ? `@${dm.handle}` : '…'}</span>
              </div>
              <Zap className="size-3.5 text-ig-yellow" />
            </div>
            <AnimatePresence mode="wait">
              {typing || !dm ? (
                <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-[74px] items-center gap-1 pl-1">
                  {[0, 1, 2].map((k) => (
                    <motion.span key={k} className="size-1.5 rounded-full bg-muted" animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity, delay: k * 0.15 }} />
                  ))}
                </motion.div>
              ) : (
                <motion.div key={dm.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }}>
                  <p className="text-[13px] leading-snug text-ink">{dm.dm}</p>
                  <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2">
                    <div className="ig-gradient size-8 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-ink">{dm.link}</p>
                      <p className="text-[10px] text-faint">yourlink.co</p>
                    </div>
                    <ArrowUpRight className="size-4 text-muted" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

function CommentRow({ row }: { row: Row; key?: number }) {
  const [stamped, setStamped] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setStamped(true), 550);
    return () => clearTimeout(t);
  }, []);
  const skip = row.kw === 'skip';
  const hit = row.kw && !skip;
  const parts = hit ? row.text.split(new RegExp(`(${row.kw})`, 'i')) : [row.text];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -24, filter: 'blur(6px)' }}
      animate={{ opacity: stamped && !hit ? 0.42 : 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: 20, transition: { duration: 0.25 } }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="mb-2 flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5"
    >
      <div className="ig-ring shrink-0">
        <div className="grid size-8 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: `linear-gradient(135deg,hsl(${row.hue} 70% 45%),hsl(${row.hue + 40} 70% 30%))` }}>
          {row.handle[0].toUpperCase()}
        </div>
      </div>
      <div className="min-w-0 flex-1 text-[12.5px] leading-snug">
        <p className="font-semibold text-ink">{row.handle}</p>
        <p className="truncate text-muted">
          {parts.map((p, k) =>
            hit && p.toLowerCase() === row.kw ? (
              <span key={k} className={`rounded px-0.5 transition-colors duration-500 ${stamped ? 'bg-ig-yellow text-night' : ''}`}>{p}</span>
            ) : <span key={k}>{p}</span>
          )}
        </p>
      </div>
      <AnimatePresence>
        {stamped && (
          <motion.span
            initial={{ scale: 1.8, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: -6 }}
            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
              hit ? 'border-mint/50 text-mint' : skip ? 'border-coral/50 text-coral' : 'border-white/15 text-faint'
            }`}
          >
            {hit ? 'DM sent' : skip ? 'blocked' : 'no match'}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
