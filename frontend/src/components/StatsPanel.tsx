import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  Activity,
  Fingerprint,
  Compass,
  Trash2,
  UserPlus,
  ScanEye,
} from "lucide-react";

import { useFaceStore } from "@/store/useFaceStore";
import { EMOTION_KEYS } from "@/types";
import { emotionLabel, poseLabel } from "@/lib/labels";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface StatsPanelProps {
  onDeleteFace: (id: string) => void;
}

export function StatsPanel({ onDeleteFace }: StatsPanelProps) {
  const { t } = useTranslation();
  const result = useFaceStore((s) => s.analysisResult);
  const registeredFaces = useFaceStore((s) => s.registeredFaces);
  const recognitionAvailable = useFaceStore((s) => s.recognitionAvailable);
  const primary = result?.faces[0] ?? null;
  const recognized = result?.faces.find((f) => f.recognized_as)?.recognized_as ?? null;

  return (
    <div className="flex h-full flex-col gap-4">
      {/* emotion spectrum */}
      <section className="glass p-4">
        <header className="mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan" aria-hidden />
          <h2 className="font-display text-sm tracking-wide text-slate-100">
            {t("stats.emotionBreakdown")}
          </h2>
        </header>
        <div className="space-y-2.5">
          {EMOTION_KEYS.map((key) => {
            const value = primary?.emotion.scores?.[key] ?? 0;
            const isDominant = primary?.emotion.dominant?.toLowerCase() === key;
            return (
              <div key={key} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2">
                <span
                  className={`font-mono text-[11px] ${
                    isDominant ? "text-cyan text-glow-cyan" : "text-muted"
                  }`}
                >
                  {emotionLabel(t, key)}
                </span>
                <Progress
                  value={value}
                  indicatorClassName={
                    isDominant ? "bg-cyan shadow-glow" : "bg-violet/60"
                  }
                  className="h-1.5"
                />
                <span className="text-right font-mono text-[10px] text-slate-400">
                  {value.toFixed(0)}%
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* identity + head pose */}
      <section className="glass p-4">
        <header className="mb-3 flex items-center gap-2">
          <Fingerprint className="h-4 w-4 text-cyan" aria-hidden />
          <h2 className="font-display text-sm tracking-wide text-slate-100">
            {t("stats.identity")}
          </h2>
        </header>

        {recognized ? (
          <div className="flex items-center justify-between rounded-md border border-signal-ok/30 bg-signal-ok/5 p-3">
            <div>
              <p
                className="font-display text-base font-bold text-signal-ok"
                style={{ textShadow: "0 0 12px rgba(61,245,142,0.6)" }}
              >
                {recognized.name}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-widest text-signal-ok/70">
                {t("identity.match", { distance: recognized.distance.toFixed(2) })}
              </p>
            </div>
            <Badge variant="success">{t("identity.confirmed")}</Badge>
          </div>
        ) : (
          <p className="rounded-md border border-border bg-void/40 p-3 font-mono text-xs text-muted">
            {primary ? t("identity.unknown") : t("stats.noData")}
          </p>
        )}

        {/* head pose */}
        <div className="mt-3 flex items-center gap-2">
          <Compass className="h-3.5 w-3.5 text-muted" aria-hidden />
          <span className="label-mono">{t("stats.headPose")}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-md border border-border bg-void/40 p-2">
            <p className="label-mono">{t("stats.horizontal")}</p>
            <p className="font-mono text-sm text-slate-200">
              {primary?.head_pose ? poseLabel(t, primary.head_pose.horizontal) : "—"}
            </p>
          </div>
          <div className="rounded-md border border-border bg-void/40 p-2">
            <p className="label-mono">{t("stats.vertical")}</p>
            <p className="font-mono text-sm text-slate-200">
              {primary?.head_pose ? poseLabel(t, primary.head_pose.vertical) : "—"}
            </p>
          </div>
        </div>
      </section>

      {/* registered profiles */}
      <section className="glass flex min-h-0 flex-1 flex-col p-4">
        <header className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScanEye className="h-4 w-4 text-cyan" aria-hidden />
            <h2 className="font-display text-sm tracking-wide text-slate-100">
              {t("stats.registeredList")}
            </h2>
          </div>
          <Badge variant="muted">{registeredFaces.length}</Badge>
        </header>
        <Separator className="mb-3" />

        {registeredFaces.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
            <UserPlus className="h-8 w-8 text-muted opacity-40" aria-hidden />
            <p className="font-mono text-xs text-muted">
              {recognitionAvailable
                ? t("stats.emptyRegistry")
                : t("status.recognitionOff")}
            </p>
          </div>
        ) : (
          <ul className="-mr-1 flex-1 space-y-2 overflow-y-auto pr-1">
            {registeredFaces.map((face, i) => (
              <motion.li
                key={face.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="group flex items-center gap-3 rounded-md border border-border bg-void/40 p-2"
              >
                {face.thumbnail_base64 ? (
                  <img
                    src={face.thumbnail_base64}
                    alt={face.name}
                    className="h-9 w-9 rounded object-cover ring-1 ring-cyan/30"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded bg-cyan/10 text-cyan">
                    <Fingerprint className="h-4 w-4" aria-hidden />
                  </span>
                )}
                <span className="flex-1 truncate font-mono text-sm text-slate-200">
                  {face.name}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted opacity-0 transition-opacity hover:text-signal-danger group-hover:opacity-100"
                  onClick={() => onDeleteFace(face.id)}
                  aria-label={`${t("common.delete")} ${face.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </motion.li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
