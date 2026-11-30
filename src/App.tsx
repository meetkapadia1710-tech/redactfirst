import { lazy, Suspense, useEffect, useMemo, useReducer, useState } from "react";
import { getToken } from "firebase/app-check";
import { canSend, approvePayload, initialSession, sessionReducer } from "./state/session";
import { mergeSpans } from "./detect/merge";
import { redact } from "./redact/redact";
import { detectOnDeviceOnly } from "./ai/onDeviceDetector";
import { initializeOnDeviceModel, type ModelStatus } from "./ai/availability";
import { detectWithOnDeviceFallback } from "./ai/detectionFlow";
import { runDevCheck } from "./ai/devCheck";
import { runApprovedTask, TaskError } from "./ai/taskRunner";
import { readRuntimeConfig } from "./config/remoteConfig";
import {
  remoteConfig,
  firebaseConfigured,
  appCheck,
  appCheckInitFailed,
  auth,
  ensureAnonymousAuth,
  refreshRemoteConfig,
} from "./config/firebase";
import { logCompletedRun } from "./log/metadataLog";
import { Stepper } from "./ui/Stepper";
import { InputStep } from "./ui/InputStep";
import { ReviewStep } from "./ui/ReviewStep";
import { ConsentGate } from "./ui/ConsentGate";
import { FeedbackStep } from "./ui/FeedbackStep";
import { ModelStatus as ModelStatusView } from "./ui/ModelStatus";
import { ReducedProtectionBanner } from "./ui/ReducedProtectionBanner";
import { PrivacyDrawer } from "./ui/PrivacyDrawer";
import { ThemePreview } from "./ui/m3";
import type { DiagnosticsState } from "./ui/DiagnosticsPanel";
import "./styles.css";

const DiagnosticsPanel = import.meta.env.DEV ? lazy(() => import("./ui/DiagnosticsPanel")) : null;

const emptyDiagnostics: DiagnosticsState = {
  appCheckStatus: "not-checked",
  appCheckErrorCode: "",
  authStatus: "not-checked",
  authUidPrefix: "",
  authErrorCode: "",
  aiMode: null,
  aiRoute: null,
  aiLatencyMs: null,
  aiErrorCode: "",
};

function errorCodeOnly(error: unknown): string {
  const raw =
    error && typeof error === "object" && "code" in error && typeof error.code === "string"
      ? error.code
      : error instanceof TaskError
        ? error.code
        : "";
  return /^[A-Za-z0-9/_-]{1,80}$/.test(raw) ? raw : "unknown";
}

function friendlyFirebaseError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  const code = errorCodeOnly(error).toLowerCase();
  if (error instanceof TaskError && error.code === "APP_CHECK_FAILED") return error.message;
  if (/app.?check|recaptcha|attest|403/.test(`${code} ${message}`)) {
    return "App Check failed. Register the debug token in Firebase Console > App Check > Apps > Manage debug tokens, then hard-reload.";
  }
  if (error instanceof TaskError && error.code === "AI_LOGIC_NOT_ENABLED") return error.message;
  if (
    /service_disabled|not enabled|disabled|has not been used|generativelanguage/.test(
      `${code} ${message}`,
    )
  ) {
    return "Enable Firebase AI Logic in Firebase Console.";
  }
  if (error instanceof TaskError && error.code === "ANONYMOUS_AUTH_DISABLED") return error.message;
  if (
    /auth\/operation-not-allowed|admin-restricted-operation|anonymous.*disabled/.test(
      `${code} ${message}`,
    )
  )
    return "Enable Anonymous sign-in in Firebase Console.";
  if (
    !navigator.onLine ||
    /network-request-failed|networkerror|failed to fetch|fetch failed|offline/.test(
      `${code} ${message}`,
    )
  )
    return "You appear to be offline.";
  if (error instanceof TaskError) return error.message;
  return fallback;
}

