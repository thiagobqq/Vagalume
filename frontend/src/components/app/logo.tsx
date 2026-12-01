import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"

/** Marca (vagalume) — fundo transparente, usada em barras e avatares. */
export function LogoMark({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <img
      src="/logo.png"
      alt={t("common.logoAlt")}
      draggable={false}
      className={cn("h-9 w-9 object-contain select-none", className)}
    />
  )
}

/** Logo completa — símbolo centralizado (fundo transparente). */
export function LogoFull({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <img
      src="/logo.png"
      alt={t("common.logoFullAlt")}
      draggable={false}
      className={cn("h-28 w-auto select-none", className)}
    />
  )
}
