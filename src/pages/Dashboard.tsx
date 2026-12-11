import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ArrowRight, Zap, Send, AlertCircle, Clapperboard, Wand2, Instagram, Crown } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useIgAccounts } from '../lib/igAccounts';
import { usePlan } from '../lib/billing';
import { isUnlimited, limitsFor } from '../lib/plans';
import { useMonthlyUsage } from '../components/Layout';
import { WORKFLOW_TEMPLATES } from '../lib/templates';
import CommentToDm from '../components/CommentToDm';

type Log = { id: string; type?: string; text?: string; fromUsername?: string; keyword?: string; at?: string; ruleName?: string };

function ago(iso?: string) {
  if (!iso) return '';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { primary, connected } = useIgAccounts();
  const { plan } = usePlan();
  const dms = useMonthlyUsage();
  const navigate = useNavigate();
  const [rules, setRules] = useState({ total: 0, active: 0 });
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    if (!user || !primary?.id) return;
    const base = `users/${user.uid}/accounts/${primary.id}`;
    const a = onSnapshot(collection(db, `${base}/rules`), (s) =>
      setRules({ total: s.size, active: s.docs.filter((d) => d.get('isActive') !== false).length }), () => {});
    const b = onSnapshot(query(collection(db, `${base}/logs`), orderBy('at', 'desc'), limit(6)), (s) =>
      setLogs(s.docs.map((d) => ({ id: d.id, ...d.data() } as Log))), () => {});
    return () => { a(); b(); };
  }, [user, primary?.id]);

  const failed = logs.filter((l) => l.type === 'DM_FAILED').length;
  const stats = [
    { label: 'DMs this month', value: dms, sub: isUnlimited(plan) ? 'unlimited plan' : `of ${limitsFor(plan).dmsPerMonth}`, icon: Send },
    { label: 'Live automations', value: rules.active, sub: `${rules.total} total`, icon: Zap },
    { label: 'Recent failures', value: failed, sub: 'last 6 events', icon: AlertCircle },
  ];

  return (
    <div className="space-y-10">
      <div className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-2">{connected && primary?.username ? `@${primary.username}` : 'Welcome'}</p>
          <h1 className="mt-2 font-display text-[clamp(2.6rem,5vw,4.2rem)] leading-[0.95]">
            {connected ? <>Your comments are <span className="italic text-gradient">in good hands.</span></> : <>Let’s get your <span className="italic text-gradient">first DM</span> out.</>}
          </h1>
          <p className="mt-4 max-w-lg text-muted">
            {connected ? 'Pick a reel, choose a workflow, and every matching comment gets a DM within seconds.' : 'Connect your Instagram Business or Creator account. It takes about a minute.'}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {connected ? (
              <>
                <button onClick={() => navigate('/media')} className="btn-primary"><Clapperboard className="size-4" /> Automate a reel</button>
                <button onClick={() => navigate('/templates')} className="btn-ghost"><Wand2 className="size-4" /> Browse workflows</button>
              </>
            ) : (
              <button onClick={() => navigate('/connect-instagram')} className="btn-primary"><Instagram className="size-4" /> Connect Instagram</button>
            )}
          </div>
          {plan === 'founder' && (
            <p className="mt-6 inline-flex items-center gap-2 chip text-peach"><Crown className="size-3.5" /> You’re a founding member: Pro, free for life.</p>
          )}
        </div>
        <div className="hidden scale-90 lg:block"><CommentToDm compact /></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s, k) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.06 }} className="rounded-3xl p-6 glass">
            <s.icon className="size-5 text-coral" />
            <p className="mt-4 font-display text-5xl tabular-nums">{s.value}</p>
            <p className="mt-1 text-sm text-ink">{s.label}</p>
            <p className="text-xs text-faint">{s.sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-3xl p-6 glass">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Latest activity</h2>
            <button onClick={() => navigate('/logs')} className="flex items-center gap-1 text-xs text-muted hover:text-ink">All activity <ArrowRight className="size-3" /></button>
          </div>
          {logs.length === 0 ? (
            <p className="py-10 text-center text-sm text-faint">Nothing yet. When someone comments a keyword, it shows up here live.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {logs.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className={`size-2 shrink-0 rounded-full ${l.type === 'DM_SENT' ? 'bg-mint' : l.type === 'DM_FAILED' || l.type === 'LIMIT' ? 'bg-coral' : 'bg-faint'}`} />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-ink">{l.fromUsername ? `@${l.fromUsername}` : 'Someone'}</span>{' '}
                    <span className="text-muted">“{l.text}”</span>
                  </span>
                  <span className="shrink-0 text-xs text-faint">{ago(l.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-3xl p-6 glass">
          <h2 className="mb-4 font-semibold">Quick workflows</h2>
          <div className="grid grid-cols-2 gap-2">
            {WORKFLOW_TEMPLATES.map((t) => (
              <button key={t.id} onClick={() => navigate(`/automation?template=${t.id}`)} className="rounded-2xl bg-white/[0.04] p-3 text-left text-sm transition hover:bg-white/[0.08]">
                <span className="text-xl">{t.emoji}</span>
                <p className="mt-1 font-medium text-ink">{t.name}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
