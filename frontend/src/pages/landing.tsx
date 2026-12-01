import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { NotebookCard, NotebookPanel } from "@/components/app/notebook-panel"
import { PaperSheet } from "@/components/app/paper-sheet"
import { WashiTape } from "@/components/app/washi-tape"
import { DoodleArrow, ScribbleCircle } from "@/components/app/doodle"
import { AppHeader } from "@/components/app/app-header"
import { LogoMark } from "@/components/app/logo"
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Inbox,
  Kanban,
  KeyRound,
  Search,
  Sparkles,
  Wand2,
  XCircle,
  Zap,
} from "lucide-react"

/* ─────────── pedacinhos reutilizados na página ─────────── */

function Step({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="relative">
      <span className="hand absolute -left-1 -top-4 z-10 rotate-[-6deg] text-2xl text-primary">{n}</span>
      <NotebookCard ruled holes className="h-full">
        <h3 className="text-sm font-extrabold tracking-tight">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
      </NotebookCard>
    </div>
  )
}

function Feature({
  icon: Icon,
  title,
  desc,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  desc: string
  color: string
}) {
  return (
    <NotebookCard holes className="h-full">
      <div
        className="grid h-9 w-9 place-items-center rounded-lg border-[1.5px] border-ink/20"
        style={{ background: `color-mix(in srgb, ${color} 16%, var(--card))` }}
      >
        <Icon className="h-4 w-4" />
      </div>
      <h3 className="mt-3 text-sm font-extrabold tracking-tight">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </NotebookCard>
  )
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border-[1.5px] border-ink/70 bg-card px-4 py-3 shadow-hard-xs open:bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
        {q}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
    </details>
  )
}

/* ─────────── mock do caderno no hero ─────────── */

