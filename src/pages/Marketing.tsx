import type React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Clock, MessageCircle, Send, TrendingUp, Instagram, Wand2, Zap, Check, Film } from 'lucide-react';
import Logo, { BRAND } from '../components/Logo';
import Murmuration from '../components/Murmuration';
import CommentToDm from '../components/CommentToDm';
import { WORKFLOW_TEMPLATES } from '../lib/templates';

function Shell({ children }: { children: React.ReactNode }) {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className="min-h-screen bg-night">
      <header className="fixed inset-x-0 top-0 z-50 px-3">
        <div className="top-veil pointer-events-none absolute inset-x-0 top-0 -z-10 h-28" />
        <div className="mx-auto mt-4 flex max-w-5xl items-center justify-between rounded-full py-2 pl-3 pr-2 glass-nav">
          <Logo />
          <div className="flex items-center gap-6 text-sm text-muted">
            <Link to="/case-study" className="hidden hover:text-ink sm:block">Case study</Link>
            <Link to="/tutorial" className="hidden hover:text-ink sm:block">Tutorial</Link>
            <Link to="/" className="btn-primary !px-5 !py-2.5">Start free <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </header>
      {children}
      <footer className="border-t border-white/5 px-6 py-10 text-center text-xs text-faint">
        © 2026 {BRAND} · <Link to="/privacy" className="hover:text-ink">Privacy</Link> · <Link to="/terms" className="hover:text-ink">Terms</Link>
      </footer>
    </div>
  );
}

/* ----------------------------- Case study ----------------------------- */

