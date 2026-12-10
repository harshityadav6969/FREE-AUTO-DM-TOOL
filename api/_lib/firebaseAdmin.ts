import admin from "firebase-admin";

let inited = false;

export function getAdmin() {
  if (inited) return admin.apps.length ? admin : null;
  inited = true;
  try {
    if (admin.apps.length) return admin;
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT || "";
    if (!raw) {
      console.log("[admin] FIREBASE_SERVICE_ACCOUNT missing");
      return null;
    }
    const cred = JSON.parse(raw);
    if (typeof cred.private_key === "string") {
      cred.private_key = cred.private_key.replace(/\\n/g, "\n");
    }
    admin.initializeApp({ credential: admin.credential.cert(cred) });
    return admin;
  } catch (error) {
    console.log("[admin] init failed", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * Plain-language reason for a Firebase Admin failure, safe to show publicly (no secrets, no raw dumps).
 */
export function firebaseProblem(error: unknown): string {
  const msg = String((error as any)?.message || error || "");
  const code = String((error as any)?.code ?? "");
  const clientProject = process.env.VITE_FIREBASE_PROJECT_ID || "free-dm-sender"; // matches src/lib/firebase.ts
  let keyProject = "";
  try { keyProject = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}").project_id || ""; } catch { /* ignore */ }
  if (clientProject && keyProject && clientProject !== keyProject) {
    return `FIREBASE_SERVICE_ACCOUNT is a key for the Firebase project "${keyProject}", but the website uses "${clientProject}". Generate the key inside "${clientProject}".`;
  }
  if (/invalid_grant|invalid jwt|account not found/i.test(msg)) return "Firebase rejected the service-account key (deleted or regenerated?). Generate a new private key and update FIREBASE_SERVICE_ACCOUNT.";
  if (/DECODER|PEM|private key/i.test(msg)) return "The private_key inside FIREBASE_SERVICE_ACCOUNT is damaged. Paste the downloaded JSON file again, unchanged.";
  if (code === "5" || /NOT_FOUND/.test(msg)) return "No Firestore database found in this Firebase project. Create one in Firebase console → Firestore Database.";
  if (code === "7" || /PERMISSION_DENIED|has not been used|is disabled/i.test(msg)) return "Firestore API is disabled or the service account has no access. Enable Cloud Firestore in the Firebase console.";
  if (code === "16" || /UNAUTHENTICATED/.test(msg)) return "Firebase could not authenticate the service account. Generate a new private key.";
  return "Billing server error";
}
