import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageToggle } from "@/components/language-toggle"
import { LogoMark } from "@/components/app/logo"
import { useAuth } from "@/features/auth/auth-context"
import { LayoutDashboard, LogIn, Sparkles } from "lucide-react"

export function AppHeader() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-ink bg-[var(--nb-paper)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark />
          <div className="leading-tight">
            <div className="text-sm font-extrabold tracking-tight">{t("common.brand")}</div>
            <div className="text-[11px] font-medium text-muted-foreground">{t("common.tagline")}</div>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5">
          <LanguageToggle />
          <ThemeToggle />
          {isAuthenticated ? (
            <Link to="/app">
              <Button size="sm" className="gap-1.5">
                <LayoutDashboard className="h-4 w-4" /> {t("nav.goToNotebook")}
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <LogIn className="h-4 w-4" /> {t("nav.signIn")}
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm" className="gap-1.5">
                  <Sparkles className="h-4 w-4" /> {t("nav.startFree")}
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