export function CaseStudy() {
  // Interactive model: the reader sets their own numbers.
  const [comments, setComments] = useState(1200);
  const [rate, setRate] = useState(12);
  const manualMins = Math.round((comments * 45) / 60); // ~45s to read, copy, paste, send
  const clicks = Math.round((comments * rate) / 100);

  const timeline = [
    { t: '0:00', title: 'Reel goes live', body: 'Caption ends with: “Comment PRESETS and I’ll send them to you.”' },
    { t: '0:04', title: 'First comment', body: `${BRAND} matches “presets”, sends the DM with the download link, and replies publicly “Sent! 📩”.` },
    { t: '2:00 h', title: 'The reel takes off', body: 'Hundreds of comments an hour. Every one gets a DM in seconds, including at 3am.' },
    { t: '48 h', title: 'The result', body: 'Every commenter received the link. The creator spent zero minutes in the inbox.' },
  ];

  return (
    <Shell>
      <section className="relative overflow-hidden px-6 pb-20 pt-40">
        <Murmuration className="absolute inset-0 opacity-50" />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-violet-2">Case study · example scenario</p>
          <h1 className="mt-5 font-display text-[clamp(3rem,7vw,5.6rem)] leading-[0.95]">
            One reel. 1,200 comments. <span className="italic text-gradient">Zero hours in the inbox.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            A walkthrough of how a photographer selling a Lightroom preset pack uses {BRAND} on a single launch reel.
            The numbers are a model you can adjust below, not a customer’s reported results.
          </p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
          <div className="min-w-0 space-y-6">
            <h2 className="font-display text-4xl">The problem</h2>
            <p className="text-muted">
              “Comment for the link” is the highest-converting call to action on Instagram, because comments push the reel
              to more people. But answering by hand breaks the moment a reel works: people wait hours, lose interest, and
              the creator burns an evening copy-pasting the same link.
            </p>
            <h2 className="pt-4 font-display text-4xl">The setup (90 seconds)</h2>
            <ol className="space-y-3">
              {['Connected Instagram with the official login', 'Opened the launch reel in Posts & Reels', 'Applied the “Free guide” workflow, keyword PRESETS', 'Pasted the download link and went live'].map((s, k) => (
                <li key={s} className="flex gap-3 rounded-2xl p-4 glass">
                  <span className="font-mono text-sm text-violet-2">0{k + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0 lg:sticky lg:top-28 lg:self-start"><div className="hidden lg:block"><CommentToDm /></div><div className="flex justify-center lg:hidden"><CommentToDm compact /></div></div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-10 text-center font-display text-4xl">The first 48 hours</h2>
          <div className="relative space-y-6 border-l border-white/10 pl-8">
            {timeline.map((e, k) => (
              <motion.div key={e.t} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }} className="relative">
                <span className="absolute -left-[41px] top-1 size-4 rounded-full border-4 border-night bg-gradient-to-br from-violet to-coral" />
                <p className="font-mono text-xs text-coral">{e.t}</p>
                <h3 className="mt-1 text-lg font-semibold">{e.title}</h3>
                <p className="text-muted">{e.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl rounded-[2rem] p-5 glass glow-edge sm:p-8 md:p-12">
          <h2 className="font-display text-4xl">Run your own numbers</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <label className="block">
              <span className="flex justify-between text-sm"><span>Comments on the reel</span><span className="font-mono text-ink">{comments.toLocaleString()}</span></span>
              <input type="range" min={50} max={10000} step={50} value={comments} onChange={(e) => setComments(+e.target.value)} className="mt-3 w-full accent-[#FF3B2F]" />
            </label>
            <label className="block">
              <span className="flex justify-between text-sm"><span>People who click the link</span><span className="font-mono text-ink">{rate}%</span></span>
              <input type="range" min={1} max={60} value={rate} onChange={(e) => setRate(+e.target.value)} className="mt-3 w-full accent-[#D62976]" />
            </label>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { icon: Clock, v: `${Math.floor(manualMins / 60)}h ${manualMins % 60}m`, l: 'saved vs. replying by hand' },
              { icon: Send, v: comments.toLocaleString(), l: 'DMs sent, in seconds each' },
              { icon: TrendingUp, v: clicks.toLocaleString(), l: 'people on your link' },
            ].map((s) => (
              <div key={s.l} className="rounded-3xl bg-white/[0.04] p-6">
                <s.icon className="size-5 text-coral" />
                <p className="mt-3 font-display text-4xl sm:text-5xl">{s.v}</p>
                <p className="text-sm text-muted">{s.l}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-faint">Assumes about 45 seconds per manual reply. Cost on {BRAND} Pro: $4 for the month, whatever the volume.</p>
        </div>
      </section>

      <section className="px-6 py-24 text-center">
        <h2 className="font-display text-5xl">Your next reel could do this.</h2>
        <Link to="/" className="btn-primary mt-8 !px-8 !py-4 text-base">Start free <ArrowRight className="size-4" /></Link>
      </section>
    </Shell>
  );
}

/* ------------------------------ Tutorial ------------------------------ */

const STEPS = [
  { icon: Instagram, title: 'Connect Instagram', body: 'Sign in with Google or email, then tap Connect Instagram. You log in on Instagram itself, so we never see your password. You need a Business or Creator account (free to switch in Instagram settings).' },
  { icon: Film, title: 'Pick a reel', body: 'Open Posts & Reels. Your latest posts and reels load automatically. Tap the one you want to automate, or use “Rule for every post”.' },
  { icon: Wand2, title: 'Choose a workflow', body: 'Pick Link drop, Free guide, Giveaway, Price reply… or start blank. Choose Keywords, Exact or Any comment, and add words to ignore.' },
  { icon: MessageCircle, title: 'Write the DM', body: 'Write your message, add a link and a few public replies. Use “Try a comment” to test it instantly before going live.' },
  { icon: Zap, title: 'Go live', body: 'Hit Go live. Every matching comment gets a DM within seconds. Watch it happen in Activity.' },
];

function StepScreen({ step }: { step: number }) {
  const t = WORKFLOW_TEMPLATES[0];
  return (
    <div className="relative h-full overflow-hidden rounded-[1.6rem] bg-[#0E0D15] p-6">
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="h-full">
          {step === 0 && (
            <div className="grid h-full place-items-center text-center">
              <div>
                <img src="/murmur-icon.svg" className="mx-auto size-20 rounded-[22%]" alt="" />
                <motion.div initial={{ scale: 0.9 }} animate={{ scale: [0.9, 1.05, 1] }} transition={{ delay: 0.4 }} className="btn-primary mt-6"><Instagram className="size-4" /> Connect Instagram</motion.div>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-4 flex items-center justify-center gap-1.5 text-sm text-mint"><Check className="size-4" /> @yourbrand connected</motion.p>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 9 }).map((_, i) => (
                <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: i === 4 ? 1.06 : 1 }} transition={{ delay: i * 0.06 }} className={`aspect-[4/5] rounded-xl ${i === 4 ? 'ring-2 ring-coral' : ''}`} style={{ background: `linear-gradient(${i * 40}deg, rgba(214,41,118,.6), rgba(255,59,47,.4))` }} />
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-2">
              {WORKFLOW_TEMPLATES.slice(0, 4).map((w, i) => (
                <motion.div key={w.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className={`flex items-center gap-3 rounded-2xl p-3 ${i === 0 ? 'bg-violet/20 ring-1 ring-violet' : 'bg-white/[0.04]'}`}>
                  <span className="text-xl">{w.emoji}</span>
                  <span className="text-sm">{w.name}</span>
                </motion.div>
              ))}
            </div>
          )}
          {step === 3 && (
            <div className="space-y-3">
              <div className="flex gap-1.5"><span className="chip text-ink">LINK</span><span className="chip text-ink">link pls</span></div>
              <div className="rounded-2xl rounded-tl-md px-3 py-2.5 text-sm text-white" style={{ background: 'linear-gradient(135deg,#D62976,#FF3B2F)' }}>{t.dm}<span className="mt-1 block text-xs text-white/80">Open link: https://…</span></div>
              <div className="rounded-2xl bg-white/[0.04] p-3 text-xs text-muted">Try a comment: <span className="text-ink">“omg LINK please”</span> <span className="text-mint">✓ matches</span></div>
            </div>
          )}
          {step === 4 && <div className="grid h-full place-items-center scale-[0.8]"><CommentToDm compact /></div>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function Tutorial() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), 5200);
    return () => clearTimeout(id);
  }, [step, auto]);

  return (
    <Shell>
      <section className="px-6 pb-24 pt-40">
        <div className="mx-auto max-w-6xl">
          <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-violet-2">Tutorial</p>
          <h1 className="mt-5 text-center font-display text-[clamp(3rem,6vw,5rem)] leading-[0.95]">
            From zero to auto-DMs <span className="italic text-gradient">in five steps.</span>
          </h1>

          <div className="mt-16 grid items-start gap-10 lg:grid-cols-[1fr_1.1fr]">
            <ol className="space-y-3">
              {STEPS.map((s, k) => (
                <li key={s.title}>
                  <button onClick={() => { setStep(k); setAuto(false); }} className={`relative w-full overflow-hidden rounded-3xl p-5 text-left transition ${step === k ? 'glass glow-edge' : 'opacity-60 hover:opacity-100'}`}>
                    <div className="flex items-center gap-4">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/[0.06]"><s.icon className="size-5 text-violet-2" /></span>
                      <div>
                        <p className="font-mono text-xs text-faint">Step {k + 1}</p>
                        <p className="font-semibold">{s.title}</p>
                      </div>
                    </div>
                    {step === k && <p className="mt-3 text-sm text-muted">{s.body}</p>}
                    {step === k && auto && <motion.span key={`bar${k}`} initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 5.2, ease: 'linear' }} className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-violet to-coral" />}
                  </button>
                </li>
              ))}
            </ol>
            <div className="sticky top-28 aspect-[4/3.4] rounded-[2rem] p-2 glow-edge" style={{ background: 'linear-gradient(160deg,#1b1830,#0d0c16)' }}>
              <StepScreen step={step} />
            </div>
          </div>

          <div className="mt-20 text-center">
            <Link to="/" className="btn-primary !px-8 !py-4 text-base">Start free <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>
    </Shell>
  );
}