function logSafeError(error: unknown, shortMessage: string) {
  if (import.meta.env.DEV) console.warn(`[RedactFirst] ${errorCodeOnly(error)}: ${shortMessage}`);
}

export default function App() {
  const [state, dispatch] = useReducer(sessionReducer, initialSession);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devResult, setDevResult] = useState("");
  const [demoModelOverride, setDemoModelOverride] = useState<
    "none" | "unavailable" | "downloading"
  >("none");
  const [diagnostics, setDiagnostics] = useState<DiagnosticsState>(() => {
    const user = auth?.currentUser;
    return {
      ...emptyDiagnostics,
      authStatus: user?.isAnonymous ? "yes" : "no",
      authUidPrefix: user?.isAnonymous ? user.uid.slice(0, 6) : "",
    };
  });
  const [checkingDiagnostics, setCheckingDiagnostics] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [modelStatus, setModelStatus] = useState<ModelStatus>("unknown");
  const [theme, setTheme] = useState<"auto" | "light" | "dark">("auto");
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const darkTheme = theme === "dark" || (theme === "auto" && systemDark);
  useEffect(() => {
    document.documentElement.dataset["theme"] = darkTheme ? "dark" : "light";
  }, [darkTheme]);
  useEffect(() => {
    void refreshRemoteConfig();
  }, []);
  const redactionState = useMemo(() => {
    try {
      return { value: redact(state.original, state.spans), error: "" };
    } catch (e) {
      return {
        value: { redactedText: state.original, map: {}, counts: {} },
        error: e instanceof Error ? e.message : "Could not prepare redactions.",
      };
    }
  }, [state.original, state.spans]);
  const redaction = redactionState.value;
  const count = Object.values(redaction.counts).reduce((sum, value) => sum + (value ?? 0), 0);
  const firstRoute =
    state.original.length > readRuntimeConfig(remoteConfig).maxOnDeviceChars
      ? "cloud"
      : "on-device";
  const agent = navigator.userAgent;
  const chromeVersion = Number(agent.match(/Chrome\/(\d+)/)?.[1] ?? 0);
  const chromeSupported =
    /Chrome\//.test(agent) && !/Mobile|Android/i.test(agent) && chromeVersion >= 139;
  const envKeys = [
    "VITE_FIREBASE_API_KEY",
    "VITE_FIREBASE_AUTH_DOMAIN",
    "VITE_FIREBASE_PROJECT_ID",
    "VITE_FIREBASE_STORAGE_BUCKET",
    "VITE_FIREBASE_MESSAGING_SENDER_ID",
    "VITE_FIREBASE_APP_ID",
    "VITE_APPCHECK_SITE_KEY",
    "VITE_APPCHECK_DEBUG_TOKEN",
  ] as const;
  const diagnosticEnvRows = import.meta.env.DEV
    ? envKeys.map((name) => ({
        name,
        status: import.meta.env[name]?.trim() ? ("set" as const) : ("EMPTY" as const),
      }))
    : [];
  const appCheckProvider = appCheck
    ? "ReCaptchaEnterpriseProvider"
    : appCheckInitFailed
      ? "ReCaptchaEnterpriseProvider (initialization failed)"
      : "not initialized (site key or Firebase config missing)";

  const checkDiagnosticServices = async () => {
    if (!import.meta.env.DEV) return;
    setCheckingDiagnostics(true);
    setError("");
    try {
      if (appCheck) {
        try {
          await getToken(appCheck, false);
          setDiagnostics((current) => ({
            ...current,
            appCheckStatus: "OK",
            appCheckErrorCode: "",
          }));
        } catch (e) {
          const message = friendlyFirebaseError(e, "App Check failed. Check App Check setup.");
          setDiagnostics((current) => ({
            ...current,
            appCheckStatus: "error",
            appCheckErrorCode: errorCodeOnly(e),
          }));
          setError(message);
          logSafeError(e, message);
        }
      } else {
        const e = new TaskError(
          "APP_CHECK_FAILED",
          "App Check failed. Register the debug token in Firebase Console > App Check > Apps > Manage debug tokens, then hard-reload.",
        );
        setDiagnostics((current) => ({
          ...current,
          appCheckStatus: "error",
          appCheckErrorCode: "app-check/not-initialized",
        }));
        setError(e.message);
        logSafeError(e, e.message);
      }

      try {
        await ensureAnonymousAuth();
        const uid = auth?.currentUser?.uid ?? "";
        setDiagnostics((current) => ({
          ...current,
          authStatus: uid ? "yes" : "no",
          authUidPrefix: uid ? uid.slice(0, 6) : "",
          authErrorCode: uid ? "" : "auth/not-initialized",
        }));
      } catch (e) {
        const message = friendlyFirebaseError(
          e,
          "Anonymous sign-in could not be checked. Enable Anonymous sign-in in Firebase Console.",
        );
        setDiagnostics((current) => ({
          ...current,
          authStatus: "error",
          authUidPrefix: "",
          authErrorCode: errorCodeOnly(e),
        }));
        setError(message);
        logSafeError(e, message);
      }
    } finally {
      setCheckingDiagnostics(false);
    }
  };

  const analyze = async (override: "none" | "unavailable" | "downloading" = demoModelOverride) => {
    setBusy(true);
    setError("");
    setNotice("");
    dispatch({ type: "SET_DETECTION_FINISHED", finished: false });
    try {
      const detection = await detectWithOnDeviceFallback(
        state.original,
        () => {
          if (import.meta.env.DEV && override === "unavailable") {
            setProgress(null);
            return Promise.resolve("unavailable" as const);
          }
          if (import.meta.env.DEV && override === "downloading") {
            setProgress(0.42);
            return Promise.resolve("downloading" as const);
          }
          return initializeOnDeviceModel(setProgress);
        },
        detectOnDeviceOnly,
      );
      setModelStatus(detection.modelStatus);
      dispatch({ type: "SET_MODEL_STATUS", status: detection.modelStatus });
      const all = mergeSpans([
        ...detection.spans,
        ...state.spans.filter((span) => span.source === "manual"),
      ]);
      dispatch({ type: "SET_SPANS", spans: all, reducedProtection: detection.reducedProtection });
      setStep(2);
    } catch {
      setError(
        "Detection could not finish. Edit the text and try again; sending is disabled until detection completes.",
      );
    } finally {
      setBusy(false);
    }
  };

  const approveAndRun = async () => {
    if (!consentChecked || !state.detectionFinished || redactionState.error) return;
    setBusy(true);
    setError("");
    setNotice("");
    setStep(4);
    let aiCallStartedAt: number | null = null;
    let aiMode: DiagnosticsState["aiMode"] = null;
    try {
      const approved = await approvePayload(redaction.redactedText);
      dispatch({ type: "APPROVE", hash: approved.hash });
      const approvedState = { ...state, approvedPayloadHash: approved.hash };
      if (!(await canSend(approvedState, redaction, state.detectionFinished)))
        throw new TaskError(
          "REQUEST_FAILED",
          "The reviewed payload changed. Review it again before sending.",
        );
      if (!firebaseConfigured || !appCheck)
        throw new TaskError(
          "NOT_CONFIGURED",
          "Firebase and App Check are not fully configured yet. Add your local Firebase settings before sending.",
        );
      const taskConfig = readRuntimeConfig(remoteConfig);
      aiMode =
        approved.payload.length > taskConfig.maxOnDeviceChars
          ? "PREFER_IN_CLOUD"
          : "PREFER_ON_DEVICE";
      if (import.meta.env.DEV)
        setDiagnostics((current) => ({
          ...current,
          aiMode,
          aiRoute: null,
          aiLatencyMs: null,
          aiErrorCode: "",
        }));
      aiCallStartedAt = performance.now();
      const result = await runApprovedTask(approved.payload);
      if (import.meta.env.DEV)
        setDiagnostics((current) => ({
          ...current,
          aiMode,
          aiRoute: result.route,
          aiLatencyMs: Math.round(performance.now() - aiCallStartedAt!),
          aiErrorCode: "",
        }));
      dispatch({ type: "SET_RESULT", result });
      try {
        await ensureAnonymousAuth();
        if (auth?.currentUser)
          await logCompletedRun({
            uid: auth.currentUser.uid,
            route: result.route,
            counts: redaction.counts,
            reducedProtection: state.reducedProtection,
            promptVersion: result.promptVersion,
          });
      } catch (e) {
        const message = friendlyFirebaseError(
          e,
          "Feedback completed. The metadata-only run record could not be saved. Enable Anonymous sign-in in Firebase Console.",
        );
        setNotice(message);
        logSafeError(e, message);
      }
    } catch (e) {
      const message = friendlyFirebaseError(
        e,
        "Feedback could not be generated. Check Firebase setup.",
      );
      setError(message);
      logSafeError(e, message);
      if (import.meta.env.DEV && aiCallStartedAt !== null)
        setDiagnostics((current) => ({
          ...current,
          aiMode,
          aiRoute: null,
          aiLatencyMs: Math.round(performance.now() - aiCallStartedAt!),
          aiErrorCode: errorCodeOnly(e),
        }));
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    dispatch({ type: "RESET" });
    setStep(1);
    setError("");
    setNotice("");
    setProgress(null);
    setConsentChecked(false);
    setModelStatus("unknown");
    setDevResult("");
    setDemoModelOverride("none");
    setDiagnostics((current) => ({
      ...current,
      aiMode: null,
      aiRoute: null,
      aiLatencyMs: null,
      aiErrorCode: "",
    }));
  };
  const runHelloCheck = async () => {
    setBusy(true);
    setError("");
    setDevResult("");
    try {
      setDevResult(await runDevCheck());
    } catch (e) {
      const message = friendlyFirebaseError(
        e,
        "The Firebase AI Logic check failed. Check App Check setup and enable AI Logic in Firebase Console.",
      );
      setError(message);
      logSafeError(e, message);
    } finally {
      setBusy(false);
    }
  };
  if (import.meta.env.DEV && window.location.pathname === "/theme-preview") return <ThemePreview />;
  const toggleSpan = (id: string) => {
    dispatch({ type: "TOGGLE_SPAN", id });
    setConsentChecked(false);
  };
  return (
    <main className="app-shell" data-theme={darkTheme ? "dark" : "light"}>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="RedactFirst home">
          <span className="brand-mark">R</span>
          <span>RedactFirst</span>
        </a>
        <div className="top-status">
          <ModelStatusView status={modelStatus} progress={progress} />
          <button
            className="quiet-button theme-toggle"
            onClick={() =>
              setTheme(theme === "auto" ? "dark" : theme === "dark" ? "light" : "auto")
            }
            aria-label={`Theme: ${theme}. Activate to change theme.`}
          >
            {theme === "auto" ? "Auto theme" : `${theme === "dark" ? "Dark" : "Light"} theme`}
          </button>
          <PrivacyDrawer />
        </div>
      </header>
      <section className="hero" id="top">
        <div>
          <p className="eyebrow">Privacy-reviewed resume feedback</p>
          <h1>
            Thoughtful feedback.
            <br />
            <em>On your terms.</em>
          </h1>
          <p className="promise">
            Review and approve redactions before getting AI feedback on your resume. Your original
            details stay on your device.
          </p>
          <div className="hero-note">
            <span className="shield">◈</span> You decide exactly which redacted text is sent.
          </div>
        </div>
        <div className="hero-card" aria-hidden="true">
          <div className="doc-lines">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="token-float">[EMAIL_1]</div>
          <div className="token-float second">[PHONE_1]</div>
        </div>
      </section>
      {state.reducedProtection && <ReducedProtectionBanner />}
      <Stepper active={step === 2 && consentChecked ? 3 : step} />
      {!chromeSupported && (
        <div className="config-banner" role="status">
          On-device AI requires desktop Chrome 139 or later with the Prompt API flag enabled.
          Pattern checks still work in this browser.
        </div>
      )}
      {(!firebaseConfigured || !appCheck) && (
        <div className="config-banner" role="status">
          <b>
            {firebaseConfigured
              ? appCheckInitFailed
                ? "App Check could not initialize."
                : "App Check setup is pending."
              : "Firebase setup is pending."}
          </b>{" "}
          Paste, detect, and review work here. AI feedback and remote metadata logging activate
          after local Firebase settings and an App Check provider are configured.{" "}
          {appCheckInitFailed && "Check App Check setup in Firebase Console."}
        </div>
      )}
      {import.meta.env.DEV && (
        <section className="dev-check panel">
          <b>Development check</b>
          <button
            className="quiet-button"
            disabled={busy || !appCheck}
            onClick={() => void runHelloCheck()}
          >
            Run Firebase AI Logic check
          </button>
          {devResult && <span role="status">{devResult}</span>}
        </section>
      )}
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="notice-banner" role="status">
          {notice}
        </div>
      )}
      {redactionState.error && (
        <div className="error-banner" role="alert">
          {redactionState.error}
        </div>
      )}
      <div className="workspace">
        {step === 1 && (
          <InputStep
            value={state.original}
            onChange={(text) => {
              dispatch({ type: "SET_TEXT", text });
              setConsentChecked(false);
              setError("");
            }}
            onAnalyze={() => void analyze()}
            onAddManual={(span) => dispatch({ type: "ADD_MANUAL_SPAN", span })}
            busy={busy}
          />
        )}
        {step >= 2 && state.original && (
          <>
            <ReviewStep
              original={state.original}
              spans={state.spans}
              redaction={redaction}
              onToggle={toggleSpan}
              disabled={busy}
            />
            <ConsentGate
              checked={consentChecked}
              setChecked={setConsentChecked}
              onApprove={() => void approveAndRun()}
              disabled={
                busy ||
                !state.detectionFinished ||
                Boolean(redactionState.error) ||
                !firebaseConfigured ||
                !appCheck
              }
              count={count}
              firstRoute={firstRoute}
            />
            {step === 4 && (
              <FeedbackStep
                response={state.result}
                map={redaction.map}
                onReset={clear}
                busy={busy}
              />
            )}
            {step === 2 && (
              <button className="quiet-button back-button" onClick={() => setStep(1)}>
                Edit resume text
              </button>
            )}
          </>
        )}
      </div>
      {import.meta.env.DEV && DiagnosticsPanel && (
        <Suspense fallback={null}>
          <DiagnosticsPanel
            envRows={diagnosticEnvRows}
            providerType={appCheckProvider}
            debugMode={import.meta.env["VITE_APPCHECK_DEBUG_TOKEN"] === "true"}
            diagnostics={diagnostics}
            modelStatus={modelStatus}
            progress={progress}
            demoModelOverride={demoModelOverride}
            checking={checkingDiagnostics}
            onCheckServices={() => void checkDiagnosticServices()}
            onForceModelUnavailable={() => {
              setDemoModelOverride("unavailable");
              if (state.original.trim()) void analyze("unavailable");
            }}
            onForceModelDownloading={() => {
              setDemoModelOverride("downloading");
              if (state.original.trim()) void analyze("downloading");
            }}
            onUseRealModel={() => {
              setProgress(null);
              setDemoModelOverride("none");
            }}
          />
        </Suspense>
      )}
      <footer>
        <span>Resume details are processed in this tab until you approve a redacted payload.</span>
        <button className="quiet-button" onClick={clear}>
          Clear session
        </button>
      </footer>
    </main>
  );
}
