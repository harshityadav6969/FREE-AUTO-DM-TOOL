import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Globe2 } from 'lucide-react';
import { WORKFLOW_TEMPLATES } from '../lib/templates';

export default function Templates() {
  const navigate = useNavigate();
  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-2">Workflows</p>
        <h1 className="mt-1 font-display text-5xl leading-none">Ready-made workflows</h1>
        <p className="mt-2 text-sm text-muted">Use one on every post, or open a reel in Posts & Reels and apply it there.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {WORKFLOW_TEMPLATES.map((t, k) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: k * 0.05 }}
            className="group relative flex flex-col overflow-hidden rounded-3xl p-6 glass"
          >
            <div className="absolute -right-10 -top-10 size-32 rounded-full opacity-30 blur-2xl transition group-hover:opacity-60" style={{ background: t.color }} />
            <span className="text-3xl">{t.emoji}</span>
            <h3 className="mt-4 text-lg font-semibold">{t.name}</h3>
            <p className="mt-1 text-sm text-muted">{t.description}</p>
            <div className="mt-5 flex-1 space-y-2 text-[13px]">
              <div className="rounded-2xl bg-white/[0.05] px-3 py-2 text-muted">
                Comment: <span className="text-ink">{t.match === 'any' ? 'anything' : t.keywords.join(', ')}</span>
              </div>
              <div className="ml-6 rounded-2xl rounded-tr-md px-3 py-2 text-white" style={{ background: 'linear-gradient(135deg,rgba(139,108,255,.55),rgba(255,107,74,.45))' }}>{t.dm}</div>
            </div>
            <div className="mt-6 flex gap-2">
              <button onClick={() => navigate('/media')} className="btn-primary flex-1 !py-2.5 text-xs">Pick a reel <ArrowRight className="size-3.5" /></button>
              <button onClick={() => navigate(`/automation?template=${t.id}`)} className="btn-ghost !py-2.5 text-xs" title="Use on all posts"><Globe2 className="size-3.5" /> All posts</button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
