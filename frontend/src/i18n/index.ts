import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { DEFAULT_LANG, isLangCode, LANG_CODES, STORAGE_KEY } from "./config";
import en from "./locales/en.json";
import ru from "./locales/ru.json";
import uz from "./locales/uz.json";

function initialLang(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLangCode(saved)) return saved;
  } catch {
    /* localStorage may be unavailable */
  }
  return DEFAULT_LANG;
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ru: { translation: ru },
    uz: { translation: uz },
  },
  lng: initialLang(),
  fallbackLng: DEFAULT_LANG,
  supportedLngs: LANG_CODES,
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});

export default i18n;
