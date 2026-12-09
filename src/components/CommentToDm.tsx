import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, Send, Check } from 'lucide-react';

type Scene = { handle: string; comment: string; keyword: string; dm: string; link: string };

const SCENES: Scene[] = [
  { handle: 'ananya.makes', comment: 'omg I need this, LINK please 🙏', keyword: 'LINK', dm: 'Here you go! Your preset pack is inside 👇', link: 'Get the presets' },
  { handle: 'rohit.lifts', comment: 'PLAN', keyword: 'PLAN', dm: 'Your free 4-week plan is ready 💪', link: 'Open my plan' },
  { handle: 'thestudio.co', comment: 'how much is this? price?', keyword: 'price', dm: 'Thanks for asking! Packages start at $49.', link: 'See pricing' },
];

/** Animated phone: a comment arrives, the keyword lights up, a DM is sent. */
export default function CommentToDm({ compact = false }: { compact?: boolean }) {
  const [i, setI] = useState(0);
  const [stage, setStage] = useState(0); // 0 comment, 1 match, 2 dm

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage(1), 1400),
      setTimeout(() => setStage(2), 2400),
      setTimeout(() => {
        setStage(0);
        setI((n) => (n + 1) % SCENES.length);
      }, 6200),
    ];
    return () => timers.forEach(clearTimeout);
  }, [i]);

  const s = SCENES[i];
  const parts = s.comment.split(new RegExp(`(${s.keyword})`, 'i'));

  return (
    <div className={`relative mx-auto ${compact ? 'w-[270px]' : 'w-[300px]'} rounded-[2.6rem] p-[10px] glow-edge`} style={{ background: 'linear-gradient(160deg,#1b1830,#0d0c16)' }}>
      <div className="relative overflow-hidden rounded-[2.1rem] bg-[#0E0D15] px-4 pb-5 pt-9 min-h-[460px]">
        <div className="absolute left-1/2 top-2.5 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />

        {/* Reel thumbnail */}
        <div className="relative h-44 overflow-hidden rounded-2xl" style={{ background: 'radial-gradient(120% 90% at 20% 10%, #8B6CFF 0%, #3a2a7a 45%, #FF6B4A 120%)' }}>
          <div className="absolute inset-0 opacity-40" style={{ background: 'repeating-linear-gradient(115deg, transparent 0 18px, rgba(255,255,255,.06) 18px 19px)' }} />
          <span className="absolute left-3 top-3 chip !bg-black/30 text-[10px] text-white">Reel</span>
          <div className="absolute bottom-3 left-3 flex gap-3 text-white/90">
            <Heart className="size-4" /> <MessageCircle className="size-4" /> <Send className="size-4" />
          </div>
        </div>

        {/* Comment */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`c${i}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 flex gap-2.5"
          >
            <div className="size-7 shrink-0 rounded-full bg-gradient-to-br from-violet to-coral" />
            <div className="text-[13px] leading-snug">
              <span className="font-semibold text-ink">{s.handle}</span>{' '}
              <span className="text-muted">
                {parts.map((p, k) =>
                  p.toLowerCase() === s.keyword.toLowerCase() ? (
                    <motion.span
                      key={k}
                      animate={stage >= 1 ? { backgroundColor: 'rgba(255,107,74,0.35)', color: '#fff' } : {}}
                      className="rounded px-0.5"
                    >
                      {p}
                    </motion.span>
                  ) : (
                    <span key={k}>{p}</span>
                  )
                )}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Match indicator */}
        <AnimatePresence>
          {stage >= 1 && (
            <motion.div
              key={`m${i}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mt-3 flex items-center gap-2 text-[11px] text-mint"
            >
              <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-70" /><span className="relative inline-flex size-2 rounded-full bg-mint" /></span>
              Murmur matched “{s.keyword}”, sending DM…
            </motion.div>
          )}
        </AnimatePresence>

        {/* DM */}
        <AnimatePresence>
          {stage >= 2 && (
            <motion.div
              key={`d${i}`}
              initial={{ opacity: 0, y: 30, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3"
            >
              <div className="mb-2 flex items-center gap-2 text-[11px] text-faint">
                <img src="/murmur-icon.svg" className="size-4" alt="" /> Direct message · now
              </div>
              <div className="max-w-[85%] rounded-2xl rounded-tl-md px-3 py-2 text-[13px] text-white" style={{ background: 'linear-gradient(135deg,#8B6CFF,#FF6B4A)' }}>
                {s.dm}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-[12px] font-semibold text-ink">
                {s.link} →
              </div>
              <div className="mt-2 flex items-center gap-1 text-[10px] text-faint"><Check className="size-3" /> Delivered</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
