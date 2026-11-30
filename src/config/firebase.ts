import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from "firebase/app-check";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import { getAuth, signInAnonymously, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { fetchAndActivate, getRemoteConfig, type RemoteConfig } from "firebase/remote-config";

const env = import.meta.env;
const firebaseConfig = {
  apiKey: env["VITE_FIREBASE_API_KEY"],
  authDomain: env["VITE_FIREBASE_AUTH_DOMAIN"],
  projectId: env["VITE_FIREBASE_PROJECT_ID"],
  storageBucket: env["VITE_FIREBASE_STORAGE_BUCKET"],
  messagingSenderId: env["VITE_FIREBASE_MESSAGING_SENDER_ID"],
  appId: env["VITE_FIREBASE_APP_ID"],
};
export const firebaseConfigured = Object.values(firebaseConfig).every(Boolean);
let app: FirebaseApp | null = null;
let appCheck: AppCheck | null = null;
let ai: AI | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let remoteConfig: RemoteConfig | null = null;
export let appCheckInitFailed = false;

if (firebaseConfigured) {
  app = initializeApp(firebaseConfig);
  const debugAppCheck = env.DEV && env["VITE_APPCHECK_DEBUG_TOKEN"] === "true";
  if (debugAppCheck) {
    (
      self as typeof self & { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  if (env["VITE_APPCHECK_SITE_KEY"]) {
    try {
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(env["VITE_APPCHECK_SITE_KEY"]),
        isTokenAutoRefreshEnabled: true,
      });
      if (debugAppCheck) {
        console.info(
          "Copy the debug token printed above and register it in Firebase Console > App Check > Apps > Manage debug tokens.",
        );
      }
    } catch {
      appCheckInitFailed = true;
      if (env.DEV)
        console.warn("RedactFirst could not initialize App Check. Check App Check setup.");
    }
  }
  ai = getAI(app, { backend: new GoogleAIBackend() });
  auth = getAuth(app);
  db = getFirestore(app);
  remoteConfig = getRemoteConfig(app);
  remoteConfig.settings.minimumFetchIntervalMillis = env.DEV ? 0 : 3600000;
  remoteConfig.defaultConfig = {
    max_ondevice_chars: 6000,
    task_prompt_version: "v1",
    min_regex_only_warning: true,
  };
  void remoteConfig;
}
export { app, appCheck, ai, auth, db, remoteConfig };
export async function ensureAnonymousAuth(): Promise<void> {
  if (auth && !auth.currentUser) await signInAnonymously(auth);
}
export async function refreshRemoteConfig(): Promise<void> {
  if (!remoteConfig) return;
  try {
    await fetchAndActivate(remoteConfig);
  } catch {
    /* Safe defaults remain active. */
  }
}
