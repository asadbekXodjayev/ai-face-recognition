import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";

import { LANGS, STORAGE_KEY, type LangCode } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const current = i18n.resolvedLanguage as LangCode;

  const change = (code: LangCode) => {
    void i18n.changeLanguage(code);
    document.documentElement.lang = code;
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="glass flex items-center gap-0.5 rounded-md p-0.5"
      role="group"
      aria-label={t("language.label")}
    >
      <Languages className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-muted" aria-hidden />
      {LANGS.map((lang) => {
        const active = current === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => change(lang.code)}
            aria-pressed={active}
            title={lang.label}
            className={cn(
              "rounded px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors",
              active
                ? "bg-cyan/15 text-cyan text-glow-cyan"
                : "text-muted hover:text-slate-200",
            )}
          >
            {lang.short}
          </button>
        );
      })}
    </div>
  );
}
