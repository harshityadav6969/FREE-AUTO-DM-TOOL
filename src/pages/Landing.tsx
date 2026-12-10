import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform, useInView, animate } from 'motion/react';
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
import IPhoneDm from '../components/IPhoneDm';
import TapeStripes from '../components/TapeStripes';
import BubblePile from '../components/BubblePile';
import { FOUNDER_SEATS, PLANS } from '../lib/plans';
import { WORKFLOW_TEMPLATES } from '../lib/templates';

const VSL_URL = ((import.meta as any).env?.VITE_VSL_URL as string | undefined) || '/video/murmur-demo.mp4';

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
      <LaunchBand />
      <Holiday onStart={start} seatsLeft={seatsLeft} />
      <Vsl />
      <Gap />
      <TapeStripes className="aspect-[1440/380] min-h-[170px] max-h-[460px] sm:my-6" />
      <Story />
      <Workflows />
      <KeywordOrbit />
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

function CountUp({ to, suffix = '', prefix = '', decimals = 0 }: { to: number; suffix?: string; prefix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: '-60px' });
  useEffect(() => {
    if (!seen || !ref.current) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = prefix + v.toFixed(decimals) + suffix; } });
    return () => c.stop();
  }, [seen, to, suffix, prefix, decimals]);
  return <span ref={ref}>{prefix}0{suffix}</span>;
}

