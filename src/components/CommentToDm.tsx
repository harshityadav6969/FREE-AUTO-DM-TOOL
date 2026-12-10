import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Check, ArrowUpRight } from 'lucide-react';

type Item = { handle: string; text: string; kw: string | null; dm?: string; link?: string; hue: number; story?: boolean };

const POOL: Item[] = [
  { handle: 'ananya.makes', text: 'need the preset LINK pls 🙏', kw: 'link', dm: 'Here you go, Ananya! The preset pack is inside ✨', link: 'Summer presets · 12 files', hue: 330, story: true },
  { handle: 'kabir_eats', text: 'this looks unreal 😭', kw: null, hue: 20 },
  { handle: 'rohit.lifts', text: 'PLAN', kw: 'plan', dm: 'Your free 4-week plan is ready, Rohit 💪', link: '4-week strength plan', hue: 280, story: true },
  { handle: 'mira.draws', text: 'how did you edit this??', kw: null, hue: 45 },
  { handle: 'thestudio.co', text: 'what’s the price for brands?', kw: 'price', dm: 'Thanks for asking! Packages start at $49 👇', link: 'Rates & packages', hue: 350 },
  { handle: 'win.free.iphone', text: 'free link to win iphone', kw: 'skip', hue: 200 },
  { handle: 'neha.travels', text: 'link?? planning my trip', kw: 'link', dm: 'Sent! The full Bali itinerary is in here 🌴', link: 'Bali itinerary · PDF', hue: 300, story: true },
];

type Row = Item & { id: number };
const SYS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const IG_OUT = 'linear-gradient(160deg, #8A3BFF 0%, #5B4FF5 45%, #3D7BF2 100%)';

function Avatar({ hue, letter, size = 32, story = false }: { hue: number; letter: string; size?: number; story?: boolean }) {
  const face = (
    <div className="grid place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(135deg,hsl(${hue} 70% 55%),hsl(${hue + 40} 65% 35%))` }}>{letter}</div>
  );
  return story ? <div className="ig-ring shrink-0"><div className="rounded-full bg-[#121212] p-[2px]">{face}</div></div> : <div className="shrink-0 p-[4px]">{face}</div>;
}

