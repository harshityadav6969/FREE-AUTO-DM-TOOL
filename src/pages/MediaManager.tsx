import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  RotateCw,
  Image as ImageIcon,
  Play,
  Zap,
  Plus,
  Loader2,
  ChevronDown,
  Instagram,
  Heart,
  MessageCircle,
  ChevronRight,
  Film,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { persistIgAccount, useIgAccounts } from '../lib/igAccounts';
import { db } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { WORKFLOW_TEMPLATES } from '../lib/templates';
import axios from 'axios';

type MediaKind = 'ALL' | 'POST' | 'REEL' | 'VIDEO' | 'CAROUSEL';

interface IGMEDIA {
  id: string;
  media_type: string;
  kind: 'POST' | 'REEL' | 'VIDEO' | 'CAROUSEL';
  media_url: string;
  thumbnail_url?: string;
  caption: string;
  timestamp: string;
  permalink: string;
  like_count?: number;
  comments_count?: number;
  ruleCount?: number;
}

interface Account {
  id: string;
  instagramId: string;
  username: string;
  pageAccessToken: string;
  tokenExpiresAt?: string;
  profilePicture: string;
}

function MediaBadge({ kind }: { kind: IGMEDIA['kind'] }) {
  if (kind === 'REEL')
    return (
      <span className="absolute top-3 left-3 flex items-center gap-1 bg-black/40 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full border border-white/15">
        <Film className="size-3" /> Reel
      </span>
    );
  if (kind === 'VIDEO')
    return (
      <span className="absolute top-3 left-3 flex items-center gap-1 bg-black/40 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full border border-white/15">
        <Play className="size-3 fill-white" /> Video
      </span>
    );
  if (kind === 'CAROUSEL')
    return (
      <span className="absolute top-3 left-3 flex items-center gap-1 bg-black/40 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full border border-white/15">
        <ImageIcon className="size-3" /> Album
      </span>
    );
  return null;
}

