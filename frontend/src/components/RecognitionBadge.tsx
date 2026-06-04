import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { ShieldCheck, UserCircle2 } from "lucide-react";

import { useFaceStore } from "@/store/useFaceStore";

export function RecognitionBadge() {
  const { t } = useTranslation();
  // `?? []` must stay outside the selector (fresh [] per call = infinite loop).
  const faces = useFaceStore((s) => s.analysisResult?.faces) ?? [];
  const recognized = faces.find((f) => f.recognized_as)?.recognized_as ?? null;

  return (
    <AnimatePresence>
      {recognized && (
        <motion.div
          key={recognized.id}
          initial={{ opacity: 0, y: -24, scale: 0.9 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { type: "spring", stiffness: 420, damping: 18 },
          }}
          exit={{ opacity: 0, y: -16, scale: 0.95 }}
          className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2"
        >
          <div className="flex items-center gap-3 rounded-full border border-signal-ok/40 bg-black/70 py-1.5 pl-1.5 pr-4 backdrop-blur-md shadow-[0_0_28px_-6px_rgba(61,245,142,0.7)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-signal-ok/15 text-signal-ok">
              <UserCircle2 className="h-5 w-5" aria-hidden />
            </span>
            <div className="leading-tight">
              <p
                className="font-display text-sm font-bold text-signal-ok"
                style={{ textShadow: "0 0 12px rgba(61,245,142,0.7)" }}
              >
                {recognized.name}
              </p>
              <p className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.22em] text-signal-ok/80">
                <ShieldCheck className="h-2.5 w-2.5" aria-hidden />
                {t("identity.confirmed")}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
