import React, { createContext, useContext, useEffect, useState } from "react";
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, setDoc } from "firebase/firestore";
import { ACCOUNT_LIMIT_MESSAGE, limitsFor, type PlanId } from "./plans";
import { db } from "./firebase";
import { useAuth } from "./AuthContext";
import axios from "axios";

export type IgAccount = {
  id: string;
  instagramId: string;
  username: string;
  name?: string;
  pageAccessToken: string;
  tokenExpiresAt?: string;
  tokenType?: string;
  profilePicture?: string;
  followersCount?: number;
  mediaCount?: number;
  isActive?: boolean;
  lastEventAt?: string;
  lastEventText?: string;
  lastEventNote?: string;
};

type Ctx = {
  accounts: IgAccount[];
  primary: IgAccount | null;
  loading: boolean;
  connected: boolean;
  saveFromToken: (token: string) => Promise<IgAccount | null>;
  disconnectAccount: (accountId?: string) => Promise<void>;
};

const IgContext = createContext<Ctx | undefined>(undefined);

export async function persistIgAccount(
  uid: string,
  token: string,
  knownId = "",
  extras: { expiresIn?: number; tokenType?: string } = {}
) {
  let profile: Partial<IgAccount> = {
    instagramId: knownId,
    pageAccessToken: token,
    isActive: true,
  };

  try {
    const res = await axios.get("/api/ig/me", {
      params: { accessToken: token },
      timeout: 8000,
    });
    profile = { ...profile, ...(res.data as IgAccount) };
  } catch (error) {
    console.error("Instagram profile fetch failed", error);
  }
  if (!profile.username) {
    throw new Error(
      "Instagram logged you in but won't let Murmur use this account yet. While Murmur's Meta app is in Development mode, only accounts added as Instagram Testers can be used; once the app is approved and Live, any Professional (Business or Creator) account works."
    );
  }

  const instagramId = String(profile.instagramId || knownId).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!instagramId) throw new Error("No Instagram user id");

  const tokenExpiresAt = extras.expiresIn
    ? new Date(Date.now() + extras.expiresIn * 1000).toISOString()
    : "";
  const payload = {
    instagramId,
    pageAccessToken: token,
    username: profile.username || "",
    name: profile.name || profile.username || "",
    profilePicture: profile.profilePicture || "",
    followersCount: profile.followersCount || 0,
    mediaCount: profile.mediaCount || 0,
    isActive: true,
    tokenType: extras.tokenType || "long-lived",
    connectedAt: new Date().toISOString(),
    ...(tokenExpiresAt ? { tokenExpiresAt } : {}),
  };

  const planRaw = String((await getDoc(doc(db, `users/${uid}`)).catch(() => null))?.get("plan") || "free");
  const plan = (["pro", "founder"].includes(planRaw) ? planRaw : "free") as PlanId;
  const others = (await getDocs(collection(db, `users/${uid}/accounts`))).docs.filter((d) => d.id !== instagramId);
  if (others.length >= limitsFor(plan).accounts) throw new Error(ACCOUNT_LIMIT_MESSAGE(plan));

  const saved = { id: instagramId, ...payload } as IgAccount;
  clearLocalIgCache(); // older versions kept a browser copy; it leaked between Gmail accounts
  try {
    await setDoc(doc(db, `users/${uid}/accounts/${instagramId}`), payload, { merge: true });
    await setDoc(
      doc(db, `igLookup/${instagramId}`),
      {
        uid,
        accountId: instagramId,
        pageAccessToken: token,
        updatedAt: new Date().toISOString(),
        ...(tokenExpiresAt ? { tokenExpiresAt } : {}),
      },
      { merge: true }
    );
    console.log("Profile write succeeded", { uid, instagramId, username: payload.username });
    axios.post("/api/ig/subscribe", { accessToken: token, igUserId: instagramId }).catch((error) => {
      console.error("IG webhook subscribe skipped", error);
    });
  } catch (error) {
    console.error("Profile write failed", error);
    throw error;
  }
  return saved;
}

export function clearLocalIgCache() {
  localStorage.removeItem("ig_access_token");
  localStorage.removeItem("ig_connected");
  localStorage.removeItem("ig_username");
  localStorage.removeItem("ig_user_id");
  localStorage.removeItem("ig_account");
}

export async function disconnectIgAccount(uid: string, account: Pick<IgAccount, "id" | "instagramId">) {
  const instagramId = String(account.instagramId || account.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
  clearLocalIgCache();
  if (!instagramId) return;
  await deleteDoc(doc(db, `users/${uid}/accounts/${instagramId}`));
  try {
    await deleteDoc(doc(db, `igLookup/${instagramId}`));
  } catch (error) {
    console.error("igLookup delete skipped", error);
  }
}

export function IgAccountsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<IgAccount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setAccounts([]);
      setLoading(false);
      return;
    }
    clearLocalIgCache();
    setLoading(true);
    // Only the server copy counts, so a different Gmail account never sees someone else's Instagram.
    const unsub = onSnapshot(
      collection(db, `users/${user.uid}/accounts`),
      (snap) => {
        setAccounts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<IgAccount, "id">) })));
        setLoading(false);
      },
      () => {
        setAccounts([]);
        setLoading(false);
      }
    );
    return unsub;
  }, [user]);

  const saveFromToken = async (token: string) => {
    if (!user) return null;
    return persistIgAccount(user.uid, token);
  };

  const disconnectAccount = async (accountId?: string) => {
    if (!user) {
      clearLocalIgCache();
      setAccounts([]);
      return;
    }
    const target = accounts.find((a) => a.id === accountId || a.instagramId === accountId) || accounts[0];
    if (!target) {
      clearLocalIgCache();
      setAccounts([]);
      return;
    }
    await disconnectIgAccount(user.uid, target);
    setAccounts((prev) => prev.filter((a) => a.id !== target.id && a.instagramId !== target.instagramId));
  };

  const primary = accounts[0] || null;
  const connected = accounts.some((a) => a.pageAccessToken && a.isActive !== false);

  return (
    <IgContext.Provider value={{ accounts, primary, loading, connected, saveFromToken, disconnectAccount }}>
      {children}
    </IgContext.Provider>
  );
}

export function useIgAccounts() {
  const ctx = useContext(IgContext);
  if (!ctx) throw new Error("useIgAccounts must be used within IgAccountsProvider");
  return ctx;
}
