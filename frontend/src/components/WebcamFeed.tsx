import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useTranslation } from "react-i18next";
import { CameraOff, ScanFace, Loader2 } from "lucide-react";

import { useFaceStore } from "@/store/useFaceStore";
import { cn } from "@/lib/utils";

// Frames are analysed at this resolution (see useAnalysis); boxes arrive in
// this coordinate space and are scaled to the rendered canvas.
const SRC_W = 640;
const SRC_H = 360;

const videoConstraints: MediaTrackConstraints = {
  width: 1280,
  height: 720,
  facingMode: "user",
};

interface WebcamFeedProps {
  webcamRef: React.RefObject<Webcam>;
}

export function WebcamFeed({ webcamRef }: WebcamFeedProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [denied, setDenied] = useState(false);

  // NOTE: keep the `?? []` fallback OUTSIDE the selector — a selector that
  // returns a fresh [] each call makes Zustand's getSnapshot loop forever.
  const faces = useFaceStore((s) => s.analysisResult?.faces) ?? [];
  const facesRef = useRef(faces);
  facesRef.current = faces;

  const onUserMedia = useCallback(() => {
    setReady(true);
    setDenied(false);
  }, []);

  const onUserMediaError = useCallback(() => {
    setDenied(true);
    setReady(false);
  }, []);

  // --- canvas overlay: bounding boxes, landmarks, pulsing glow ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const draw = (time: number) => {
      const rect = container.getBoundingClientRect();
      const sx = rect.width / SRC_W;
      const sy = rect.height / SRC_H;
      ctx.clearRect(0, 0, rect.width, rect.height);

      const pulse = prefersReduced ? 0.8 : 0.6 + 0.4 * Math.abs(Math.sin(time / 480));

      for (const face of facesRef.current) {
        const x = face.box.x * sx;
        const y = face.box.y * sy;
        const w = face.box.w * sx;
        const h = face.box.h * sy;
        const recognized = !!face.recognized_as;
        const accent = recognized ? "#3DF58E" : "#00F5FF";

        // glowing rounded bounding rect
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 22 * pulse;
        const r = 10;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
        ctx.stroke();

        // corner ticks
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2.5;
        const c = 16;
        const corners: [number, number, number, number][] = [
          [x, y + c, x, y], [x, y, x + c, y],
          [x + w - c, y, x + w, y], [x + w, y, x + w, y + c],
          [x + w, y + h - c, x + w, y + h], [x + w, y + h, x + w - c, y + h],
          [x + c, y + h, x, y + h], [x, y + h, x, y + h - c],
        ];
        ctx.beginPath();
        for (let i = 0; i < corners.length; i += 2) {
          ctx.moveTo(corners[i][0], corners[i][1]);
          ctx.lineTo(corners[i][2], corners[i][3]);
          ctx.lineTo(corners[i + 1][2], corners[i + 1][3]);
        }
        ctx.stroke();

        // landmark dots
        if (face.landmarks) {
          ctx.fillStyle = recognized ? "rgba(61,245,142,0.9)" : "rgba(0,245,255,0.85)";
          for (const [px, py] of face.landmarks) {
            ctx.beginPath();
            ctx.arc(px * sx, py * sy, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // label tab
        const label = recognized
          ? face.recognized_as!.name.toUpperCase()
          : `${face.gender.label.toUpperCase()} · ${face.age}`;
        ctx.font = "700 11px 'Space Mono', monospace";
        const padX = 8;
        const tw = ctx.measureText(label).width + padX * 2;
        const th = 18;
        ctx.fillStyle = recognized ? "rgba(8,30,18,0.85)" : "rgba(6,17,30,0.85)";
        ctx.fillRect(x, y - th - 4, tw, th);
        ctx.fillStyle = accent;
        ctx.fillRect(x, y - th - 4, 3, th);
        ctx.fillStyle = recognized ? "#9affc6" : "#bdf7ff";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x + padX, y - th - 4 + th / 2);
        ctx.restore();
      }

      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const hasFace = faces.length > 0;

  return (
    <div
      ref={containerRef}
      className="scanline-overlay relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-black shadow-panel"
    >
      <Webcam
        ref={webcamRef}
        audio={false}
        mirrored
        screenshotFormat="image/jpeg"
        screenshotQuality={0.8}
        videoConstraints={videoConstraints}
        onUserMedia={onUserMedia}
        onUserMediaError={onUserMediaError}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* canvas overlay (mirrored to match the mirrored video) */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ transform: "scaleX(-1)" }}
      />

      {/* sweeping scan line */}
      {ready && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px animate-scanline bg-gradient-to-r from-transparent via-cyan to-transparent shadow-glow" />
      )}

      {/* HUD chips */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
        <span
          className={cn(
            "flex items-center gap-1.5 rounded bg-black/55 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest backdrop-blur",
            hasFace ? "text-signal-ok" : "text-cyan",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              hasFace ? "animate-pulse-ring bg-signal-ok" : "animate-pulse-ring bg-cyan",
            )}
          />
          {ready ? (hasFace ? t("camera.scanning") : t("camera.live")) : ""}
        </span>
      </div>

      {/* requesting state */}
      {!ready && !denied && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-void/80 text-cyan">
          <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
          <p className="font-mono text-xs uppercase tracking-widest">
            {t("camera.requesting")}
          </p>
        </div>
      )}

      {/* permission denied state */}
      {denied && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-void/90 px-8 text-center">
          <CameraOff className="h-10 w-10 text-signal-danger" aria-hidden />
          <p className="font-display text-lg text-slate-100">
            {t("camera.deniedTitle")}
          </p>
          <p className="max-w-sm font-mono text-xs text-muted">
            {t("camera.deniedBody")} {t("camera.deniedHint")}
          </p>
        </div>
      )}

      {/* no face indicator */}
      {ready && !hasFace && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted">
          <ScanFace className="h-12 w-12 opacity-40" aria-hidden />
          <p className="font-mono text-xs uppercase tracking-widest opacity-70">
            {t("camera.noFace")}
          </p>
        </div>
      )}
    </div>
  );
}
