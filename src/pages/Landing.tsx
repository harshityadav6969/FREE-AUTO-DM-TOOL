import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight, Play, Sparkles, Zap, Infinity as InfinityIcon, MessageSquareText, Wand2, ListChecks,
  Reply, ShieldCheck, Check, X, Plus, Minus, AtSign, Gift, Tag, Rocket,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { hasPendingIgToken } from '../lib/pendingIg';
import Logo, { BRAND } from '../components/Logo';
import Murmuration from '../components/Murmuration';
import CommentToDm from '../components/CommentToDm';
import HolidayTree from '../components/HolidayTree';
import BubblePile from '../components/BubblePile';
import { FOUNDER_SEATS, PLANS } from '../lib/plans';
import { WORKFLOW_TEMPLATES } from '../lib/templates';

const VSL_URL = (import.meta as any).env?.VITE_VSL_URL as string | undefined;

function useLaunchSeats() {
  const [claimed, setClaimed] = useState<number | null>(null);
  useEffect(() => {
    fetch('/api/billing?action=launch')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && typeof d.claimed === 'number' && setClaimed(d.claimed))
      .catch(() => {});
  }, []);
  return claimed === null ? null : Math.max(0, FOUNDER_SEATS - claimed);
}

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
};

export default function Landing() {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const seatsLeft = useLaunchSeats();

  useEffect(() => {
    const hasIgCode = new URLSearchParams(window.location.search).has('code');
    if (hasIgCode || hasPendingIgToken()) return;
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const start = () => (user ? navigate('/dashboard') : signIn());

  return (
    <div className="relative min-h-screen overflow-x-clip bg-night">
      <Nav onStart={start} signedIn={Boolean(user)} />
      <Hero onStart={start} seatsLeft={seatsLeft} />
      <Holiday onStart={start} seatsLeft={seatsLeft} />
      <Vsl />
      <Gap />
      <Story />
      <Workflows />
      <Bento />
      <Pricing onStart={start} seatsLeft={seatsLeft} />
      <Faq />
      <FinalCta onStart={start} />
      <Footer />
      <StickyBar onStart={start} seatsLeft={seatsLeft} />
    </div>
  );
}

function Nav({ onStart, signedIn }: { onStart: () => void; signedIn: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const links: [string, string][] = [['#demo', 'Demo'], ['#workflows', 'Workflows'], ['#pricing', 'Pricing'], ['/case-study', 'Case study'], ['/tutorial', 'Tutorial']];
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3">
      <div className={`top-veil pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 transition-opacity duration-500 ${scrolled ? 'opacity-100' : 'opacity-0'}`} />
      <div className={`glass-nav mx-auto flex max-w-5xl items-center justify-between rounded-full py-2 pl-3 pr-2 transition-all duration-500 ${scrolled ? 'mt-3' : 'mt-5'}`}>
        <Logo />
        <nav className="hidden items-center gap-1 text-sm text-ink/70 md:flex">
          {links.map(([href, label]) =>
            href.startsWith('#')
              ? <a key={href} href={href} className="glass-nav-link px-4 py-2">{label}</a>
              : <Link key={href} to={href} className="glass-nav-link px-4 py-2">{label}</Link>
          )}
        </nav>
        <button onClick={onStart} className="btn-primary !px-5 !py-2.5">
          {signedIn ? 'Open dashboard' : 'Start free'} <ArrowRight className="size-4" />
        </button>
      </div>
    </header>
  );
}

function Holiday({ onStart, seatsLeft }: { onStart: () => void; seatsLeft: number | null }) {
  return (
    <section className="relative overflow-hidden px-6 py-24">
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(55% 60% at 72% 52%, rgba(160,22,32,.55), rgba(110,14,24,.25) 45%, transparent 75%), radial-gradient(40% 40% at 20% 30%, rgba(255,138,61,.08), transparent 70%)' }} />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
        <motion.div {...reveal}>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-ig-yellow">The holiday drop ✦</p>
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[1] text-ink">
            Your comments are about to <span className="italic text-gradient">snow in.</span>
          </h2>
          <p className="mt-5 max-w-md text-lg text-muted">
            Gift guides, sale links, last-minute bookings. December is the loudest month in the comments. Set a workflow once and every “link?” gets answered, even on Christmas morning.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button onClick={onStart} className="btn-primary !px-7 !py-3.5 text-base">
              <Gift className="size-4" /> Unwrap a founding seat
            </button>
            {seatsLeft !== null && <span className="text-sm text-muted"><span className="text-ink">{seatsLeft}</span> of {FOUNDER_SEATS} left · free for life</span>}
          </div>
        </motion.div>
        <div className="relative">
          <HolidayTree className="relative mx-auto aspect-square w-full max-w-[560px] [mask-image:radial-gradient(78%_78%_at_50%_45%,#000_72%,transparent_100%)]" />
          <div className="pointer-events-none absolute right-0 top-2 grid size-24 rotate-12 place-items-center rounded-full text-center shadow-[0_20px_50px_-15px_rgba(0,0,0,.7)] sm:right-6 sm:top-6 sm:size-32" style={{ background: '#F6EEE3', outline: '2px dashed rgba(160,22,32,.35)', outlineOffset: '-7px' }}>
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#9B1C24]">Unlimited</p>
              <p className="font-display text-3xl italic leading-none text-[#7A1018] sm:text-4xl">$4</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#9B1C24]">a month</p>
            </div>
          </div>
          <p className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-faint">Drag to spin</p>
        </div>
      </div>
    </section>
  );
}

function Hero({ onStart, seatsLeft }: { onStart: () => void; seatsLeft: number | null }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const words = ['Every', 'comment,'];

  return (
    <section ref={ref} className="relative flex min-h-[100svh] items-center pb-44 pt-28 lg:pb-0">
      <Murmuration className="absolute inset-0 z-0" />
      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: 'linear-gradient(90deg, rgba(7,6,10,.88) 0%, rgba(7,6,10,.55) 45%, rgba(7,6,10,.35) 70%, rgba(7,6,10,.6) 100%), radial-gradient(70% 60% at 60% 40%, transparent 0%, rgba(7,6,10,.5) 65%, #07060A 100%)' }} />

      <motion.div style={{ y, opacity: fade }} className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <a href="#pricing" className="rise chip mb-7 text-muted hover:text-ink">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-70" /><span className="relative inline-flex size-2 rounded-full bg-mint" /></span>
            Founding members get Pro free for life
            {seatsLeft !== null && <span className="text-ink">· {seatsLeft} of {FOUNDER_SEATS} left</span>}
          </a>

          <h1 className="font-display text-[clamp(3.2rem,8vw,6.6rem)] leading-[0.92] text-ink">
            {words.map((w, k) => (
              <span key={w} className="rise mr-4 inline-block" style={{ animationDelay: `${0.08 + k * 0.1}s` }}>{w}</span>
            ))}
            <br />
            <span className="rise-blur inline-block italic text-gradient" style={{ animationDelay: '0.3s' }}>a conversation.</span>
          </h1>

          <p className="rise mt-7 max-w-xl text-lg leading-relaxed text-muted" style={{ animationDelay: '0.45s' }}>
            {BRAND} DMs everyone who comments on your reels, instantly. Keyword or <em className="text-ink not-italic">any-word</em> triggers,
            ready-made workflows, and unlimited DMs for <span className="text-ink">$4 a month</span>.
          </p>

          <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '0.55s' }}>
            <button onClick={onStart} className="btn-primary !px-7 !py-3.5 text-base">
              Start free with Google <ArrowRight className="size-4" />
            </button>
            <a href="#demo" className="btn-ghost !px-6 !py-3.5 text-base">
              <Play className="size-4 fill-current" /> Watch it work
            </a>
          </div>
          <p className="rise mt-5 text-xs text-faint" style={{ animationDelay: '0.65s' }}>Official Instagram API · No password needed · Cancel anytime</p>
          <div className="rise mt-12 flex justify-center lg:hidden" style={{ animationDelay: '0.75s' }}><CommentToDm compact /></div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 40, rotateY: -18, rotateX: 8 }}
          animate={{ opacity: 1, y: 0, rotateY: -10, rotateX: 4 }}
          transition={{ delay: 0.5, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformPerspective: 1200 }}
          className="hidden animate-float lg:block"
        >
          <CommentToDm />
        </motion.div>
      </motion.div>

      <div className="absolute hidden lg:block bottom-8 left-1/2 z-10 -translate-x-1/2 text-[11px] uppercase tracking-[0.3em] text-faint">Scroll</div>
    </section>
  );
}

