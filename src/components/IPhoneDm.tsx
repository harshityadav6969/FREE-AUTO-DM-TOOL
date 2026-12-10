import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ChevronLeft, Phone, Video, Camera, Mic, Image as ImageIcon, Smile } from 'lucide-react';

type Scene = { handle: string; name: string; hue: number; comment: string; reply: string; card: string; sub: string; thanks: string };

const SCENES: Scene[] = [
  { handle: 'ananya.makes', name: 'Ananya', hue: 330, comment: 'need the preset LINK pls 🙏', reply: 'Hey Ananya! Here’s the preset pack you asked for ✨', card: 'Summer presets · 12 files', sub: 'yourlink.co', thanks: 'omg thank youuu ❤️' },
  { handle: 'rohit.lifts', name: 'Rohit', hue: 260, comment: 'PLAN', reply: 'Your free 4-week strength plan is ready 💪', card: '4-week strength plan', sub: 'yourlink.co/plan', thanks: 'starting monday 🔥' },
  { handle: 'thestudio.co', name: 'The Studio', hue: 20, comment: 'what’s the price for brands?', reply: 'Thanks for asking! Brand packages start at $49 👇', card: 'Rates & packages', sub: 'yourlink.co/rates', thanks: 'perfect, booking now' },
];

const IG_OUT = 'linear-gradient(160deg, #8A3BFF 0%, #5B4FF5 45%, #3D7BF2 100%)';
const SYS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function Avatar({ hue, size = 28, letter }: { hue: number; size?: number; letter: string }) {
  return (
    <div className="grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg,hsl(${hue} 75% 58%),hsl(${hue + 40} 70% 38%))` }}>
      {letter}
    </div>
  );
}

