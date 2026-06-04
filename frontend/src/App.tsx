import { useCallback, useEffect, useRef } from "react";
import type Webcam from "react-webcam";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Header } from "@/components/Header";
import { WebcamFeed } from "@/components/WebcamFeed";
import { AnalysisOverlay } from "@/components/AnalysisOverlay";
import { StatsPanel } from "@/components/StatsPanel";
import { RecognitionBadge } from "@/components/RecognitionBadge";
import { RegisterFaceModal } from "@/components/RegisterFaceModal";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "@/components/ui/sonner";

import { useAnalysis } from "@/hooks/useAnalysis";
import { useRegistry } from "@/hooks/useRegistry";
import { api } from "@/lib/api";
import { useFaceStore } from "@/store/useFaceStore";

export default function App() {
  const { t } = useTranslation();
  const webcamRef = useRef<Webcam>(null);

  const setConnection = useFaceStore((s) => s.setConnection);
  const setRecognitionAvailable = useFaceStore((s) => s.setRecognitionAvailable);
  const openRegisterModal = useFaceStore((s) => s.openRegisterModal);

  const { refresh, remove } = useRegistry();
  useAnalysis(webcamRef, true);

  // Startup: health check + model warmup.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const health = await api.health();
        if (cancelled) return;
        setRecognitionAvailable(health.recognition_available);
        setConnection("online");
        if (!health.recognition_available) {
          toast.warning(t("toast.recognitionUnavailable"));
        }
      } catch {
        if (!cancelled) setConnection("offline");
      }

      const warming = toast.loading(t("toast.warmupStart"));
      try {
        await api.warmup();
        if (!cancelled) toast.success(t("toast.warmupReady"), { id: warming });
      } catch {
        if (!cancelled) toast.error(t("toast.warmupFail"), { id: warming });
      }
    })();

    return () => {
      cancelled = true;
    };
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRegister = useCallback(() => {
    const shot = webcamRef.current?.getScreenshot() ?? null;
    openRegisterModal(shot);
  }, [openRegisterModal]);

  return (
    <div className="min-h-screen">
      <div className="terminal-grid pointer-events-none fixed inset-0 opacity-40" aria-hidden />
      <div className="relative mx-auto flex min-h-screen max-w-[1500px] flex-col gap-5 px-4 py-5 sm:px-6">
        <Header onRegister={handleRegister} />

        <main className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[1fr_22rem]">
          {/* webcam column */}
          <ErrorBoundary>
            <div className="relative">
              <WebcamFeed webcamRef={webcamRef} />
              <RecognitionBadge />
              <div className="absolute bottom-3 left-3">
                <AnalysisOverlay />
              </div>
            </div>
          </ErrorBoundary>

          {/* stats column */}
          <ErrorBoundary>
            <StatsPanel onDeleteFace={remove} />
          </ErrorBoundary>
        </main>

        <footer className="border-t border-border pt-3 text-center font-mono text-[10px] uppercase tracking-[0.25em] text-muted">
          {t("app.name")} · {t("app.tagline")}
        </footer>
      </div>

      <RegisterFaceModal onRegistered={refresh} />
      <Toaster />
    </div>
  );
}