function RocketArt() {
  return (
    <svg viewBox="0 0 120 260" className="h-full w-full overflow-visible">
      <defs>
        <linearGradient id="rk-body" x1="0" x2="1"><stop offset="0" stopColor="#CFC7BF" /><stop offset=".35" stopColor="#FFFFFF" /><stop offset=".7" stopColor="#F4EFE8" /><stop offset="1" stopColor="#9D958D" /></linearGradient>
        <linearGradient id="rk-fin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF8A3D" /><stop offset=".5" stopColor="#D62976" /><stop offset="1" stopColor="#962FBF" /></linearGradient>
        <radialGradient id="rk-glass" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#7ACBFF" /><stop offset="1" stopColor="#0A84FF" /></radialGradient>
        <linearGradient id="rk-flame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3C4" /><stop offset=".3" stopColor="#FEDA75" /><stop offset=".65" stopColor="#FF8A3D" /><stop offset="1" stopColor="#D62976" stopOpacity="0" /></linearGradient>
      </defs>
      <g className="rocket-flame" style={{ transformOrigin: '60px 186px' }}>
        <path d="M44 184 Q60 270 76 184 Z" fill="url(#rk-flame)" />
        <path d="M51 184 Q60 236 69 184 Z" fill="#FFF8E1" opacity=".85" />
      </g>
      <path d="M32 150 L8 188 L10 196 L36 180 Z" fill="url(#rk-fin)" />
      <path d="M88 150 L112 188 L110 196 L84 180 Z" fill="url(#rk-fin)" />
      <path d="M60 6 C92 36 96 100 90 176 L30 176 C24 100 28 36 60 6 Z" fill="url(#rk-body)" />
      <path d="M60 6 C74 19 83 36 88 56 L32 56 C37 36 46 19 60 6 Z" fill="url(#rk-fin)" />
      <rect x="40" y="172" width="40" height="12" rx="4" fill="#3A2E2A" />
      <circle cx="60" cy="98" r="20" fill="#3A2E2A" />
      <circle cx="60" cy="98" r="16" fill="url(#rk-glass)" />
      <circle cx="54" cy="96" r="2.2" fill="#0B2A4A" /><circle cx="66" cy="96" r="2.2" fill="#0B2A4A" />
      <path d="M54 103 Q60 108 66 103" stroke="#0B2A4A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M48 90 Q52 84 58 84" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M42 60 C40 90 40 130 42 170" stroke="#fff" strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function LaunchBand() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [180, -260]);
  const trail = useTransform(scrollYProgress, [0, 1], [0.2, 1]);
  const chips = ['LINK 🔗', 'price?', 'guide pls', 'PLAN', 'how much', 'link??', 'need this', 'course', 'BOOK', 'info', 'send it 🙏', 'waitlist'];
  const stats: { to: number; prefix?: string; suffix?: string; decimals?: number; label: string }[] = [
    { to: 0.8, suffix: 's', decimals: 1, label: 'from comment to DM' },
    { to: 24, suffix: '/7', label: 'replies while you sleep' },
    { to: 4, prefix: '$', label: 'a month for unlimited' },
  ];
  return (
    <section ref={ref} className="relative overflow-hidden px-6 py-16 sm:py-28">
      <div className="pointer-events-none absolute inset-0 opacity-[0.35] [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
        {[0, 1].map((row) => (
          <div key={row} className={`flex w-max gap-3 ${row ? 'mt-[230px] [animation-direction:reverse]' : 'mt-10'} animate-marquee`}>
            {[...chips, ...chips].map((c, k) => <span key={k} className="whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-xs text-muted">{c}</span>)}
          </div>
        ))}
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[0.8fr_1.2fr]">
        <div className="relative mx-auto h-[320px] w-[140px]">
          <motion.div style={{ y }} className="absolute inset-0">
            <div className="absolute left-1/2 top-[70%] h-[420px] w-24 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#FF8A3D]/40 via-[#D62976]/15 to-transparent blur-2xl" />
            <motion.div style={{ opacity: trail }} className="absolute left-1/2 top-[72%] h-[360px] w-[3px] -translate-x-1/2 bg-gradient-to-b from-white/70 to-transparent" />
            <div className="animate-float relative h-full w-full drop-shadow-[0_30px_40px_rgba(214,41,118,.35)]"><RocketArt /></div>
          </motion.div>
        </div>
        <div>
          <motion.p {...reveal} className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-ig-yellow">Lift-off</motion.p>
          <motion.h2 {...reveal} className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1] text-ink">
            Post the reel. <span className="italic text-gradient">Murmur handles the rush.</span>
          </motion.h2>
          <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-5">
            {stats.map((st, k) => (
              <motion.div {...reveal} transition={{ ...reveal.transition, delay: k * 0.1 }} key={st.label} className="rounded-3xl p-4 glass-nav sm:p-6">
                <p className="font-display text-4xl text-ink sm:text-6xl"><CountUp to={st.to} prefix={st.prefix} suffix={st.suffix} decimals={st.decimals} /></p>
                <p className="mt-2 text-xs text-muted sm:text-sm">{st.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Holiday({ onStart, seatsLeft }: { onStart: () => void; seatsLeft: number | null }) {
  return (
    <section className="relative overflow-hidden px-6 py-16 sm:py-24">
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
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">
            <HolidayTree className="absolute -inset-[14%] [mask-image:radial-gradient(closest-side,#000_62%,transparent_100%)]" />
          </div>
          <div className="pointer-events-none absolute right-0 top-2 grid size-24 rotate-12 place-items-center rounded-full text-center shadow-[0_20px_50px_-15px_rgba(0,0,0,.7)] sm:right-6 sm:top-6 sm:size-32" style={{ background: '#F6EEE3', outline: '2px dashed rgba(160,22,32,.35)', outlineOffset: '-7px' }}>
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#9B1C24]">Unlimited</p>
              <p className="font-display text-3xl italic leading-none text-[#7A1018] sm:text-4xl">$4</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#9B1C24]">a month</p>
            </div>
          </div>
          <p className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-faint">Drag to spin</p>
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
          <div className="rise -mb-24 mt-10 flex h-[560px] justify-center lg:hidden" style={{ animationDelay: '0.75s' }}><div className="origin-top scale-[0.85]"><IPhoneDm interactive={false} /></div></div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="hidden lg:block"
        >
          <IPhoneDm />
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
  const isYoutube = /youtu/.test(VSL_URL);
  const embed = VSL_URL.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/') + '?autoplay=1&rel=0';
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);

  // Muted preview loops only while the section is on screen.
  useEffect(() => {
    if (isYoutube || playing) return;
    const v = video.current, el = box.current;
    if (!v || !el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [isYoutube, playing]);

  const play = () => {
    setPlaying(true);
    const v = video.current;
    if (v) { v.currentTime = 0; v.muted = false; v.loop = false; v.controls = true; v.play().catch(() => {}); }
  };

  return (
    <section id="demo" className="relative px-6 py-16 sm:py-28">
      <SectionTitle eyebrow="The 2-minute version" title="Give us two minutes." accent="We'll give you your evenings back." />
      <motion.div {...reveal} className="relative mx-auto max-w-5xl">
        <div ref={box} className="relative aspect-video overflow-hidden rounded-[1.5rem] bg-black glow-edge sm:rounded-[2rem]">
          {isYoutube ? (
            playing
              ? <iframe src={embed} className="absolute inset-0 size-full" allow="autoplay; fullscreen" title={`${BRAND} demo`} />
              : <div className="absolute inset-0 grid place-items-center text-left"><div className="scale-75 sm:scale-100"><CommentToDm compact /></div></div>
          ) : (
            <video
              ref={video}
              src={VSL_URL}
              className={`absolute inset-0 size-full ${playing ? 'object-contain' : 'object-cover'}`}
              muted
              loop
              playsInline
              preload="metadata"
            />
          )}
          {!playing && (
            <button onClick={play} className="group absolute inset-0 grid place-items-center bg-gradient-to-t from-black/60 via-black/10 to-black/20" aria-label="Play video with sound">
              <span className="relative grid size-20 place-items-center rounded-full btn-primary !p-0 transition group-hover:scale-105 sm:size-24">
                <span className="absolute inset-0 animate-ping rounded-full bg-white/20" />
                <Play className="relative size-8 fill-current sm:size-9" />
              </span>
              <span className="absolute bottom-4 left-5 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-ink glass-nav sm:bottom-6 sm:left-7">
                <span className="size-1.5 rounded-full bg-coral" /> Tap to watch with sound
              </span>
            </button>
          )}
        </div>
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
    <section className="relative px-6 py-16 sm:py-28">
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
    <section className="relative px-6 py-16 sm:py-28">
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
    <section id="workflows" className="relative px-6 py-16 sm:py-28">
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

function KeywordOrbit() {
  const inner = ['LINK', '🔗', 'price?', 'GUIDE', '❤️', 'PLAN'];
  const outer = ['how much', 'kitna hai?', 'precio', 'send pls 🙏', 'BOOK', 'info', 'waitlist', 'course', 'link??', 'need this'];
  const Ring = ({ items, r, dur, rev }: { items: string[]; r: number; dur: number; rev?: boolean }) => (
    <div className="orbit-ring absolute left-1/2 top-1/2" style={{ ['--dur' as any]: `${dur}s`, animationDirection: rev ? 'reverse' : 'normal' }}>
      <div className="absolute rounded-full border border-white/10" style={{ width: r * 2, height: r * 2, left: -r, top: -r }} />
      {items.map((w, k) => {
        const a = (360 / items.length) * k;
        const hot = k % 3 === 0;
        return (
          <div key={w} className="absolute left-0 top-0" style={{ transform: `rotateZ(${a}deg) translateX(${r}px)`, transformStyle: 'preserve-3d' }}>
            <div style={{ transform: `rotateZ(${-a}deg)`, transformStyle: 'preserve-3d' }}>
            <div className="orbit-chip" style={{ ['--dur' as any]: `${dur}s`, animationDirection: rev ? 'reverse' : 'normal' }}>
            <div style={{ transform: 'rotateX(-64deg)', transformStyle: 'preserve-3d' }}>
              <span className={`block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-4 py-2 font-mono text-sm shadow-[0_10px_30px_-10px_rgba(0,0,0,.8)] ${hot ? 'ig-gradient font-semibold text-white' : 'glass-nav text-ink'}`}>{w}</span>
            </div>
            </div>
            </div>
          </div>
        );
      })}
    </div>
  );
  return (
    <section className="relative overflow-hidden px-6 py-6 sm:py-20">
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(40% 50% at 50% 50%, rgba(214,41,118,.16), transparent 70%)' }} />
      <div className="relative mx-auto h-[230px] max-w-5xl sm:h-[520px]">
        <div className="absolute inset-0 origin-center scale-[0.52] sm:scale-100" style={{ perspective: 1100 }}>
          <div className="absolute inset-0" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(64deg)' }}>
            <Ring items={inner} r={170} dur={26} />
            <Ring items={outer} r={300} dur={40} rev />
          </div>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="absolute inset-0 -m-10 animate-ping rounded-full bg-[#D62976]/10 [animation-duration:3s]" />
            <img src="/murmur-icon.svg" alt="" className="animate-float relative size-28 rounded-[26%] drop-shadow-[0_25px_45px_rgba(10,132,255,.45)]" />
          </div>
        </div>
      </div>
      <motion.div {...reveal} className="relative mt-0 text-center sm:-mt-6">
        <h3 className="font-display text-[clamp(2rem,4.5vw,3.6rem)] leading-none text-ink">Any word. Any language. <span className="italic text-gradient">Even emoji.</span></h3>
        <p className="mx-auto mt-4 max-w-lg text-muted">Murmur listens for the words your audience actually types, in Hinglish, Spanish or just a 🔗, and answers in seconds.</p>
      </motion.div>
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
    <section className="relative px-6 py-16 sm:py-28">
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
    <section id="pricing" className="relative px-6 py-16 sm:py-28">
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
    <section className="relative px-6 py-16 sm:py-28">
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
    <section className="relative overflow-hidden px-6 py-20 sm:py-36">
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
    <footer className="relative border-t border-white/5 pt-12 sm:pt-16">
      <div className="relative">
        <p className="pointer-events-none relative z-10 px-6 text-center font-display text-[clamp(2.2rem,6vw,4.6rem)] leading-none text-ink">
          Every comment gets <span className="italic text-gradient">an answer.</span>
        </p>
        <BubblePile className="-mt-6 h-[240px] w-full md:h-[320px]" />
      </div>

      <div className="relative z-10 flex items-center justify-center gap-2 pb-6 pt-4 text-sm text-muted">
        Made with
        <span className="inline-block animate-[heartbeat_1.4s_ease-in-out_infinite] text-[#FF3B5C]">♥</span>
        for creators, by creators
      </div>

      <div className="border-t border-white/5 px-6 pb-8 pt-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 md:flex-row">
          <Logo />
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-faint">
            <Link to="/case-study" className="hover:text-ink">Case study</Link>
            <Link to="/tutorial" className="hover:text-ink">Tutorial</Link>
            <a href="/privacy" className="hover:text-ink">Privacy</a>
            <a href="/terms" className="hover:text-ink">Terms</a>
            <a href="/data-deletion" className="hover:text-ink">Data deletion</a>
          </div>
          <p className="text-center text-xs text-faint">© 2026 {BRAND}. Not affiliated with Meta or Instagram.</p>
        </div>
      </div>
    </footer>
  );
}

function StickyBar({ onStart, seatsLeft }: { onStart: () => void; seatsLeft: number | null }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      const past = y > window.innerHeight * 0.8;
      const nearEnd = y + window.innerHeight > document.body.scrollHeight - 200;
      // Phones: tuck it away while reading downwards so it never covers headings.
      const dy = y - last;
      if (Math.abs(dy) < 6) return;
      if (window.innerWidth < 768) setShow(past && !nearEnd && dy < 0);
      else setShow(past && !nearEnd);
      last = y;
    };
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