function KanbanPreview() {
  const { t } = useTranslation()
  const cols = [
    { label: t("status.Aplicado"), color: "var(--st-applied)", soft: "var(--st-applied-soft)", cards: 2 },
    { label: t("status.Triagem"), color: "var(--st-triage)", soft: "var(--st-triage-soft)", cards: 1 },
    { label: t("status.Entrevista"), color: "var(--st-interview)", soft: "var(--st-interview-soft)", cards: 1 },
  ]
  return (
    <div className="relative">
      <div className="hand absolute -top-4 right-6 z-20 rotate-3 rounded-md bg-primary px-3 py-1 text-base font-bold text-primary-foreground shadow-pop">
        {t("landing.preview.stickyNote")}
      </div>

      <div
        className="tape absolute left-1/2 top-0 z-30 h-6 w-24 -translate-x-1/2 -rotate-2 rounded-[2px]"
        aria-hidden="true"
      />

      <PaperSheet withSpiral className="rotate-[-1deg] p-3 pt-6 sm:p-4 sm:pt-7">
        <div className="grid grid-cols-3 gap-2">
          {cols.map((c) => (
            <div key={c.label} className="rounded-lg border-[1.5px] border-ink/15 p-2" style={{ background: c.soft }}>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-ink/20" style={{ background: c.color }} />
                <span className="truncate text-[10px] font-extrabold uppercase tracking-wider">{c.label}</span>
              </div>
              <div className="mt-2 space-y-1.5">
                {Array.from({ length: c.cards }).map((_, i) => (
                  <div key={i} className="space-y-1 rounded-md border-[1.5px] border-ink/70 bg-[var(--nb-card)] p-1.5 shadow-hard-xs">
                    <div className="h-2 w-3/4 rounded-full bg-foreground/20" />
                    <div className="h-2 w-1/2 rounded-full bg-foreground/10" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-lg border-[1.5px] border-[color:var(--st-applied)]/40 bg-[var(--st-applied-soft)] px-3 py-2">
          <BellRing className="h-3.5 w-3.5 shrink-0 text-[color:var(--st-applied)]" />
          <p className="text-xs font-semibold text-[color:var(--st-applied)]">
            {t("landing.preview.alert")}
          </p>
        </div>
      </PaperSheet>

      {/* cartão de compatibilidade espiando */}
      <div className="absolute -bottom-6 -left-4 z-20 w-44 rotate-[-4deg] rounded-xl border-[1.5px] border-ink bg-card p-3 shadow-hard sm:-left-8">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg border-[1.5px] border-emerald-500/40 bg-emerald-500/10 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
            82
          </span>
          <div className="leading-tight">
            <div className="text-[11px] font-bold">{t("landing.preview.compatible")}</div>
            <div className="text-[10px] text-muted-foreground">{t("landing.preview.withYourCv")}</div>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
          <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> React
          <XCircle className="ml-1 h-3 w-3 text-destructive" /> .NET
        </div>
      </div>
    </div>
  )
}

/* ─────────── página ─────────── */

export function Landing() {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-20 px-4 py-12 sm:px-6 sm:py-16">
        {/* ── hero ── */}
        <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <LogoMark className="h-12 w-12" />
              <div className="leading-tight">
                <div className="text-2xl font-extrabold tracking-tight">{t("common.brand")}</div>
                <div className="text-xs font-medium text-muted-foreground">{t("common.taglineLong")}</div>
              </div>
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.03] tracking-tight sm:text-5xl lg:text-[3.3rem]">
              {t("landing.hero.titleLine1")}
              <br />
              {t("landing.hero.titleLine2Prefix")} <ScribbleCircle>{t("landing.hero.titleHighlight")}</ScribbleCircle>
              <br />
              {t("landing.hero.titleLine3")}
            </h1>

            <p className="mt-5 max-w-[54ch] text-[15px] leading-relaxed text-muted-foreground">
              {t("landing.hero.description")}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/app">
                <Button size="lg" className="gap-2">
                  <Sparkles className="h-4 w-4" /> {t("landing.hero.ctaPrimary")} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  {t("landing.hero.ctaSecondary")}
                </Button>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-foreground" /> {t("landing.hero.check1")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-foreground" /> {t("landing.hero.check2")}
              </span>
            </div>
          </div>

          <KanbanPreview />
        </section>

        {/* ── como funciona ── */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <WashiTape className="mb-3 inline-block">{t("landing.howItWorks.badge")}</WashiTape>
              <h2 className="text-2xl font-extrabold tracking-tight">{t("landing.howItWorks.title")}</h2>
            </div>
            <p className="max-w-[36ch] text-sm text-muted-foreground">
              {t("landing.howItWorks.subtitle")}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3 sm:gap-4">
            <Step
              n="1"
              title={t("landing.howItWorks.step1Title")}
              desc={t("landing.howItWorks.step1Desc")}
            />
            <Step
              n="2"
              title={t("landing.howItWorks.step2Title")}
              desc={t("landing.howItWorks.step2Desc")}
            />
            <Step
              n="3"
              title={t("landing.howItWorks.step3Title")}
              desc={t("landing.howItWorks.step3Desc")}
            />
          </div>
        </section>

        {/* ── features ── */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <WashiTape color="blue" className="inline-block">
              {t("landing.features.badge")}
            </WashiTape>
            <DoodleArrow className="hidden h-6 w-16 text-primary sm:block" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Feature
              icon={Kanban}
              color="var(--crayon-blue)"
              title={t("landing.features.kanbanTitle")}
              desc={t("landing.features.kanbanDesc")}
            />
            <Feature
              icon={Search}
              color="var(--crayon-green)"
              title={t("landing.features.autoSearchTitle")}
              desc={t("landing.features.autoSearchDesc")}
            />
            <Feature
              icon={Inbox}
              color="var(--crayon-orange)"
              title={t("landing.features.inboxTitle")}
              desc={t("landing.features.inboxDesc")}
            />
            <Feature
              icon={FileText}
              color="var(--crayon-purple)"
              title={t("landing.features.resumesTitle")}
              desc={t("landing.features.resumesDesc")}
            />
            <Feature
              icon={Wand2}
              color="var(--crayon-pink)"
              title={t("landing.features.aiMatchTitle")}
              desc={t("landing.features.aiMatchDesc")}
            />
            <Feature
              icon={KeyRound}
              color="var(--crayon-yellow)"
              title={t("landing.features.byokTitle")}
              desc={t("landing.features.byokDesc")}
            />
          </div>
        </section>

        {/* ── destaque: compatibilidade ── */}
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <WashiTape color="green" className="mb-4 inline-block">
              {t("landing.highlight.badge")}
            </WashiTape>
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {t("landing.highlight.title")}
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              {t("landing.highlight.description")}
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              {[
                t("landing.highlight.bullet1"),
                t("landing.highlight.bullet2"),
                t("landing.highlight.bullet3"),
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--st-offer)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="hand mt-5 rotate-[-1deg] text-lg text-muted-foreground">
              {t("landing.highlight.handwritten")}
            </p>
          </div>

          <div className="relative">
            <NotebookPanel holes title={t("landing.highlight.panelTitle")} headerColor="var(--crayon-green)" badge={<Zap className="h-4 w-4 text-primary" />}>
              <div className="flex items-center gap-3">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border-[1.5px] border-emerald-500/40 bg-emerald-500/10">
                  <div className="text-center leading-none">
                    <div className="text-xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">82</div>
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      {t("landing.highlight.matchLabel")}
                    </div>
                  </div>
                </div>
                <p className="text-sm leading-relaxed">
                  {t("landing.highlight.summary")}
                </p>
              </div>

              <div className="mt-4 space-y-2">
                {[
                  { ok: true, req: t("landing.highlight.req1"), note: t("landing.highlight.req1Note") },
                  { ok: true, req: t("landing.highlight.req2"), note: t("landing.highlight.req2Note") },
                  { ok: false, req: t("landing.highlight.req3"), note: t("landing.highlight.req3Note") },
                ].map((r) => (
                  <div key={r.req} className="flex items-start gap-2 rounded-lg border-[1.5px] border-ink/15 bg-muted/30 px-3 py-2">
                    {r.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    )}
                    <div className="text-xs">
                      <div className="font-semibold">{r.req}</div>
                      <div className="text-muted-foreground">{r.note}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-lg border-l-2 border-[color:var(--st-offer)] bg-[var(--st-offer-soft)] px-3 py-2 text-xs text-[color:var(--st-offer)]">
                <span className="font-bold">{t("landing.highlight.suggestionPrefix")}</span> {t("landing.highlight.suggestionText")}
              </div>
            </NotebookPanel>
          </div>
        </section>

        {/* ── faq ── */}
        <section className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <WashiTape className="mb-3 inline-block">{t("landing.faq.badge")}</WashiTape>
            <h2 className="text-2xl font-extrabold tracking-tight">{t("landing.faq.title")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("landing.faq.subtitle")}</p>
          </div>

          <div className="space-y-3">
            <Faq q={t("landing.faq.q1")}>
              {t("landing.faq.a1")}
            </Faq>
            <Faq q={t("landing.faq.q2")}>
              {t("landing.faq.a2")}
            </Faq>
            <Faq q={t("landing.faq.q3")}>
              {t("landing.faq.a3")}
            </Faq>
            <Faq q={t("landing.faq.q4")}>
              {t("landing.faq.a4")}
            </Faq>
            <Faq q={t("landing.faq.q5")}>
              {t("landing.faq.a5Part1")}<span className="font-semibold text-foreground">{t("landing.faq.a5Highlight")}</span>{t("landing.faq.a5Part2")}
            </Faq>
          </div>
        </section>

        {/* ── cta final ── */}
        <section>
          <NotebookPanel tape holes>
            <div className="flex flex-col items-center gap-4 px-2 py-6 text-center sm:px-8 sm:py-8">
              <span className="hand rotate-[-2deg] text-xl text-muted-foreground">{t("landing.cta.handwritten")}</span>
              <h2 className="max-w-[22ch] text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                {t("landing.cta.title")}
              </h2>
              <p className="max-w-[46ch] text-sm text-muted-foreground">
                {t("landing.cta.description")}
              </p>
              <div className="mt-1 flex flex-wrap justify-center gap-3">
                <Link to="/app">
                  <Button size="lg" className="gap-2">
                    <Sparkles className="h-4 w-4" /> {t("landing.cta.primary")} <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    {t("landing.cta.secondary")}
                  </Button>
                </Link>
              </div>
            </div>
          </NotebookPanel>
        </section>

        <footer className="pb-4 text-center text-xs text-muted-foreground">
          {t("landing.footer")}
        </footer>
      </main>
    </div>
  )
}
