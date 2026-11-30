import { useEffect, useMemo, useReducer, useState } from "react";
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
import "./styles.css";

export default function App() {
  const [state, dispatch] = useReducer(sessionReducer, initialSession);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devResult, setDevResult] = useState("");
  const [forceModelUnavailable, setForceModelUnavailable] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [modelStatus, setModelStatus] = useState<ModelStatus>("unknown");
  const [darkTheme, setDarkTheme] = useState(false);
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

  const analyze = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    dispatch({ type: "SET_DETECTION_FINISHED", finished: false });
    try {
      const detection = await detectWithOnDeviceFallback(
        state.original,
        () =>
          import.meta.env.DEV && forceModelUnavailable
            ? Promise.resolve("unavailable" as const)
            : initializeOnDeviceModel(setProgress),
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
      const result = await runApprovedTask(approved.payload);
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
      } catch {
        setNotice("Feedback completed. The metadata-only run record could not be saved.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Feedback could not be generated.");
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
  };
  const runHelloCheck = async () => {
    setBusy(true);
    setError("");
    setDevResult("");
    try {
      setDevResult(await runDevCheck());
    } catch (e) {
      setError(e instanceof Error ? e.message : "The Firebase AI Logic check failed.");
    } finally {
      setBusy(false);
    }
  };
  const toggleSpan = (id: string) => {
    dispatch({ type: "TOGGLE_SPAN", id });
    setConsentChecked(false);
  };
  return (
    <main className={`app-shell ${darkTheme ? "theme-dark" : ""}`}>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="RedactFirst home">
          <span className="brand-mark">R</span>
          <span>RedactFirst</span>
        </a>
        <div className="top-status">
          <ModelStatusView status={modelStatus} progress={progress} />
          <button
            className="quiet-button theme-toggle"
            onClick={() => setDarkTheme(!darkTheme)}
            aria-label={`Switch to ${darkTheme ? "light" : "dark"} theme`}
          >
            {darkTheme ? "Light" : "Dark"} theme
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
      <Stepper active={step} />
      {!chromeSupported && (
        <div className="config-banner" role="status">
          On-device AI requires desktop Chrome 139 or later with the Prompt API flag enabled.
          Pattern checks still work in this browser.
        </div>
      )}
      {(!firebaseConfigured || !appCheck) && (
        <div className="config-banner" role="status">
          <b>{firebaseConfigured ? "App Check setup is pending." : "Firebase setup is pending."}</b>{" "}
          Paste, detect, and review work here. AI feedback and remote metadata logging activate
          after local Firebase settings and an App Check provider are configured.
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
          <label>
            <input
              type="checkbox"
              checked={forceModelUnavailable}
              onChange={(e) => setForceModelUnavailable(e.target.checked)}
            />
            Simulate unavailable model
          </label>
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
      <footer>
        <span>Resume details are processed in this tab until you approve a redacted payload.</span>
        <button className="quiet-button" onClick={clear}>
          Clear session
        </button>
      </footer>
    </main>
  );
}
