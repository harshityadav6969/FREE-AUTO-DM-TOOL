import React, { useEffect, useState } from "react";
import { NavLink, useNavigate, Outlet, useLocation } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import {
  Home, Zap, Wand2, Clapperboard, ScrollText, CreditCard, Settings as SettingsIcon,
  LogOut, Menu, Plus, Instagram, AlertTriangle, Crown, Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../lib/AuthContext";
import { useIgAccounts } from "../lib/igAccounts";
import { usePlan } from "../lib/billing";
import { limitsFor, isUnlimited, PLANS } from "../lib/plans";
import { db } from "../lib/firebase";
import { cn } from "../lib/utils";
import Logo from "./Logo";

export function useMonthlyUsage() {
  const { user } = useAuth();
  const [dms, setDms] = useState(0);
  useEffect(() => {
    if (!user) return;
    const month = new Date().toISOString().slice(0, 7);
    return onSnapshot(
      doc(db, `users/${user.uid}/usage/${month}`),
      (s) => setDms(Number(s.get("dms") || 0)),
      () => {}
    );
  }, [user]);
  return dms;
}

const menu = [
  { icon: Home, label: "Home", path: "/dashboard" },
  { icon: Clapperboard, label: "Posts & Reels", path: "/media" },
  { icon: Zap, label: "Automations", path: "/automation" },
  { icon: Wand2, label: "Workflows", path: "/templates" },
  { icon: ScrollText, label: "Activity", path: "/logs" },
  { icon: CreditCard, label: "Plan & billing", path: "/billing" },
  { icon: SettingsIcon, label: "Settings", path: "/settings" },
];

export default function Layout() {
  const { profile, logout } = useAuth();
  const { primary, connected, loading } = useIgAccounts();
  const { plan } = usePlan();
  const dms = useMonthlyUsage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const limits = limitsFor(plan);
  const unlimited = isUnlimited(plan);
  const pct = unlimited ? 100 : Math.min(100, (dms / limits.dmsPerMonth) * 100);

  const showReconnect = !loading && !connected && !dismissed && !location.pathname.includes("connect-instagram");

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-6">
        <Logo to="/dashboard" />
        <div className="mt-6 flex items-center gap-3 rounded-2xl p-2.5 glass">
          <img
            src={primary?.profilePicture || profile?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.displayName || "U")}&background=8B6CFF&color=fff`}
            className="size-9 rounded-full object-cover ring-2 ring-violet/40"
            alt=""
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{connected && primary?.username ? `@${primary.username}` : profile?.displayName}</p>
            <p className="flex items-center gap-1 text-[11px] text-muted">
              {plan === "founder" ? <><Crown className="size-3 text-peach" /> Founding member</> : `${PLANS[plan].name} plan`}
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate(connected ? "/media" : "/connect-instagram")}
          className="btn-primary mt-4 w-full !py-2.5"
        >
          <Plus className="size-4" /> New automation
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {menu.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                isActive ? "bg-white/[0.07] font-semibold text-ink" : "text-muted hover:bg-white/[0.04] hover:text-ink"
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="nav-dot" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-gradient-to-b from-violet to-coral" />}
                <item.icon className={cn("size-4", isActive && "text-violet-2")} />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t border-white/5 p-4">
        <div>
          <div className="mb-1.5 flex justify-between text-[11px] text-muted">
            <span>DMs this month</span>
            <span className="text-ink">{unlimited ? `${dms} · unlimited` : `${dms}/${limits.dmsPerMonth}`}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-violet to-coral" style={{ width: `${unlimited ? 100 : Math.max(pct, 2)}%`, opacity: unlimited ? 0.5 : 1 }} />
          </div>
        </div>
        {!unlimited && (
          <button onClick={() => navigate("/billing")} className="btn-ghost w-full !py-2.5">
            <Sparkles className="size-4 text-peach" /> Unlimited for $4
          </button>
        )}
        <button onClick={logout} className="flex w-full items-center justify-center gap-2 py-1 text-xs text-faint hover:text-ink">
          <LogOut className="size-3" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-shell flex h-screen overflow-hidden bg-night text-ink">
      <div className="pointer-events-none fixed inset-0 z-0" style={{ background: "radial-gradient(50% 40% at 85% 0%, rgba(214,41,118,.14), transparent 70%), radial-gradient(40% 35% at 0% 100%, rgba(255,59,47,.09), transparent 70%)" }} />

      <aside className="relative z-10 hidden w-64 shrink-0 border-r border-white/5 bg-night-2/60 backdrop-blur-xl lg:block">{sidebar}</aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-black/60" />
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 26, stiffness: 260 }} className="absolute bottom-0 left-0 top-0 w-72 bg-night-2">
              {sidebar}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <VerifyEmailBanner />
        {!connected && !loading && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-coral/20 bg-coral/10 px-4 py-2.5 text-sm text-ink">
            <span>Instagram isn’t connected. Automations are paused until you connect.</span>
            <button onClick={() => navigate("/connect-instagram")} className="btn-primary !px-3 !py-1.5 text-xs">
              <Instagram className="size-3.5" /> Connect
            </button>
          </div>
        )}

        <header className="flex items-center justify-between border-b border-white/5 p-4 lg:hidden">
          <Logo to="/dashboard" />
          <button onClick={() => setMobileOpen(true)} className="rounded-xl p-2 hover:bg-white/5" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-6xl p-5 md:p-8"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <AnimatePresence>
        {showReconnect && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDismissed(true)} />
            <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative w-full max-w-md rounded-3xl p-8 text-center glass glow-edge">
              <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-coral/15 text-coral">
                <AlertTriangle className="size-6" />
              </div>
              <h2 className="mb-2 text-xl font-semibold">Connect your Instagram</h2>
              <p className="mb-6 text-sm text-muted">Connect a Business or Creator account to start turning comments into DMs.</p>
              <button onClick={() => { setDismissed(true); navigate("/connect-instagram"); }} className="btn-primary w-full">
                <Instagram className="size-4" /> Connect Instagram
              </button>
              <button onClick={() => setDismissed(true)} className="mt-3 text-sm text-faint hover:text-ink">Later</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}


function VerifyEmailBanner() {
  const { user, resendVerification } = useAuth();
  const [sent, setSent] = React.useState(false);
  if (!user || user.emailVerified || !user.providerData.some((p) => p.providerId === "password")) return null;
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-violet/20 bg-violet/10 px-4 py-2.5 text-sm text-ink">
      <span>Check your inbox to verify <b>{user.email}</b>. Founding member seats go to verified emails only.</span>
      <button
        disabled={sent}
        onClick={() => resendVerification().then(() => setSent(true)).catch(() => setSent(true))}
        className="chip !px-3 !py-1.5 text-xs text-ink disabled:opacity-60"
      >
        {sent ? "Sent, check spam too" : "Resend email"}
      </button>
    </div>
  );
}
