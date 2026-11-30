import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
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

if (firebaseConfigured) {
  app = initializeApp(firebaseConfig);
  if (env.DEV && env["VITE_APPCHECK_DEBUG_TOKEN"]) {
    (
      self as typeof self & { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean | string }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN =
      env["VITE_APPCHECK_DEBUG_TOKEN"] === "true" ? true : env["VITE_APPCHECK_DEBUG_TOKEN"];
  }
  if (env["VITE_APPCHECK_SITE_KEY"]) {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(env["VITE_APPCHECK_SITE_KEY"]),
      isTokenAutoRefreshEnabled: true,
    });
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
