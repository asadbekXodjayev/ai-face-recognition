import { useMemo } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  Smile,
  Frown,
  Angry,
  Meh,
  Annoyed,
  Ghost,
  Laugh,
  Users,
  Timer,
  type LucideIcon,
} from "lucide-react";

import { useFaceStore } from "@/store/useFaceStore";
import { emotionLabel, genderLabel } from "@/lib/labels";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { Progress } from "@/components/ui/progress";

const EMOTION_ICONS: Record<string, LucideIcon> = {
  happy: Laugh,
  sad: Frown,
  angry: Angry,
  surprise: Ghost,
  fear: Annoyed,
  disgust: Annoyed,
  neutral: Meh,
};

export function AnalysisOverlay() {
  const { t } = useTranslation();
  const result = useFaceStore((s) => s.analysisResult);
  const primary = result?.faces[0] ?? null;
  const faceCount = result?.faces.length ?? 0;

  const EmotionIcon = useMemo(() => {
    const key = primary?.emotion.dominant?.toLowerCase() ?? "neutral";
    return EMOTION_ICONS[key] ?? Smile;
  }, [primary]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="glass glass-cyan w-[min(20rem,calc(100%-1.5rem))] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="label-mono">{t("analysis.title")}</span>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
          <Users className="h-3.5 w-3.5 text-cyan" aria-hidden />
          <span className="text-slate-200">{faceCount}</span>
        </span>
      </div>

      {!primary ? (
        <p className="py-6 text-center font-mono text-xs uppercase tracking-widest text-muted">
          {t("analysis.idle")}
        </p>
      ) : (
        <div className="space-y-3">
          {/* mood */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-cyan/10 text-cyan shadow-glow">
              <EmotionIcon className="h-5 w-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="label-mono">{t("analysis.emotion")}</p>
              <p className="truncate font-display text-lg text-slate-100 text-glow-cyan">
                {emotionLabel(t, primary.emotion.dominant)}
              </p>
            </div>
          </div>

          {/* age + gender grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-md border border-border bg-void/40 p-2.5">
              <p className="label-mono">{t("analysis.age")}</p>
              <p className="font-mono text-2xl font-bold text-cyan">
                <AnimatedNumber value={primary.age} />
                <span className="ml-1 text-xs font-normal text-muted">
                  {t("analysis.years")}
                </span>
              </p>
            </div>
            <div className="rounded-md border border-border bg-void/40 p-2.5">
              <p className="label-mono">{t("analysis.gender")}</p>
              <p className="font-display text-lg text-violet text-glow-violet">
                {genderLabel(t, primary.gender.label)}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <Progress
                  value={primary.gender.confidence}
                  indicatorClassName="bg-violet shadow-glow-violet"
                  className="h-1"
                />
                <span className="font-mono text-[10px] text-muted">
                  <AnimatedNumber value={primary.gender.confidence} decimals={0} />%
                </span>
              </div>
            </div>
          </div>

          {/* processing time */}
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="flex items-center gap-1.5 label-mono">
              <Timer className="h-3 w-3" aria-hidden />
              {t("analysis.processing")}
            </span>
            <span className="font-mono text-xs text-slate-300">
              {result?.processing_ms ?? 0} ms
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