function SectionTitle({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent: string; sub?: string }) {
  return (
    <motion.div {...reveal} className="mx-auto mb-14 max-w-3xl text-center">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-violet-2">{eyebrow}</p>
      <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1] text-ink">
        {title} <span className="italic text-gradient">{accent}</span>
      </h2>
      {sub && <p className="mt-5 text-lg text-muted">{sub}</p>}
    </motion.div>
  );
}

function Vsl() {
  const [playing, setPlaying] = useState(false);
  const isYoutube = VSL_URL && /youtu/.test(VSL_URL);
  const embed = isYoutube
    ? VSL_URL!.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/') + '?autoplay=1&rel=0'
    : VSL_URL;

  return (
    <section id="demo" className="relative px-6 py-28">
      <SectionTitle eyebrow="The 2-minute version" title="Give us two minutes." accent="We'll give you your evenings back." />
      <motion.div {...reveal} className="relative mx-auto aspect-[4/5] max-w-5xl overflow-hidden rounded-[2rem] glow-edge sm:aspect-video" style={{ background: 'radial-gradient(60% 70% at 25% 20%, rgba(255,138,61,.22), transparent 70%), radial-gradient(60% 70% at 80% 85%, rgba(150,47,191,.28), transparent 70%), radial-gradient(50% 50% at 50% 50%, rgba(214,41,118,.18), transparent 70%), #0E0B10' }}>
        {playing && VSL_URL ? (
          isYoutube ? (
            <iframe src={embed} className="absolute inset-0 size-full" allow="autoplay; fullscreen" title={`${BRAND} demo`} />
          ) : (
            <video src={VSL_URL} className="absolute inset-0 size-full object-cover" controls autoPlay playsInline />
          )
        ) : (
          <>
            <div className="absolute inset-0 grid place-items-center">
              <div className="flex flex-col items-center gap-6 text-center">
                <div className="scale-90 sm:scale-100"><CommentToDm compact /></div>
              </div>
            </div>
            {VSL_URL && (
              <button onClick={() => setPlaying(true)} className="absolute inset-0 grid place-items-center bg-black/30 transition hover:bg-black/20" aria-label="Play video">
                <span className="grid size-24 place-items-center rounded-full btn-primary !p-0"><Play className="size-9 fill-current" /></span>
              </button>
            )}
          </>
        )}
      </motion.div>
    </section>
  );
}

