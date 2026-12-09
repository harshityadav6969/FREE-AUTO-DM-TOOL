import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import {
  Plus, Trash2, Pencil, X, Loader2, ArrowLeft, Film, Image as ImageIcon, Globe2, MessageCircle,
  Sparkles, Link as LinkIcon, Reply, FlaskConical, Check, Crown, Send,
} from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useIgAccounts } from '../lib/igAccounts';
import { usePlan } from '../lib/billing';
import { limitsFor, isUnlimited } from '../lib/plans';
import { matchComment, type MatchMode } from '../lib/matcher';
import { WORKFLOW_TEMPLATES, templateById, type WorkflowTemplate } from '../lib/templates';
import { cn } from '../lib/utils';

export type Rule = {
  id: string;
  name?: string;
  triggerKeyword: string;
  resource: string;
  isActive: boolean;
  mediaId?: string | null;
  matchMode?: MatchMode;
  keywords?: string[];
  excludeWords?: string[];
  linkUrl?: string;
  linkLabel?: string;
  publicReplies?: string[];
  onlyDms?: boolean;
  templateId?: string;
  sentCount?: number;
};

type Media = { id: string; kind: string; media_url: string; thumbnail_url?: string; caption: string; permalink: string };

type Draft = {
  id?: string;
  name: string;
  scope: 'post' | 'all' | 'dm';
  matchMode: MatchMode;
  keywords: string[];
  excludeWords: string[];
  dm: string;
  linkUrl: string;
  linkLabel: string;
  publicReplies: string[];
  templateId?: string;
};

const emptyDraft = (hasPost: boolean): Draft => ({
  name: '',
  scope: hasPost ? 'post' : 'all',
  matchMode: 'contains',
  keywords: [],
  excludeWords: [],
  dm: '',
  linkUrl: '',
  linkLabel: '',
  publicReplies: [],
});

function fromTemplate(t: WorkflowTemplate, hasPost: boolean): Draft {
  return {
    ...emptyDraft(hasPost),
    name: t.name,
    matchMode: t.match,
    keywords: [...t.keywords],
    dm: t.dm,
    linkLabel: t.linkLabel || '',
    publicReplies: [...t.publicReplies],
    templateId: t.id,
  };
}

function fromRule(r: Rule): Draft {
  return {
    id: r.id,
    name: r.name || '',
    scope: r.onlyDms ? 'dm' : r.mediaId ? 'post' : 'all',
    matchMode: r.matchMode || (r.triggerKeyword?.trim() === '*' ? 'any' : 'contains'),
    keywords: r.keywords?.length ? r.keywords : (r.triggerKeyword || '').split(',').map((s) => s.trim()).filter((s) => s && s !== '*'),
    excludeWords: r.excludeWords || [],
    dm: r.resource || '',
    linkUrl: r.linkUrl || '',
    linkLabel: r.linkLabel || '',
    publicReplies: r.publicReplies || [],
    templateId: r.templateId,
  };
}

