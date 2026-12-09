import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, AlertCircle, Loader2, Inbox } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useIgAccounts } from '../lib/igAccounts';
import { cn } from '../lib/utils';

type LogDoc = {
  id: string;
  type?: string;
  trigger?: 'COMMENT' | 'DM';
  ok?: boolean;
  fromUsername?: string;
  fromId?: string;
  mediaId?: string;
  keyword?: string;
  text?: string;
  msg?: string;
  error?: string;
  at?: string;
};

type Status = 'SUCCESS' | 'PENDING' | 'FAILED';

function statusOf(log: LogDoc): Status {
  if (log.type === 'PENDING') return 'PENDING';
  return log.ok ? 'SUCCESS' : 'FAILED';
}

function timeAgo(at?: string) {
  if (!at) return '—';
  const d = new Date(at);
  return Number.isNaN(d.getTime()) ? '—' : formatDistanceToNow(d, { addSuffix: true });
}

function who(log: LogDoc) {
  if (log.fromUsername) return `@${log.fromUsername}`;
  if (log.fromId) return `User ${log.fromId.slice(-6)}`;
  return 'Unknown user';
}

function summary(log: LogDoc) {
  if (statusOf(log) === 'FAILED') return log.error || 'Instagram rejected the message';
  const source = log.trigger === 'DM' ? 'DM' : 'comment';
  return `${source} "${(log.text || '').slice(0, 60)}" matched ${log.keyword || 'keyword'}`;
}

const PAGE_SIZE = 200;

export default function ActivityLogs() {
  const { user } = useAuth();
  const { primary, loading: accountsLoading } = useIgAccounts();
  const [filter, setFilter] = useState<'ALL' | Status>('ALL');
  const [logs, setLogs] = useState<LogDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || !primary) {
      setLogs([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = query(
      collection(db, `users/${user.uid}/accounts/${primary.id}/logs`),
      orderBy('at', 'desc'),
      limit(PAGE_SIZE)
    );
    return onSnapshot(
      q,
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LogDoc, 'id'>) })));
        setError('');
        setLoading(false);
      },
      (err) => {
        console.error('Activity log load failed', err);
        setError('Could not load activity. Check your connection and try again.');
        setLoading(false);
      }
    );
  }, [user, primary]);

  const visible = useMemo(
    () => (filter === 'ALL' ? logs : logs.filter((l) => statusOf(l) === filter)),
    [logs, filter]
  );

  const empty = !loading && !accountsLoading && visible.length === 0;

  return (
    <div className="space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-black tracking-tight">Activity Logs</h1>
          <p className="text-black/50 text-sm mt-1">Every DM your automations sent, live as it happens.</p>
        </div>
        <div className="bg-white border border-black/10 rounded-2xl flex p-1 overflow-x-auto no-scrollbar">
          {(['ALL', 'SUCCESS', 'PENDING', 'FAILED'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap',
                filter === f ? 'bg-black text-white shadow-lg' : 'text-black/40 hover:text-black'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      <div className="bg-[#161618] rounded-[2.5rem] border border-white/5 overflow-hidden shadow-sm">
        {(loading || accountsLoading) && (
          <div className="p-16 flex items-center justify-center text-white/40 gap-3 text-sm">
            <Loader2 className="size-4 animate-spin" /> Loading activity…
          </div>
        )}

        {error && <div className="p-8 text-sm text-red-400">{error}</div>}

        {empty && !error && (
          <div className="p-16 flex flex-col items-center text-center gap-3">
            <Inbox className="size-8 text-white/20" />
            <p className="text-white font-semibold">
              {!primary ? 'Connect Instagram to see activity' : filter === 'ALL' ? 'No DMs sent yet' : `No ${filter.toLowerCase()} events`}
            </p>
            <p className="text-white/40 text-sm max-w-sm">
              When someone comments or DMs one of your trigger keywords, the reply shows up here.
            </p>
          </div>
        )}

        {!loading && visible.length > 0 && (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-white/[0.02]">
                    {['Event', 'User', 'Details', 'Status', 'Time'].map((h) => (
                      <th key={h} className="px-8 py-5 text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visible.map((log) => {
                    const status = statusOf(log);
                    return (
                      <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                'p-2 rounded-xl border border-white/5',
                                status === 'FAILED' ? 'bg-red-500/10 text-red-400' : 'bg-indigo-500/10 text-indigo-400'
                              )}
                            >
                              {status === 'FAILED' ? <AlertCircle className="size-4" /> : <MessageSquare className="size-4" />}
                            </div>
                            <span className="text-xs font-bold text-white">
                              {log.trigger === 'DM' ? 'DM reply' : 'Comment → DM'}
                            </span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-white">{who(log)}</span>
                            {log.mediaId && (
                              <span className="text-[10px] text-white/20 mt-1">Media ID: {log.mediaId}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-6 max-w-[320px]">
                          <p className="text-xs text-white/60 font-medium truncate" title={summary(log)}>
                            {summary(log)}
                          </p>
                        </td>
                        <td className="px-8 py-6">
                          <StatusPill status={status} />
                        </td>
                        <td className="px-8 py-6">
                          <span className="text-[10px] font-bold text-white/30 uppercase">{timeAgo(log.at)}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-white/5">
              {visible.map((log) => (
                <div key={log.id} className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      {log.trigger === 'DM' ? 'DM reply' : 'Comment → DM'}
                    </span>
                    <span className="text-[10px] font-bold text-white/30 uppercase">{timeAgo(log.at)}</span>
                  </div>
                  <p className="text-sm font-medium text-white">{who(log)}</p>
                  <p className="text-xs text-white/60">{summary(log)}</p>
                  <StatusPill status={statusOf(log)} />
                </div>
              ))}
            </div>

            <div className="px-8 py-6 bg-white/[0.01] border-t border-white/5">
              <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest">
                Showing {visible.length} of {logs.length}
                {logs.length === PAGE_SIZE ? '+' : ''} events
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: Status }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest',
        status === 'SUCCESS'
          ? 'bg-emerald-500/10 text-emerald-400'
          : status === 'FAILED'
            ? 'bg-red-500/10 text-red-400'
            : 'bg-yellow-500/10 text-yellow-400'
      )}
    >
      <div className="size-1.5 rounded-full bg-current" />
      {status}
    </div>
  );
}
