import { useEffect, useRef } from "react";
import type Webcam from "react-webcam";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api";
import { stripDataUrl } from "@/lib/utils";
import { useFaceStore } from "@/store/useFaceStore";

const INTERVAL_MS = 800;
const ERROR_TOAST_COOLDOWN_MS = 6000;

/**
 * Polls the webcam every 800ms, sends the frame to /analyze, and writes the
 * result into the store. Skips a tick if the previous request is still in
 * flight (no request queueing). Errors are toasted, but rate-limited.
 */
export function useAnalysis(
  webcamRef: React.RefObject<Webcam>,
  enabled: boolean,
) {
  const { t } = useTranslation();
  const inFlight = useRef(false);
  const lastErrorAt = useRef(0);

  const setAnalyzing = useFaceStore((s) => s.setAnalyzing);
  const setAnalysisResult = useFaceStore((s) => s.setAnalysisResult);
  const setConnection = useFaceStore((s) => s.setConnection);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const tick = async () => {
      if (inFlight.current || cancelled) return;
      const cam = webcamRef.current;
      if (!cam) return;

      const shot = cam.getScreenshot({ width: 640, height: 360 });
      if (!shot) return;

      inFlight.current = true;
      setAnalyzing(true);
      try {
        const result = await api.analyze(stripDataUrl(shot));
        if (!cancelled) {
          setAnalysisResult(result);
          setConnection("online");
        }
      } catch (err) {
        if (!cancelled) {
          setConnection("offline");
          const now = Date.now();
          if (now - lastErrorAt.current > ERROR_TOAST_COOLDOWN_MS) {
            lastErrorAt.current = now;
            const message = err instanceof ApiError ? err.message : String(err);
            toast.error(t("toast.analyzeFail", { error: message }));
          }
        }
      } finally {
        inFlight.current = false;
        if (!cancelled) setAnalyzing(false);
      }
    };

    const id = window.setInterval(tick, INTERVAL_MS);
    void tick(); // fire immediately

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [enabled, webcamRef, setAnalyzing, setAnalysisResult, setConnection, t]);
}