function Gap() {
  const rows: [string, string, string][] = [
    ['Price for unlimited DMs', '$15–$45 / month', '$4 / month'],
    ['Trigger on any comment, not just keywords', 'Rarely', 'Yes'],
    ['Multiple keywords + exclude words', 'Paid add-on', 'Included'],
    ['Ready-made workflows per reel', 'Build from scratch', 'One tap'],
    ['Needs a Facebook Page', 'Often', 'Never'],
    ['Setup time', '30+ minutes', 'Under 2 minutes'],
  ];
  return (
    <section className="relative px-6 py-28">
      <SectionTitle
        eyebrow="The gap"
        title="DM tools got bloated."
        accent="We kept the part that sells."
        sub="Most comment-to-DM tools are built for agencies with funnels and flowcharts. Creators just want the link to land in the DM."
      />
      <motion.div {...reveal} className="mx-auto max-w-4xl overflow-hidden rounded-[2rem] glass">
        <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-2 border-b border-white/10 px-4 py-4 text-[10px] sm:px-6 sm:text-xs uppercase tracking-widest text-faint">
          <span />
          <span>Typical tools</span>
          <span className="text-violet-2">{BRAND}</span>
        </div>
        {rows.map(([label, them, us]) => (
          <div key={label} className="grid grid-cols-[1.3fr_1fr_1fr] items-center gap-2 border-b border-white/5 px-4 py-3.5 text-xs last:border-0 sm:px-6 sm:py-4 sm:text-sm">
            <span className="text-ink">{label}</span>
            <span className="flex items-center gap-2 text-faint"><X className="size-4 text-coral/70" /> {them}</span>
            <span className="flex items-center gap-2 font-medium text-ink"><Check className="size-4 text-mint" /> {us}</span>
          </div>
        ))}
      </motion.div>
    </section>
  );
}