export default function MediaManager() {
  const { user } = useAuth();
  const { accounts: ctxAccounts, primary, loading: ctxLoading } = useIgAccounts();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [commentsItem, setCommentsItem] = useState<IGMEDIA | null>(null);
  const [media, setMedia] = useState<IGMEDIA[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MediaKind>('ALL');
  const [nextCursor, setNextCursor] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [accountDropOpen, setAccountDropOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fromCtx = ctxAccounts.map((a) => ({
      id: a.id,
      instagramId: a.instagramId,
      username: a.username,
      pageAccessToken: a.pageAccessToken,
      tokenExpiresAt: a.tokenExpiresAt,
      profilePicture: a.profilePicture || '',
    }));
    setAccounts(fromCtx);
    if (fromCtx.length > 0 && !selectedAccountId) {
      setSelectedAccountId(fromCtx[0].instagramId || fromCtx[0].id);
    }
  }, [ctxAccounts, selectedAccountId]);

  const getAccount = useCallback(() => {
    return (
      accounts.find((a) => a.instagramId === selectedAccountId || a.id === selectedAccountId) ||
      (primary
        ? {
            id: primary.id,
            instagramId: primary.instagramId,
            username: primary.username,
            pageAccessToken: primary.pageAccessToken,
            tokenExpiresAt: primary.tokenExpiresAt,
            profilePicture: primary.profilePicture || '',
          }
        : null)
    );
  }, [accounts, selectedAccountId, primary]);

  const enrichWithRules = useCallback(
    async (items: IGMEDIA[], accountId: string) => {
      if (!user?.uid) return items;
      try {
        const snap = await getDocs(collection(db, `users/${user.uid}/accounts/${accountId}/rules`));
        const counts = new Map<string, number>();
        snap.docs.forEach((d) => {
          const m = d.get('mediaId');
          if (m && d.get('isActive') !== false) counts.set(m, (counts.get(m) || 0) + 1);
        });
        return items.map((item) => ({ ...item, ruleCount: counts.get(item.id) || 0 }));
      } catch {
        return items;
      }
    },
    [user]
  );

  const fetchMedia = useCallback(
    async (cursor = '', append = false) => {
      const account = getAccount();
      if (!account?.pageAccessToken) return;

      append ? setLoadingMore(true) : setLoading(true);
      if (!append) setFetchError('');

      try {
        const res = await axios.post(
          '/api/ig/media',
          {
            accessToken: account.pageAccessToken,
            igUserId: account.instagramId || '',
            tokenExpiresAt: account.tokenExpiresAt || '',
            after: cursor,
            limit: 25,
          },
          { timeout: 25000 }
        );

        if (res.data.refreshedToken && user?.uid) {
          await persistIgAccount(user.uid, res.data.refreshedToken, account.instagramId || account.id, {
            expiresIn: Number(res.data.expiresIn || 0) || undefined,
            tokenType: 'long-lived',
          });
        }

        const rawList: IGMEDIA[] = res.data.data || [];

        if (res.data.expired || res.data.code === 190) {
          setFetchError('expired');
        } else if (res.data.error) {
          // Include Instagram's own message and code; the generic text alone
          // doesn't say what to fix (permissions, account type, tester...).
          const meta = res.data.details?.error || res.data.details || {};
          const detail =
            typeof meta === 'string'
              ? meta
              : [meta.message || meta.error_message, meta.code ? `code ${meta.code}` : '', meta.error_subcode ? `subcode ${meta.error_subcode}` : '']
                  .filter(Boolean)
                  .join(' · ');
          const base = typeof res.data.error === 'string' ? res.data.error : 'Failed to fetch Instagram media';
          setFetchError(detail ? `${base}: ${detail}` : base);
        }

        const enriched = await enrichWithRules(rawList, account.id);
        setMedia((prev) => (append ? [...prev, ...enriched] : enriched));
        setNextCursor(res.data.nextCursor || '');
        setHasMore(Boolean(res.data.hasMore));
      } catch (e) {
        if (!append) {
          setFetchError(
            axios.isAxiosError(e) ? JSON.stringify(e.response?.data || e.message) : 'Could not load posts and reels.'
          );
          setMedia([]);
        }
      } finally {
        append ? setLoadingMore(false) : setLoading(false);
      }
    },
    [getAccount, user, enrichWithRules]
  );

  useEffect(() => {
    if (selectedAccountId && accounts.length) {
      setMedia([]);
      setNextCursor('');
      setHasMore(false);
      void fetchMedia();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, accounts.length]);

  const selectedAccount =
    accounts.find((a) => a.instagramId === selectedAccountId || a.id === selectedAccountId) || accounts[0];

  const filteredMedia = media.filter((m) => {
    const matchesFilter = filter === 'ALL' || m.kind === filter;
    const matchesSearch =
      (m.caption || '').toLowerCase().includes(search.toLowerCase()) || m.id.includes(search);
    return matchesFilter && matchesSearch;
  });

  const counts = {
    ALL: media.length,
    POST: media.filter((m) => m.kind === 'POST').length,
    REEL: media.filter((m) => m.kind === 'REEL').length,
    VIDEO: media.filter((m) => m.kind === 'VIDEO').length,
    CAROUSEL: media.filter((m) => m.kind === 'CAROUSEL').length,
  };

  if (ctxLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted" />
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="py-24 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-[2rem] glass">
          <Instagram className="size-9 text-violet-2" />
        </div>
        <h2 className="mt-6 font-display text-4xl">No account linked</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted">Connect an Instagram Business or Creator account to see your posts and reels.</p>
        <button onClick={() => navigate('/connect-instagram')} className="btn-primary mt-8">Connect Instagram</button>
      </div>
    );
  }

  const go = (item: IGMEDIA, template?: string) =>
    navigate(`/automation?mediaId=${item.id}&accountId=${selectedAccount?.id}${template ? `&template=${template}` : ''}`);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-2">Your content</p>
          <h1 className="mt-1 font-display text-5xl leading-none">Posts & Reels</h1>
          <p className="mt-2 text-sm text-muted">Tap any reel to give it a comment-to-DM automation.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button onClick={() => setAccountDropOpen(!accountDropOpen)} className="chip !py-2 text-ink">
              {selectedAccount?.profilePicture && <img src={selectedAccount.profilePicture} className="size-5 rounded-full object-cover" alt="" />}
              @{selectedAccount?.username || 'account'}
              {accounts.length > 1 && <ChevronDown className={cn('size-4 text-faint transition', accountDropOpen && 'rotate-180')} />}
            </button>
            <AnimatePresence>
              {accountDropOpen && accounts.length > 1 && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute left-0 top-full z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-night-2 shadow-2xl">
                  {accounts.map((a) => (
                    <button key={a.id} onClick={() => { setSelectedAccountId(a.instagramId || a.id); setAccountDropOpen(false); }} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-white/5">
                      {a.profilePicture && <img src={a.profilePicture} className="size-6 rounded-full" alt="" />}@{a.username}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input type="text" placeholder="Search captions" value={search} onChange={(e) => setSearch(e.target.value)} className="input !w-52 !rounded-full !py-2 !pl-10" />
          </div>
          <button onClick={() => fetchMedia()} disabled={loading} className="chip !p-2.5 text-ink disabled:opacity-40" aria-label="Refresh">
            <RotateCw className={cn('size-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {fetchError === 'expired' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-coral/30 bg-coral/10 p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-ink">Your Instagram session expired. Reconnect to restore access.</p>
          <button onClick={() => navigate('/connect-instagram')} className="btn-primary !py-2 text-xs">Reconnect</button>
        </div>
      )}
      {fetchError && fetchError !== 'expired' && (
        <p className="rounded-2xl border border-coral/30 bg-coral/10 p-4 text-sm text-ink">{fetchError}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          {(['ALL', 'REEL', 'POST', 'VIDEO', 'CAROUSEL'] as MediaKind[]).map((k) => {
            if (k !== 'ALL' && counts[k] === 0) return null;
            return (
              <button key={k} onClick={() => setFilter(k)} className={cn('chip whitespace-nowrap !px-4 !py-2 transition', filter === k ? '!border-transparent bg-gradient-to-r from-violet to-coral text-white' : 'text-muted hover:text-ink')}>
                {k === 'ALL' ? 'All' : k === 'CAROUSEL' ? 'Albums' : k.charAt(0) + k.slice(1).toLowerCase() + 's'}
                <span className="tabular-nums opacity-60">{counts[k]}</span>
              </button>
            );
          })}
        </div>
        {media.length > 0 && (
          <button onClick={() => navigate(`/automation?mediaId=all&accountId=${selectedAccount?.id}`)} className="btn-ghost !py-2 text-xs">
            <Plus className="size-4" /> Rule for every post
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {loading && media.length === 0 &&
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-white/[0.04]" style={{ animationDelay: `${i * 60}ms` }} />
            ))}

          {filteredMedia.map((item, i) => {
            const thumb = item.kind === 'REEL' || item.kind === 'VIDEO' ? item.thumbnail_url || item.media_url : item.media_url || item.thumbnail_url;
            const live = (item.ruleCount ?? 0) > 0;
            return (
              <motion.div
                layout
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
                whileHover={{ y: -4 }}
                className={cn('group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-3xl bg-white/[0.04]', live && 'ring-2 ring-mint/60')}
                onClick={() => go(item)}
              >
                <img src={thumb} alt="" loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                <MediaBadge kind={item.kind} />
                {live && (
                  <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-night">
                    <span className="size-1.5 animate-pulse rounded-full bg-night" /> {item.ruleCount} live
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <div className="mb-2 flex items-center gap-3 text-[11px] text-white/80 transition group-hover:pointer-events-none group-hover:opacity-0">
                    <span className="flex items-center gap-1"><Heart className="size-3" /> {item.like_count ?? 0}</span>
                    <button
                      type="button"
                      title="See latest comments"
                      onClick={(e) => { e.stopPropagation(); setCommentsItem(item); }}
                      className="flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 backdrop-blur hover:bg-white/30"
                    >
                      <MessageCircle className="size-3" /> {item.comments_count ?? 0}
                    </button>
                  </div>
                  {item.caption && <p className="line-clamp-2 text-[11px] leading-snug text-white/70 transition group-hover:opacity-0">{item.caption}</p>}
                  <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 space-y-2 opacity-0 transition group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
                    <div className="flex gap-1.5">
                      {WORKFLOW_TEMPLATES.slice(0, 4).map((t) => (
                        <button key={t.id} title={t.name} onClick={(e) => { e.stopPropagation(); go(item, t.id); }} className="grid size-8 place-items-center rounded-xl bg-white/15 text-base backdrop-blur hover:bg-white/30">
                          {t.emoji}
                        </button>
                      ))}
                      <button
                        type="button"
                        title="See latest comments"
                        onClick={(e) => { e.stopPropagation(); setCommentsItem(item); }}
                        className="ml-auto flex h-8 items-center gap-1 rounded-xl bg-white/15 px-2.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/30"
                      >
                        <MessageCircle className="size-3.5" /> {item.comments_count ?? 0}
                      </button>
                    </div>
                    <button className="btn-primary w-full !py-2 text-xs"><Zap className="size-3.5" /> {live ? 'Edit automation' : 'Automate'}</button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {commentsItem && (
          <CommentsSheet
            item={commentsItem}
            token={selectedAccount?.pageAccessToken || ''}
            onClose={() => setCommentsItem(null)}
            onAutomate={() => { const it = commentsItem; setCommentsItem(null); go(it); }}
          />
        )}
      </AnimatePresence>

      {hasMore && !loading && (
        <div className="flex justify-center pt-2">
          <button onClick={() => fetchMedia(nextCursor, true)} disabled={loadingMore} className="btn-ghost">
            {loadingMore ? <Loader2 className="size-4 animate-spin" /> : <>Load more <ChevronRight className="size-4" /></>}
          </button>
        </div>
      )}

      {filteredMedia.length === 0 && !loading && (
        <div className="py-20 text-center">
          <ImageIcon className="mx-auto size-8 text-faint" />
          <h3 className="mt-4 text-lg font-semibold">No posts found</h3>
          <p className="mt-1 text-sm text-muted">{search || filter !== 'ALL' ? 'Try another filter.' : 'Sync to pull in your posts and reels.'}</p>
          {!search && filter === 'ALL' && <button onClick={() => fetchMedia()} className="btn-primary mt-5">Sync now</button>}
        </div>
      )}
    </div>
  );
}


type IgComment = { id: string; text: string; username: string; timestamp: string; likes: number };

function CommentsSheet({ item, token, onClose, onAutomate }: { item: IGMEDIA; token: string; onClose: () => void; onAutomate: () => void }) {
  const [comments, setComments] = useState<IgComment[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    axios
      .post('/api/ig/media', { accessToken: token, commentsFor: item.id }, { timeout: 15000 })
      .then((res) => {
        if (!alive) return;
        if (res.data?.error) setError(String(res.data.error));
        setComments(Array.isArray(res.data?.comments) ? res.data.comments : []);
      })
      .catch(() => alive && (setError('Could not load comments'), setComments([])));
    return () => { alive = false; };
  }, [item.id, token]);

  return (
    <motion.div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-night sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-ink">Latest comments</p>
            <p className="line-clamp-1 text-xs text-muted">{item.caption || 'This post'}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close"><X className="size-4" /></button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {comments === null && <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-muted" /></div>}
          {comments && comments.length === 0 && (
            <p className="py-10 text-center text-sm text-muted">{error || 'No comments yet.'}</p>
          )}
          {comments?.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet to-coral text-xs font-bold text-white">
                {(c.username || '?').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm text-ink"><b>{c.username || 'someone'}</b> <span className="break-words">{c.text}</span></p>
                <p className="mt-0.5 text-[11px] text-faint">{c.timestamp ? new Date(c.timestamp).toLocaleString() : ''}{c.likes ? ` · ${c.likes} likes` : ''}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 p-4">
          {(item.ruleCount ?? 0) > 0 && (
            <p className="mb-3 flex items-center justify-center gap-1.5 text-xs text-mint">
              <span className="size-1.5 animate-pulse rounded-full bg-mint" /> {item.ruleCount} automation{item.ruleCount === 1 ? '' : 's'} live on this reel
            </p>
          )}
          <button onClick={onAutomate} className="btn-primary w-full"><Zap className="size-4" /> {(item.ruleCount ?? 0) > 0 ? 'Edit automation' : 'Automate this reel'}</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