export default function FlowBuilder() {
  const { user } = useAuth();
  const { primary } = useIgAccounts();
  const { plan } = usePlan();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mediaId = params.get('mediaId') && params.get('mediaId') !== 'all' ? params.get('mediaId')! : '';
  const accountId = params.get('accountId') || primary?.id || '';

  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState<Media | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [upgrade, setUpgrade] = useState(false);

  // Live rules for the whole account (needed for plan limits), filtered below.
  useEffect(() => {
    if (!user || !accountId) return setLoading(false);
    return onSnapshot(
      collection(db, `users/${user.uid}/accounts/${accountId}/rules`),
      (s) => {
        setRules(s.docs.map((d) => ({ id: d.id, ...d.data() } as Rule)));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [user, accountId]);

  useEffect(() => {
    if (!mediaId || !primary?.pageAccessToken) return;
    axios
      .post('/api/ig/media', { accessToken: primary.pageAccessToken, igUserId: primary.instagramId || '', tokenExpiresAt: primary.tokenExpiresAt || '', limit: 50 }, { timeout: 25000 })
      .then((r) => setPost((r.data.data || []).find((m: Media) => m.id === mediaId) || null))
      .catch(() => {});
  }, [mediaId, primary]);

  const activeCount = rules.filter((r) => r.isActive !== false).length;
  const canAdd = isUnlimited(plan) || activeCount < limitsFor(plan).automations;

  const openNew = (t?: WorkflowTemplate) => {
    if (!canAdd) return setUpgrade(true);
    setDraft(t ? fromTemplate(t, Boolean(mediaId)) : emptyDraft(Boolean(mediaId)));
  };

  // Deep links: /automation?template=giveaway or ?new=1
  useEffect(() => {
    if (loading) return;
    const t = templateById(params.get('template') || undefined);
    if (t || params.get('new')) {
      openNew(t);
      params.delete('template');
      params.delete('new');
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const shown = useMemo(
    () => (mediaId ? rules.filter((r) => r.mediaId === mediaId || (!r.mediaId && !r.onlyDms)) : rules),
    [rules, mediaId]
  );

  const toggle = (r: Rule) => {
    if (r.isActive === false && !canAdd) return setUpgrade(true);
    updateDoc(doc(db, `users/${user!.uid}/accounts/${accountId}/rules`, r.id), { isActive: r.isActive === false }).catch(() => {});
  };
  const remove = (r: Rule) => {
    if (!confirm(`Delete “${r.name || r.triggerKeyword}”?`)) return;
    deleteDoc(doc(db, `users/${user!.uid}/accounts/${accountId}/rules`, r.id)).catch(() => {});
  };

  if (!accountId) {
    return (
      <div className="py-24 text-center">
        <h2 className="font-display text-4xl">Connect Instagram first</h2>
        <p className="mt-3 text-muted">Automations need a connected Business or Creator account.</p>
        <button onClick={() => navigate('/connect-instagram')} className="btn-primary mt-8">Connect Instagram</button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex items-start gap-3">
          {mediaId && (
            <button onClick={() => navigate('/media')} className="mt-2 rounded-xl p-2 text-muted hover:bg-white/5 hover:text-ink" aria-label="Back">
              <ArrowLeft className="size-5" />
            </button>
          )}
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-2">{mediaId ? 'This post' : 'All automations'}</p>
            <h1 className="mt-1 font-display text-5xl leading-none">Automations</h1>
            <p className="mt-2 text-sm text-muted">
              {activeCount} active{!isUnlimited(plan) && ` of ${limitsFor(plan).automations} on Free`}
            </p>
          </div>
        </div>
        <button onClick={() => openNew()} className="btn-primary">
          <Plus className="size-4" /> New automation
        </button>
      </div>

      {mediaId && (
        <div className="flex items-center gap-4 rounded-3xl p-4 glass">
          {post ? (
            <img src={post.thumbnail_url || post.media_url} alt="" className="size-16 rounded-2xl object-cover" />
          ) : (
            <div className="size-16 animate-pulse rounded-2xl bg-white/5" />
          )}
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs text-faint">{post?.kind === 'REEL' ? <Film className="size-3" /> : <ImageIcon className="size-3" />} {post?.kind || 'Post'}</p>
            <p className="line-clamp-2 text-sm text-ink">{post?.caption || 'Loading post…'}</p>
          </div>
        </div>
      )}

      {/* Quick-start workflows */}
      <div>
        <p className="mb-3 text-sm text-muted">Start from a workflow</p>
        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
          {WORKFLOW_TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => openNew(t)}
              className="group relative min-w-[170px] overflow-hidden rounded-2xl p-4 text-left glass transition hover:-translate-y-0.5"
            >
              <div className="absolute -right-6 -top-6 size-16 rounded-full opacity-40 blur-xl transition group-hover:opacity-80" style={{ background: t.color }} />
              <span className="text-2xl">{t.emoji}</span>
              <p className="mt-2 text-sm font-semibold text-ink">{t.name}</p>
              <p className="text-[11px] text-faint">{t.match === 'any' ? 'Any comment' : t.keywords.slice(0, 2).join(', ')}</p>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((k) => <div key={k} className="h-44 animate-pulse rounded-3xl bg-white/[0.03]" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center">
          <Sparkles className="mx-auto size-8 text-violet-2" />
          <h3 className="mt-4 text-xl font-semibold">No automations yet</h3>
          <p className="mt-2 text-sm text-muted">Pick a workflow above, or build one from scratch.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence>
            {shown.map((r) => (
              <RuleCard key={r.id} rule={r} onEdit={() => setDraft(fromRule(r))} onToggle={() => toggle(r)} onDelete={() => remove(r)} />
            ))}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {draft && (
          <Editor
            draft={draft}
            mediaId={mediaId}
            onClose={() => setDraft(null)}
            onSave={async (d) => {
              const keywords = d.keywords.map((k) => k.trim()).filter(Boolean);
              const data = {
                name: d.name.trim() || (d.matchMode === 'any' ? 'Every comment' : keywords.join(', ')),
                triggerKeyword: (d.matchMode === 'any' ? '*' : keywords.join(',')).slice(0, 64),
                resource: d.dm.trim().slice(0, 500),
                matchMode: d.matchMode,
                keywords,
                excludeWords: d.excludeWords,
                linkUrl: d.linkUrl.trim(),
                linkLabel: d.linkLabel.trim(),
                publicReplies: d.publicReplies.filter(Boolean).slice(0, 6),
                onlyDms: d.scope === 'dm',
                mediaId: d.scope === 'post' ? mediaId || null : null,
                templateId: d.templateId || '',
              };
              const ref = collection(db, `users/${user!.uid}/accounts/${accountId}/rules`);
              if (d.id) await updateDoc(doc(ref, d.id), { ...data, updatedAt: serverTimestamp() });
              else await addDoc(ref, { ...data, isActive: true, requireFollow: false, delay: 0, sentCount: 0, createdAt: serverTimestamp() });
              setDraft(null);
            }}
          />
        )}
        {upgrade && <UpgradeModal onClose={() => setUpgrade(false)} />}
      </AnimatePresence>
    </div>
  );
}

function RuleCard({ rule, onEdit, onToggle, onDelete }: { key?: string; rule: Rule; onEdit: () => void; onToggle: () => void; onDelete: () => void }) {
  const d = fromRule(rule);
  const on = rule.isActive !== false;
  const t = templateById(rule.templateId);
  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className={cn('rounded-3xl p-5 glass transition', !on && 'opacity-55')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-ink">
            {t && <span>{t.emoji}</span>}
            <span className="truncate">{d.name || 'Automation'}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
            {d.scope === 'dm' ? <><MessageCircle className="size-3" /> DM keywords</> : d.scope === 'post' ? <><Film className="size-3" /> One post</> : <><Globe2 className="size-3" /> All posts & reels</>}
            · {rule.sentCount || 0} sent
          </p>
        </div>
        <button onClick={onToggle} role="switch" aria-checked={on} className={cn('relative h-6 w-11 shrink-0 rounded-full transition', on ? 'bg-gradient-to-r from-violet to-coral' : 'bg-white/10')}>
          <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {d.matchMode === 'any' ? (
          <span className="chip text-peach">✦ Any comment</span>
        ) : (
          d.keywords.map((k) => <span key={k} className="chip text-ink">{d.matchMode === 'exact' ? `= ${k}` : k}</span>)
        )}
        {d.excludeWords.map((k) => <span key={k} className="chip text-coral/80 line-through decoration-coral/50">{k}</span>)}
      </div>

      <div className="mt-4 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm text-white" style={{ background: 'linear-gradient(135deg,rgba(139,108,255,.45),rgba(255,107,74,.35))' }}>
        <p className="line-clamp-2">{d.dm}</p>
        {d.linkUrl && <p className="mt-1 truncate text-xs text-white/75">🔗 {d.linkUrl}</p>}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-faint">
        <span>{d.publicReplies.length ? `${d.publicReplies.length} public repl${d.publicReplies.length > 1 ? 'ies' : 'y'}` : 'No public reply'}</span>
        <div className="flex gap-1">
          <button onClick={onEdit} className="rounded-lg p-2 hover:bg-white/5 hover:text-ink" aria-label="Edit"><Pencil className="size-4" /></button>
          <button onClick={onDelete} className="rounded-lg p-2 hover:bg-coral/10 hover:text-coral" aria-label="Delete"><Trash2 className="size-4" /></button>
        </div>
      </div>
    </motion.div>
  );
}

function ChipInput({ value, onChange, placeholder, tone = 'ink' }: { value: string[]; onChange: (v: string[]) => void; placeholder: string; tone?: 'ink' | 'coral' }) {
  const [text, setText] = useState('');
  const add = () => {
    const parts = text.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...value, ...parts])]);
    setText('');
  };
  return (
    <div className="input flex min-h-[48px] flex-wrap items-center gap-1.5 !py-2">
      {value.map((k) => (
        <span key={k} className={cn('chip', tone === 'coral' ? 'text-coral' : 'text-ink')}>
          {k}
          <button type="button" onClick={() => onChange(value.filter((v) => v !== k))} aria-label={`Remove ${k}`}><X className="size-3" /></button>
        </span>
      ))}
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
          if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        placeholder={value.length ? '' : placeholder}
        className="min-w-[120px] flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
      />
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between text-sm font-medium text-ink">
        {label} {hint && <span className="text-xs font-normal text-faint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function Editor({ draft, mediaId, onClose, onSave }: { draft: Draft; mediaId: string; onClose: () => void; onSave: (d: Draft) => Promise<void> }) {
  const [d, setD] = useState<Draft>(draft);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [test, setTest] = useState('');
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  const result = test ? matchComment({ matchMode: d.matchMode, keywords: d.keywords, excludeWords: d.excludeWords }, test) : null;

  const save = async () => {
    if (d.matchMode !== 'any' && !d.keywords.length) return setErr('Add at least one keyword, or choose “Any comment”.');
    if (d.scope === 'dm' && d.matchMode === 'any') return setErr('DM automations need keywords.');
    if (!d.dm.trim()) return setErr('Write the DM to send.');
    if (d.linkUrl && !/^https?:\/\//i.test(d.linkUrl.trim())) return setErr('Links must start with https://');
    setErr('');
    setSaving(true);
    try {
      await onSave(d);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save');
      setSaving(false);
    }
  };

  const modes: { id: MatchMode; label: string; sub: string }[] = [
    { id: 'contains', label: 'Keywords', sub: 'comment contains a word' },
    { id: 'exact', label: 'Exact', sub: 'comment is exactly the word' },
    { id: 'any', label: 'Any comment', sub: 'reply to everyone' },
  ];

  return (
    <div className="fixed inset-0 z-[150] flex justify-end">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
        className="relative flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-night-2"
      >
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-violet-2">{d.id ? 'Edit' : 'New'} automation</p>
            <input value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="Name it (e.g. Preset pack)" className="mt-1 w-full bg-transparent font-display text-3xl outline-none placeholder:text-faint" />
          </div>
          <button onClick={onClose} className="rounded-xl p-2 text-muted hover:bg-white/5" aria-label="Close"><X className="size-5" /></button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
          {/* Workflow presets */}
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {WORKFLOW_TEMPLATES.map((t) => (
              <button key={t.id} onClick={() => setD({ ...fromTemplate(t, Boolean(mediaId)), id: d.id, scope: d.scope })} className={cn('chip whitespace-nowrap transition hover:text-ink', d.templateId === t.id ? '!border-violet text-ink' : 'text-muted')}>
                {t.emoji} {t.name}
              </button>
            ))}
          </div>

          <Field label="Where">
            <div className="grid grid-cols-3 gap-2">
              {([
                ['post', 'This post', Film, !mediaId],
                ['all', 'All posts & reels', Globe2, false],
                ['dm', 'Incoming DMs', MessageCircle, false],
              ] as const).map(([id, label, Icon, disabled]) => (
                <button key={id} type="button" disabled={disabled} onClick={() => set('scope', id)} className={cn('rounded-2xl border px-3 py-3 text-left text-sm transition disabled:opacity-30', d.scope === id ? 'border-violet bg-violet/10 text-ink' : 'border-white/10 text-muted hover:border-white/20')}>
                  <Icon className="mb-1.5 size-4" />
                  {label}
                </button>
              ))}
            </div>
            {!mediaId && <p className="mt-2 text-xs text-faint">To target one reel, open it from Posts & Reels.</p>}
          </Field>

          <Field label="When someone comments">
            <div className="grid grid-cols-3 gap-2">
              {modes.map((m) => (
                <button key={m.id} type="button" onClick={() => set('matchMode', m.id)} className={cn('rounded-2xl border px-3 py-3 text-left transition', d.matchMode === m.id ? 'border-coral bg-coral/10' : 'border-white/10 hover:border-white/20')}>
                  <p className="text-sm font-semibold text-ink">{m.label}</p>
                  <p className="text-[11px] text-faint">{m.sub}</p>
                </button>
              ))}
            </div>
          </Field>

          {d.matchMode !== 'any' && (
            <Field label="Keywords" hint="Enter or comma to add · case-insensitive">
              <ChipInput value={d.keywords} onChange={(v) => set('keywords', v)} placeholder="LINK, guide, price…" />
            </Field>
          )}

          <Field label="Ignore comments containing" hint="optional">
            <ChipInput value={d.excludeWords} onChange={(v) => set('excludeWords', v)} placeholder="spam, scam…" tone="coral" />
          </Field>

          <Field label="Send this DM" hint={`${d.dm.length}/500`}>
            <textarea value={d.dm} maxLength={500} onChange={(e) => set('dm', e.target.value)} rows={4} placeholder="Hey! Here’s the link you asked for 👇" className="input resize-none" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
            <Field label="Link" hint="optional">
              <div className="relative">
                <LinkIcon className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <input value={d.linkUrl} onChange={(e) => set('linkUrl', e.target.value)} placeholder="https://…" className="input !pl-10" />
              </div>
            </Field>
            <Field label="Link label">
              <input value={d.linkLabel} onChange={(e) => set('linkLabel', e.target.value)} placeholder="Get it here" className="input" />
            </Field>
          </div>

          {d.scope !== 'dm' && (
            <Field label="Public replies" hint="rotated at random, so it never looks like a bot">
              <ChipInput value={d.publicReplies} onChange={(v) => set('publicReplies', v)} placeholder="Sent! Check your DMs 📩" />
            </Field>
          )}

          {/* Live tester */}
          <div className="rounded-3xl p-5 glass">
            <p className="flex items-center gap-2 text-sm font-medium text-ink"><FlaskConical className="size-4 text-mint" /> Try a comment</p>
            <input value={test} onChange={(e) => setTest(e.target.value)} placeholder="e.g. omg send me the link pls" className="input mt-3" />
            {test && (
              <div className="mt-4 space-y-2">
                {result ? (
                  <>
                    <p className="flex items-center gap-2 text-xs text-mint"><Check className="size-3.5" /> Matches{result !== '*' ? ` “${result}”` : ''}, this DM would be sent:</p>
                    <div className="max-w-[85%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm text-white" style={{ background: 'linear-gradient(135deg,#8B6CFF,#FF6B4A)' }}>
                      {d.dm || '…'}
                      {d.linkUrl && <span className="mt-1 block text-xs text-white/80">{d.linkLabel ? `${d.linkLabel}: ` : ''}{d.linkUrl}</span>}
                    </div>
                    {d.scope !== 'dm' && d.publicReplies[0] && <p className="flex items-center gap-1.5 text-xs text-faint"><Reply className="size-3" /> Public reply: “{d.publicReplies[0]}”</p>}
                  </>
                ) : (
                  <p className="text-xs text-coral">No match, nothing would be sent.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/5 px-6 py-4">
          <p className="text-sm text-coral">{err}</p>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {d.id ? 'Save' : 'Go live'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function UpgradeModal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative w-full max-w-sm rounded-3xl p-8 text-center glass glow-edge">
        <Crown className="mx-auto size-8 text-peach" />
        <h3 className="mt-4 font-display text-3xl">You’ve hit the Free limit</h3>
        <p className="mt-2 text-sm text-muted">Free includes {limitsFor('free').automations} active automations. Pro is unlimited, for $4/month.</p>
        <button onClick={() => navigate('/billing')} className="btn-primary mt-6 w-full">Go unlimited</button>
        <button onClick={onClose} className="mt-3 text-sm text-faint hover:text-ink">Not now</button>
      </motion.div>
    </div>
  );
}
