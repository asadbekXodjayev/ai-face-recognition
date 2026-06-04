// Single source of truth for supported languages.
export const LANGS = [
  { code: "en", label: "English", short: "EN", bcp47: "en-US" },
  { code: "ru", label: "Русский", short: "RU", bcp47: "ru-RU" },
  { code: "uz", label: "O‘zbekcha", short: "UZ", bcp47: "uz-UZ" },
] as const;

export type LangCode = (typeof LANGS)[number]["code"];

export const DEFAULT_LANG: LangCode = "en";
export const LANG_CODES = LANGS.map((l) => l.code) as LangCode[];
export const STORAGE_KEY = "facescan.lang";

export function isLangCode(value: unknown): value is LangCode {
  return typeof value === "string" && LANG_CODES.includes(value as LangCode);
}

export function bcp47For(code: LangCode): string {
  return LANGS.find((l) => l.code === code)?.bcp47 ?? "en-US";
}