function Story() {
  const steps = [
    { icon: AtSign, title: 'Connect Instagram', body: 'Log in with Instagram, the official way. No password shared, no Facebook Page required.' },
    { icon: Wand2, title: 'Pick a reel, pick a workflow', body: 'Choose “Link drop”, “Lead magnet”, “Price reply”… or write your own. Any word, keywords, or exact match.' },
    { icon: Send2, title: 'Murmur replies for you', body: 'Every matching comment gets a DM in seconds, plus an optional public reply so the algorithm sees engagement.' },
  ];
  return (
    <section className="relative px-6 py-28">
      <SectionTitle eyebrow="How it works" title="Three steps." accent="Then it runs itself." />
      <div className="mx-auto grid max-w-6xl items-start gap-16 lg:grid-cols-2">
        <div className="space-y-6">
          {steps.map((s, k) => (
            <motion.div {...reveal} transition={{ ...reveal.transition, delay: k * 0.12 }} key={s.title} className="flex gap-5 rounded-3xl p-6 glass">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl" style={{ background: 'linear-gradient(135deg,rgba(214,41,118,.25),rgba(255,59,47,.2))' }}>
                <s.icon className="size-5 text-violet-2" />
              </div>
              <div>
                <p className="font-mono text-xs text-faint">0{k + 1}</p>
                <h3 className="mt-1 text-xl font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 text-muted">{s.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="hidden lg:sticky lg:top-28 lg:block">
          <CommentToDm />
        </div>
      </div>
    </section>
  );
}

function Send2(props: React.SVGProps<SVGSVGElement>) {
  return <MessageSquareText {...props} />;
}

function Workflows() {
  return (
    <section id="workflows" className="relative px-6 py-28">
      <SectionTitle eyebrow="Workflows" title="Pre-built for" accent="how creators actually sell." sub="Apply one to any reel or post in a tap, then tweak the words." />
      <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {WORKFLOW_TEMPLATES.map((t, k) => (
          <motion.div
            {...reveal}
            transition={{ ...reveal.transition, delay: (k % 3) * 0.08 }}
            key={t.id}
            whileHover={{ y: -6, rotate: k % 2 ? 0.6 : -0.6 }}
            className="group relative overflow-hidden rounded-3xl p-6 glass"
          >
            <div className="absolute -right-10 -top-10 size-32 rounded-full opacity-30 blur-2xl transition group-hover:opacity-60" style={{ background: t.color }} />
            <span className="text-3xl">{t.emoji}</span>
            <h3 className="mt-4 text-lg font-semibold text-ink">{t.name}</h3>
            <p className="mt-1 text-sm text-muted">{t.description}</p>
            <div className="mt-5 space-y-2 text-[13px]">
              <div className="rounded-2xl bg-white/[0.04] px-3 py-2 text-muted">
                Comment: <span className="text-ink">{t.match === 'any' ? 'anything' : t.keywords.join(', ')}</span>
              </div>
              <div className="ml-6 rounded-2xl rounded-tr-md px-3 py-2 text-white" style={{ background: 'linear-gradient(135deg,rgba(214,41,118,.55),rgba(255,59,47,.45))' }}>
                {t.dm}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Bento() {
  const items = [
    { icon: Sparkles, title: 'Any-word triggers', body: 'Reply to every single comment, or only keywords. Your call, per reel.', span: 'lg:col-span-2' },
    { icon: InfinityIcon, title: 'Unlimited DMs', body: 'No message caps on Pro. $4, flat.', span: '' },
    { icon: ListChecks, title: 'Smart matching', body: 'Multiple keywords, exact word or contains, exclude words, emoji-safe.', span: '' },
    { icon: Reply, title: 'Public replies that rotate', body: 'Add a few public replies; Murmur rotates them so it never looks like a bot.', span: 'lg:col-span-2' },
    { icon: Zap, title: 'DM keyword replies', body: 'Someone DMs “PRICE”? They get an instant answer too.', span: '' },
    { icon: ShieldCheck, title: 'Safe by design', body: 'Official Instagram API, one reply per comment, duplicate protection.', span: '' },
    { icon: Tag, title: 'Per-reel or global', body: 'Different message on every reel, or one rule for everything.', span: '' },
  ];
  return (
    <section className="relative px-6 py-28">
      <SectionTitle eyebrow="Everything included" title="Small price." accent="No missing pieces." />
      <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-4">
        {items.map((it, k) => (
          <motion.div {...reveal} transition={{ ...reveal.transition, delay: (k % 4) * 0.06 }} key={it.title} className={`rounded-3xl p-7 glass ${it.span}`}>
            <it.icon className="size-6 text-coral" />
            <h3 className="mt-5 text-lg font-semibold text-ink">{it.title}</h3>
            <p className="mt-2 text-sm text-muted">{it.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Pricing({ onStart, seatsLeft }: { onStart: () => void; seatsLeft: number | null }) {
  const soldOut = seatsLeft === 0;
  const cards = [
    { id: 'free', plan: PLANS.free, features: [`${PLANS.free.automations} automations`, `${PLANS.free.dmsPerMonth} DMs / month`, 'All workflows', '1 Instagram account'], cta: 'Start free', highlight: false },
    { id: 'pro', plan: PLANS.pro, features: ['Unlimited automations', 'Unlimited DMs', 'Any-word triggers', 'Rotating public replies', `${PLANS.pro.accounts} Instagram accounts`], cta: 'Go Pro', highlight: true },
    { id: 'founder', plan: PLANS.founder, features: ['Everything in Pro', 'Free for life', 'Founding badge', 'Shape the roadmap'], cta: soldOut ? 'All seats taken' : 'Claim a seat', highlight: false },
  ];
  return (
    <section id="pricing" className="relative px-6 py-28">
      <SectionTitle eyebrow="Pricing" title="Less than a coffee." accent="Unlimited DMs." />
      <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3">
        {cards.map((c, k) => (
          <motion.div
            {...reveal}
            transition={{ ...reveal.transition, delay: k * 0.1 }}
            key={c.id}
            className={`relative flex flex-col rounded-[2rem] p-7 ${c.highlight ? 'glow-edge' : 'glass'}`}
            style={c.highlight ? { background: 'linear-gradient(170deg,rgba(214,41,118,.18),rgba(255,59,47,.06))' } : undefined}
          >
            {c.highlight && <span className="chip absolute -top-3 left-7 !bg-coral !border-coral text-white">Most popular</span>}
            {c.id === 'founder' && seatsLeft !== null && (
              <span className="chip absolute -top-3 left-7 text-mint">{seatsLeft} of {FOUNDER_SEATS} seats left</span>
            )}
            <p className="text-sm font-medium text-muted">{c.plan.name}</p>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-6xl text-ink">{c.plan.price}</span>
              <span className="text-sm text-faint">{c.plan.period}</span>
            </p>
            <p className="mt-2 text-sm text-muted">{c.plan.blurb}</p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {c.features.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-ink"><Check className="size-4 text-mint" /> {f}</li>
              ))}
            </ul>
            <button onClick={onStart} disabled={c.id === 'founder' && soldOut} className={`mt-8 w-full ${c.highlight ? 'btn-primary' : 'btn-ghost'}`}>
              {c.cta}
            </button>
          </motion.div>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-faint">Founding seats are given automatically to the first {FOUNDER_SEATS} accounts that sign up. No card needed.</p>
    </section>
  );
}

function Faq() {
  const qs = [
    ['Is this allowed by Instagram?', `Yes. ${BRAND} uses Instagram's official API and the “private reply” feature Meta built for exactly this. We never ask for your password.`],
    ['Do I need a Business or Creator account?', 'Yes. Instagram only allows automated replies on professional accounts. Switching is free and takes a minute in Instagram settings.'],
    ['What does “any-word trigger” mean?', 'Instead of waiting for a keyword, Murmur can DM everyone who comments on a reel. Great for giveaways and launches.'],
    ['What happens after 500 DMs on Free?', 'Automations pause until next month, or you upgrade to Pro for unlimited. You’ll never be charged by surprise.'],
    ['How do founding seats work?', `The first ${FOUNDER_SEATS} people to sign up get Pro free, for life. It's applied automatically when you create your account.`],
    ['Can I cancel?', 'Anytime, from Settings, in one click. You keep Pro until the end of the billing period.'],
  ];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="relative px-6 py-28">
      <SectionTitle eyebrow="FAQ" title="Questions," accent="answered." />
      <div className="mx-auto max-w-3xl space-y-3">
        {qs.map(([q, a], k) => (
          <motion.div {...reveal} key={q} className="overflow-hidden rounded-2xl glass">
            <button onClick={() => setOpen(open === k ? null : k)} className="flex w-full items-center justify-between px-6 py-5 text-left text-ink">
              <span className="font-medium">{q}</span>
              {open === k ? <Minus className="size-4 text-faint" /> : <Plus className="size-4 text-faint" />}
            </button>
            <motion.div initial={false} animate={{ height: open === k ? 'auto' : 0 }} className="overflow-hidden">
              <p className="px-6 pb-5 text-muted">{a}</p>
            </motion.div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function FinalCta({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative overflow-hidden px-6 py-36">
      <Murmuration className="absolute inset-0 opacity-60" />
      <motion.div {...reveal} className="relative z-10 mx-auto max-w-3xl text-center">
        <Rocket className="mx-auto size-8 text-coral" />
        <h2 className="mt-6 font-display text-[clamp(2.8rem,6vw,5rem)] leading-[0.95] text-ink">
          Your next reel deserves <span className="italic text-gradient">a reply to everyone.</span>
        </h2>
        <button onClick={onStart} className="btn-primary mt-10 !px-8 !py-4 text-base">
          Start free <ArrowRight className="size-4" />
        </button>
      </motion.div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative border-t border-white/5 pt-16">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 md:flex-row">
        <Logo />
        <div className="flex flex-wrap justify-center gap-6 text-sm text-faint">
          <Link to="/case-study" className="hover:text-ink">Case study</Link>
          <Link to="/tutorial" className="hover:text-ink">Tutorial</Link>
          <a href="/privacy" className="hover:text-ink">Privacy</a>
          <a href="/terms" className="hover:text-ink">Terms</a>
          <a href="/data-deletion" className="hover:text-ink">Data deletion</a>
        </div>
        <p className="text-xs text-faint">© 2026 {BRAND}. Not affiliated with Meta or Instagram.</p>
      </div>

      <div className="relative mt-14">
        <p className="pointer-events-none relative z-10 px-6 text-center font-display text-[clamp(2.2rem,6vw,4.6rem)] leading-none text-ink">
          Every comment gets <span className="italic text-gradient">an answer.</span>
        </p>
        <BubblePile className="-mt-6 h-[260px] w-full md:h-[320px]" />
      </div>

      <div className="relative z-10 flex items-center justify-center gap-2 pb-28 pt-4 text-sm text-muted">
        Made with
        <span className="inline-block animate-[heartbeat_1.4s_ease-in-out_infinite] text-[#FF3B5C]">♥</span>
        for creators, by creators
      </div>
    </footer>
  );
}

function StickyBar({ onStart, seatsLeft }: { onStart: () => void; seatsLeft: number | null }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <motion.div
      initial={false}
      animate={{ y: show ? 0 : 120, opacity: show ? 1 : 0 }}
      className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2"
    >
      <div className="flex items-center gap-3 rounded-full py-2 pl-5 pr-2 glass shadow-2xl">
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-70" /><span className="relative inline-flex size-2 rounded-full bg-mint" /></span>
        <span className="whitespace-nowrap text-sm text-ink">
          <Gift className="mr-1 inline size-4 text-coral" />
          Founding seats{seatsLeft !== null ? ` · ${seatsLeft} left` : ''}
        </span>
        <button onClick={onStart} className="btn-primary !px-5 !py-2">Claim <ArrowRight className="size-4" /></button>
      </div>
    </motion.div>
  );
}