/** Instagram-style comments sheet: comments arrive, Murmur marks the ones it answered, and the DM appears. */
export default function CommentToDm({ compact = false }: { compact?: boolean }) {
  const [rows, setRows] = useState<Row[]>(() => POOL.slice(0, 3).reverse().map((p, k) => ({ ...p, id: k })));
  const [dm, setDm] = useState<Row | null>({ ...POOL[2], id: 99 });
  const [typing, setTyping] = useState(false);
  const next = useRef(3);
  const id = useRef(3);

  useEffect(() => {
    const t = setInterval(() => {
      const item = POOL[next.current % POOL.length];
      next.current += 1;
      const row = { ...item, id: id.current++ };
      setRows((r) => [row, ...r].slice(0, 3));
      if (item.kw && item.kw !== 'skip') {
        setTyping(true);
        setTimeout(() => { setDm(row); setTyping(false); }, 1100);
      }
    }, 2400);
    return () => clearInterval(t);
  }, []);

  return (
    <div className={`relative mx-auto select-none ${compact ? 'w-[320px] max-w-[calc(100vw-2.5rem)] pb-28' : 'w-[390px] max-w-full pb-32'}`} style={{ fontFamily: SYS }}>
      {/* Comments sheet */}
      <div className="relative overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#121212] shadow-[0_40px_100px_-30px_rgba(0,0,0,.9)]">
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/25" />
        <p className="pb-2.5 pt-2 text-center text-[15px] font-semibold text-white">Comments</p>
        <div className="flex items-center justify-center gap-1.5 border-b border-white/[0.08] pb-2.5 text-[11px] text-white/45">
          <span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#3BD16F] opacity-70" /><span className="relative inline-flex size-1.5 rounded-full bg-[#3BD16F]" /></span>
          Murmur is replying to <b className="font-semibold text-white/75">link · plan · price</b>
        </div>

        <div className={`relative px-3 pt-2 ${compact ? 'h-[222px]' : 'h-[240px]'}`}>
          <AnimatePresence initial={false}>
            {rows.map((r) => <CommentRow key={r.id} row={r} />)}
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#121212] to-transparent" />
        </div>

        {/* Reactions + composer, as in the app */}
        <div className="border-t border-white/[0.08] px-3 pb-3 pt-2">
          <div className="flex justify-between px-1 text-[19px]">
            {['❤️', '🙌', '🔥', '👏', '😢', '😍', '😮', '😂'].slice(0, compact ? 6 : 8).map((e) => <span key={e}>{e}</span>)}
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <div className="size-8 shrink-0 rounded-full bg-gradient-to-br from-[#FEDA75] to-[#D62976]" />
            <div className="flex-1 rounded-full border border-white/15 px-3.5 py-2 text-[13px] text-white/40">Add a comment…</div>
          </div>
        </div>
      </div>

      {/* DM, Instagram style */}
      <div className={`absolute z-20 ${compact ? 'bottom-0 right-0 w-[260px] max-w-[85%]' : '-right-6 bottom-0 w-[280px]'}`}>
        <div className="rounded-[22px] border border-white/[0.08] bg-[#1C1C1E]/95 p-3 shadow-[0_30px_70px_-20px_rgba(0,0,0,.95)] backdrop-blur-xl">
          <div className="mb-2.5 flex items-center gap-2">
            {dm ? <Avatar hue={dm.hue} letter={dm.handle[0].toUpperCase()} size={24} /> : <div className="size-8" />}
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-white">{dm ? dm.handle : '…'}</p>
              <p className="text-[10.5px] text-white/45">Direct message · now</p>
            </div>
          </div>
          <AnimatePresence mode="wait">
            {typing || !dm ? (
              <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-[84px] items-start justify-end">
                <div className="flex gap-1 rounded-[18px] px-3.5 py-3" style={{ background: IG_OUT }}>
                  {[0, 1, 2].map((k) => <motion.span key={k} className="size-1.5 rounded-full bg-white" animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.15 }} />)}
                </div>
              </motion.div>
            ) : (
              <motion.div key={dm.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }} className="flex flex-col items-end gap-1">
                <div className="max-w-[92%] rounded-[18px] rounded-br-[6px] px-3.5 py-2 text-[13px] leading-snug text-white" style={{ background: IG_OUT }}>{dm.dm}</div>
                <div className="flex w-[92%] items-center gap-2.5 rounded-[14px] bg-[#2C2C2E] p-2">
                  <div className="ig-gradient size-8 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-white">{dm.link}</p>
                    <p className="text-[10.5px] text-white/45">yourlink.co</p>
                  </div>
                  <ArrowUpRight className="size-4 text-white/50" />
                </div>
                <p className="pr-1 text-[10.5px] text-white/40">Seen</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function CommentRow({ row }: { row: Row; key?: number }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 700);
    return () => clearTimeout(t);
  }, []);
  const skip = row.kw === 'skip';
  const hit = Boolean(row.kw) && !skip;
  const parts = hit ? row.text.split(new RegExp(`(${row.kw})`, 'i')) : [row.text];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className="flex gap-2.5 py-2"
    >
      <Avatar hue={row.hue} letter={row.handle[0].toUpperCase()} story={row.story} />
      <div className="min-w-0 flex-1 leading-snug">
        <p className="text-[12.5px] text-white">
          <span className="font-semibold">{row.handle}</span> <span className="text-white/40">now</span>
        </p>
        <p className="truncate text-[13.5px] text-white/90">
          {parts.map((p, k) => (hit && p.toLowerCase() === row.kw ? <span key={k} className="font-semibold text-white underline decoration-[#D62976] decoration-2 underline-offset-2">{p}</span> : <span key={k}>{p}</span>))}
        </p>
        <div className="mt-1 flex items-center gap-2 text-[11.5px] font-medium text-white/45">
          <span>Reply</span>
          <AnimatePresence>
            {done && hit && (
              <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-1 text-[#4F9CF9]">
                <Check className="size-3" strokeWidth={3} /> Sent in DM
              </motion.span>
            )}
            {done && skip && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-white/35">Skipped · spam word</motion.span>}
          </AnimatePresence>
        </div>
      </div>
      <Heart className="mt-2 size-3.5 shrink-0 text-white/45" />
    </motion.div>
  );
}
