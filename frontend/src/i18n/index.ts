import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"
import ptBR from "./locales/pt-BR.json"
import en from "./locales/en.json"
import es from "./locales/es.json"

export const SUPPORTED_LANGUAGES = [
  { code: "pt-BR", label: "Português (BR)", short: "PT" },
  { code: "en", label: "English", short: "EN" },
  { code: "es", label: "Español", short: "ES" },
] as const

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]["code"]

export function normalizeLanguage(lng?: string): SupportedLanguage {
  if (!lng) return "pt-BR"
  const lower = lng.toLowerCase()
  if (lower.startsWith("en")) return "en"
  if (lower.startsWith("es")) return "es"
  return "pt-BR"
}

function syncDocumentMeta(lng?: string) {
  if (typeof document === "undefined") return
  const normalized = normalizeLanguage(lng)
  document.documentElement.lang = normalized
  document.title = i18n.t("common.pageTitle")
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      "pt-BR": { translation: ptBR },
      pt: { translation: ptBR },
      en: { translation: en },
      es: { translation: es },
    },
    fallbackLng: "pt-BR",
    supportedLngs: ["pt-BR", "pt", "en", "es"],
    nonExplicitSupportedLngs: true,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "vagalume:lang",
      caches: ["localStorage"],
    },
  })
  .then(() => {
    syncDocumentMeta(i18n.resolvedLanguage ?? i18n.language)
  })

i18n.on("languageChanged", (lng) => {
  syncDocumentMeta(lng)
})

export default i18n
