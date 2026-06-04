import { useTranslation } from "react-i18next";
import { UserPlus } from "lucide-react";

import { useFaceStore } from "@/store/useFaceStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onRegister: () => void;
}

export function Header({ onRegister }: HeaderProps) {
  const { t } = useTranslation();
  const count = useFaceStore((s) => s.registeredFaces.length);
  const connection = useFaceStore((s) => s.connection);
  const recognitionAvailable = useFaceStore((s) => s.recognitionAvailable);

  const statusText =
    connection === "online"
      ? t("status.online")
      : connection === "connecting"
        ? t("status.connecting")
        : t("status.offline");

  const statusColor =
    connection === "online"
      ? "bg-signal-ok"
      : connection === "connecting"
        ? "bg-signal-warn"
        : "bg-signal-danger";

  return (
    <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-md border border-cyan/40 bg-cyan/10 shadow-glow">
          <span className="absolute inset-0 animate-pulse-ring rounded-md border border-cyan/30" />
          <span className="font-display text-lg font-extrabold text-cyan text-glow-cyan">
            F
          </span>
        </div>
        <div>
          <h1 className="font-display text-xl font-extrabold tracking-[0.18em] text-slate-100">
            {t("app.name")}
          </h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted">
            {t("app.tagline")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* status pill */}
        <span className="flex items-center gap-1.5 rounded-md border border-border bg-void/40 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-muted">
          <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse-ring", statusColor)} />
          {statusText}
        </span>

        <Badge variant="outline">{t("header.profiles", { count })}</Badge>

        <LanguageSwitcher />

        <Button
          onClick={onRegister}
          disabled={!recognitionAvailable}
          title={!recognitionAvailable ? t("status.recognitionOff") : undefined}
        >
          <UserPlus className="h-4 w-4" aria-hidden />
          {t("header.registerFace")}
        </Button>
      </div>
    </header>
  );
}
