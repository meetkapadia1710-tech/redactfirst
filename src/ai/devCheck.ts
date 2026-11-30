import { getGenerativeModel, InferenceMode } from "firebase/ai";
import { ai, appCheck } from "../config/firebase";
export async function runDevCheck(): Promise<string> {
  if (!ai || !appCheck) throw new Error("Firebase and App Check need local configuration.");
  const model = getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE });
  void model.initializeDeviceModel().catch(() => undefined);
  const response = await model.generateContent("Reply with exactly: Firebase AI Logic is ready.");
  const route = response.response.inferenceSource;
  if (route !== "on_device" && route !== "in_cloud")
    throw new Error("Firebase did not report the inference route.");
  return response.response.text();
}