/** A tilting 3D iPhone running an Instagram-style DM thread that writes itself. */
export default function IPhoneDm({ className = '', interactive = true }: { className?: string; interactive?: boolean }) {
  const [i, setI] = useState(0);
  const [step, setStep] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setStep(0);
    const at = [300, 1300, 2000, 2800, 3500, 4300, 5400];
    const timers = at.map((ms, k) => setTimeout(() => setStep(k + 1), ms));
    timers.push(setTimeout(() => setI((n) => (n + 1) % SCENES.length), 8200));
    return () => timers.forEach(clearTimeout);
  }, [i]);

  // Mouse tilt
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [12, -6]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-26, -6]), { stiffness: 120, damping: 18 });
  const sheenBg = useTransform(mx, [-1, 1], [10, 70], { clamp: true });
  const sheen = useTransform(sheenBg, (x) => `linear-gradient(115deg, transparent ${x - 18}%, rgba(255,255,255,.18) ${x}%, transparent ${x + 18}%)`);
  useEffect(() => {
    if (!interactive) return;
    const on = (e: PointerEvent) => { mx.set((e.clientX / window.innerWidth) * 2 - 1); my.set((e.clientY / window.innerHeight) * 2 - 1); };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [interactive, mx, my]);

  const s = SCENES[i];

  return (
    <div ref={wrap} className={`relative ${className}`} style={{ perspective: 1400 }}>
      <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }} className="relative mx-auto w-[300px]">
        {/* Side buttons */}
        <span className="absolute -left-[3px] top-[110px] h-7 w-[4px] rounded-l bg-[#3b3b40]" />
        <span className="absolute -left-[3px] top-[160px] h-12 w-[4px] rounded-l bg-[#3b3b40]" />
        <span className="absolute -left-[3px] top-[222px] h-12 w-[4px] rounded-l bg-[#3b3b40]" />
        <span className="absolute -right-[3px] top-[180px] h-20 w-[4px] rounded-r bg-[#3b3b40]" />

        {/* Titanium frame with faux depth */}
        <div
          className="relative rounded-[3.1rem] p-[11px]"
          style={{
            background: 'linear-gradient(145deg,#5a5a60 0%,#2a2a2e 30%,#1b1b1e 60%,#45454b 100%)',
            boxShadow: '1px 1px 0 #4a4a50, 2px 2px 0 #3d3d42, 3px 3px 0 #333338, 4px 4px 0 #2a2a2e, 5px 5px 0 #222225, 6px 6px 0 #1b1b1e, 40px 60px 90px -20px rgba(0,0,0,.75), 0 0 80px -10px rgba(214,41,118,.35), inset 0 0 0 1px rgba(255,255,255,.12)',
          }}
        >
          <div className="relative h-[600px] overflow-hidden rounded-[2.45rem] bg-white" style={{ fontFamily: SYS }}>
            {/* Status bar + dynamic island */}
            <div className="relative z-20 flex h-11 items-center justify-between bg-white px-7 pt-1 text-[13px] font-semibold text-black">
              <span>4:28</span>
              <span className="flex items-center gap-1">
                <span className="flex items-end gap-[2px]">{[4, 6, 8, 10].map((h) => <span key={h} className="w-[3px] rounded-sm bg-black" style={{ height: h }} />)}</span>
                <span className="ml-1 h-[11px] w-[22px] rounded-[3px] border border-black/50 p-[1px]"><span className="block h-full w-[75%] rounded-[2px] bg-black" /></span>
              </span>
            </div>
            <div className="absolute left-1/2 top-2.5 z-30 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />

            {/* Notification banner */}
            <AnimatePresence>
              {step >= 1 && step < 3 && (
                <motion.div
                  key={`n${i}`}
                  initial={{ y: -80, opacity: 0, scale: 0.96 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -80, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  className="absolute inset-x-2.5 top-12 z-40 flex items-center gap-2.5 rounded-[1.1rem] bg-[#F2F2F4]/90 p-2.5 shadow-[0_8px_30px_rgba(0,0,0,.18)] backdrop-blur-xl"
                >
                  <div className="ig-gradient grid size-8 shrink-0 place-items-center rounded-[9px]">
                    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="white" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="white" /></svg>
                  </div>
                  <div className="min-w-0 text-[11.5px] leading-tight text-black">
                    <p className="font-semibold">New comment</p>
                    <p className="truncate text-black/70"><b className="font-semibold text-black">{s.handle}</b> {s.comment}</p>
                  </div>
                  <span className="ml-auto self-start text-[10px] text-black/45">now</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Chat header */}
            <div className="relative z-20 flex items-center gap-2.5 border-b border-black/[0.06] bg-white px-3 pb-2.5 pt-1 text-black">
              <ChevronLeft className="size-6" strokeWidth={2.2} />
              <div className="relative">
                <Avatar hue={s.hue} size={30} letter={s.name[0]} />
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white bg-[#3BD16F]" />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[15px] font-semibold">{s.name}</p>
                <p className="text-[11px] text-black/50">{s.handle}</p>
              </div>
              <Phone className="size-[22px]" strokeWidth={1.8} />
              <Video className="ml-3 size-6" strokeWidth={1.8} />
            </div>

            {/* Thread */}
            <motion.div key={i} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="relative z-0 flex h-[440px] flex-col justify-end gap-1 overflow-hidden px-3 pb-3 text-[14px] text-black [mask-image:linear-gradient(180deg,transparent,#000_28px)]">
                <div className="mb-auto flex shrink-0 flex-col items-center pt-6 text-center">
                  <Avatar hue={s.hue} size={78} letter={s.name[0]} />
                  <p className="mt-2 text-[16px] font-semibold">{s.name}</p>
                  <p className="text-[12px] text-black/55">{s.handle} · Instagram</p>
                  <p className="text-[12px] text-black/55">1.2K followers · 48 posts</p>
                  <p className="text-[12px] text-black/55">You follow each other on Instagram</p>
                  <span className="mt-2.5 rounded-lg bg-[#EFEFEF] px-3.5 py-1.5 text-[12px] font-semibold">View profile</span>
                  <span className="mt-5 text-[11px] text-black/45">4:27 PM</span>
                </div>

                <Bubble show={step >= 2} side="out" meta>
                  <div className="mb-1 flex flex-col items-end">
                    <span className="mb-1 text-[11px] text-black/50">You replied to their comment</span>
                    <span className="max-w-[200px] truncate rounded-2xl border-l-[3px] border-black/15 bg-[#EFEFEF] px-3 py-1.5 text-[12.5px] text-black/70">{s.comment}</span>
                  </div>
                </Bubble>
                <Bubble show={step >= 3} side="out">
                  <div className="max-w-[215px] rounded-[1.3rem] px-3.5 py-2 leading-snug text-white" style={{ background: IG_OUT }}>{s.reply}</div>
                </Bubble>
                <Bubble show={step >= 4} side="out">
                  <div className="w-[200px] overflow-hidden rounded-[1.1rem] bg-[#EFEFEF]">
                    <div className="ig-gradient h-[84px] w-full opacity-90" />
                    <div className="px-3 py-2">
                      <p className="truncate text-[13px] font-semibold">{s.card}</p>
                      <p className="text-[11px] text-black/50">{s.sub}</p>
                    </div>
                  </div>
                </Bubble>
                {step >= 5 && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="self-end pr-1 text-[11px] text-black/45">Seen</motion.p>}

                <AnimatePresence mode="wait">
                  {step === 6 && (
                    <motion.div key="typing" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-end gap-1.5">
                      <Avatar hue={s.hue} size={24} letter={s.name[0]} />
                      <div className="flex gap-1 rounded-[1.3rem] bg-[#EFEFEF] px-3.5 py-3">
                        {[0, 1, 2].map((k) => <motion.span key={k} className="size-[6px] rounded-full bg-black/40" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: k * 0.18 }} />)}
                      </div>
                    </motion.div>
                  )}
                  {step >= 7 && (
                    <motion.div key="thanks" initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 26 }} className="flex items-end gap-1.5">
                      <Avatar hue={s.hue} size={24} letter={s.name[0]} />
                      <div className="max-w-[200px] rounded-[1.3rem] bg-[#EFEFEF] px-3.5 py-2 leading-snug">{s.thanks}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
            </motion.div>

            {/* Composer */}
            <div className="absolute inset-x-0 bottom-0 z-10 bg-white px-3 pb-5 pt-1.5">
              <div className="flex items-center gap-2 rounded-full bg-[#EFEFEF] py-1.5 pl-1.5 pr-3.5">
                <span className="grid size-8 place-items-center rounded-full bg-[#3797F0]"><Camera className="size-[18px] text-white" /></span>
                <span className="flex-1 text-[14px] text-black/45">Message...</span>
                <Mic className="size-5 text-black" strokeWidth={1.8} />
                <ImageIcon className="size-5 text-black" strokeWidth={1.8} />
                <Smile className="size-5 text-black" strokeWidth={1.8} />
              </div>
              <div className="mx-auto mt-2.5 h-[5px] w-28 rounded-full bg-black/85" />
            </div>

            {/* Glass sheen */}
            <motion.div className="pointer-events-none absolute inset-0 z-50" style={{ background: sheen }} />
          </div>
        </div>
      </motion.div>
      {/* Floor reflection */}
      <div className="pointer-events-none absolute -bottom-10 left-1/2 h-16 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/60 blur-2xl" />
    </div>
  );
}

function Bubble({ show, side, children, meta = false }: { show: boolean; side: 'in' | 'out'; children: React.ReactNode; meta?: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: meta ? 1 : 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          className={`flex ${side === 'out' ? 'justify-end origin-bottom-right' : 'justify-start origin-bottom-left'}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
