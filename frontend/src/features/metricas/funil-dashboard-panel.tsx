import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { NotebookCard, NotebookPanel } from "@/components/app/notebook-panel"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SankeyFunil } from "@/features/metricas/sankey-funil"
import { SANKEY_NODE_META } from "@/features/metricas/sankey-meta"
import type { CandidaturaFluxoDto, PeriodoFiltro, SelecaoSankey } from "@/features/metricas/types"
import { useMetricasFunil } from "@/hooks/use-metricas-funil"
import { ORIGEM_VALUES, type Status } from "@/features/candidaturas/types"
import { STATUS_STYLE } from "@/features/candidaturas/status-style"
import {
  ArrowRight,
  Clock,
  Filter,
  GitBranch,
  Kanban,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react"

const PERIODOS: PeriodoFiltro[] = ["all", "30d", "90d", "180d", "365d"]

function formatPct(value: number, locale: string) {
  return `${value.toLocaleString(locale, { maximumFractionDigits: 1 })}%`
}

function formatHoras(horas: number | null, locale: string) {
  if (horas === null || Number.isNaN(horas)) return "—"
  if (horas < 1) return "< 1h"
  if (horas < 24) return `${Math.round(horas)}h`
  const dias = horas / 24
  return `${dias.toLocaleString(locale, { maximumFractionDigits: 1 })}d`
}

function getStatusColor(status: string) {
  return SANKEY_NODE_META[status]?.color ?? STATUS_STYLE[status as Status]?.dot ?? "var(--muted-foreground)"
}

function candidaturaPertenceASelecao(c: CandidaturaFluxoDto, selecao: SelecaoSankey): boolean {
  if (!selecao) return false
  if (selecao.tipo === "fluxo") {
    const { origem, destino } = selecao
    if (destino === "Aguardando" || destino === "EmAndamento") {
      return c.destinoFinalSankey === destino && c.caminho[c.caminho.length - 1] === origem
    }
    for (let i = 0; i < c.caminho.length - 1; i++) {
      if (c.caminho[i] === origem && c.caminho[i + 1] === destino) return true
    }
    return false
  }

  if (selecao.id === "Aguardando" || selecao.id === "EmAndamento") {
    return c.destinoFinalSankey === selecao.id
  }
  return c.caminho.includes(selecao.id)
}

type Props = {
  /** incrementa quando o Kanban cria, edita ou move uma candidatura */
  syncVersion?: number
  onOpenDetail: (id: string) => void
  onGoToKanban?: () => void
}

export function FunilDashboardPanel({ syncVersion = 0, onOpenDetail, onGoToKanban }: Props) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? "pt-BR"
  const [periodo, setPeriodo] = useState<PeriodoFiltro>("all")
  const [origem, setOrigem] = useState<string>("all")
  const [selecao, setSelecao] = useState<SelecaoSankey>(null)

  const getNodeLabel = (id: string) =>
    t(`metrics.sankeyNodes.${id}.label`, { defaultValue: t(`status.${id}`, { defaultValue: id }) })

  const getOrigemLabel = (orig: string) => t(`origin.${orig}`, { defaultValue: orig })

  const formatDias = (dias: number | null) => {
    if (dias === null || Number.isNaN(dias)) return "—"
    if (dias < 1) {
      const horas = Math.max(1, Math.round(dias * 24))
      return `${horas}h`
    }
    return t("metrics.daysUnit", { value: dias.toLocaleString(locale, { maximumFractionDigits: 1 }) })
  }

  const { data, loading, error, refresh } = useMetricasFunil(periodo, origem)

  useEffect(() => {
    if (syncVersion > 0) void refresh()
  }, [syncVersion, refresh])

  const candidaturasFiltradas = useMemo(() => {
    if (!data || !selecao) return []
    return data.candidaturas.filter((c) => candidaturaPertenceASelecao(c, selecao))
  }, [data, selecao])

  const taxaDiretasEncerradas = useMemo(() => {
    if (!data || data.totalCandidaturas === 0) return 0
    return Math.round((data.diretasEncerradas / data.totalCandidaturas) * 1000) / 10
  }, [data])

  const taxaTriagem = useMemo(() => {
    if (!data || data.totalCandidaturas === 0) return 0
    return Math.round((data.avancaramParaTriagem / data.totalCandidaturas) * 1000) / 10
  }, [data])

  const taxaEntrevista = useMemo(() => {
    if (!data || data.totalCandidaturas === 0) return 0
    return Math.round((data.chegaramEntrevista / data.totalCandidaturas) * 1000) / 10
  }, [data])

  const pularamTriagem = useMemo(() => {
    if (!data) return 0
    return Math.max(0, data.avancaramDeAplicado - data.avancaramParaTriagem)
  }, [data])

  const selecaoTitulo = useMemo(() => {
    if (!selecao) return ""
    const labelOf = (id: string) =>
      t(`metrics.sankeyNodes.${id}.label`, { defaultValue: t(`status.${id}`, { defaultValue: id }) })
    if (selecao.tipo === "fluxo") {
      return `${labelOf(selecao.origem)} → ${labelOf(selecao.destino)}`
    }
    return labelOf(selecao.id)
  }, [selecao, t])

  function handlePeriodoChange(next: string) {
    setSelecao(null)
    setPeriodo(next as PeriodoFiltro)
  }

  function handleOrigemChange(next: string) {
    setSelecao(null)
    setOrigem(next)
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Barra de filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={periodo} onValueChange={handlePeriodoChange}>
            <SelectTrigger className="h-9 w-[165px] border-ink/70 bg-card text-xs shadow-hard-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODOS.map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`metrics.periods.${key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={origem} onValueChange={handleOrigemChange}>
            <SelectTrigger className="h-9 w-[170px] border-ink/70 bg-card text-xs shadow-hard-xs">
              <Filter className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("metrics.allOrigins")}</SelectItem>
              {ORIGEM_VALUES.map((o) => (
                <SelectItem key={o} value={o}>
                  {getOrigemLabel(o)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(periodo !== "all" || origem !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => {
                setSelecao(null)
                setPeriodo("all")
                setOrigem("all")
              }}
            >
              {t("metrics.clearFilters")}
            </Button>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={refresh}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <RefreshCw className="h-4 w-4" /> {t("metrics.refreshMetrics")}
        </Button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border-[1.5px] border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <span>{error}</span>
          <Button size="sm" variant="outline" onClick={refresh}>
            {t("common.retry")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border-[1.5px] border-ink/20 bg-muted/40"
              />
            ))}
          </div>
          <div className="h-[440px] animate-pulse rounded-2xl border-[1.5px] border-ink/20 bg-muted/40" />
        </div>
      ) : data && data.totalCandidaturas === 0 ? (
        <NotebookPanel
          holes
          ruled
          tape
          headerColor="var(--primary)"
          className="mx-auto max-w-2xl"
        >
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-ink bg-primary/20 shadow-hard-xs">
              <GitBranch className="h-6 w-6" />
            </div>
            <h2 className="text-base font-extrabold tracking-tight">
              {periodo !== "all" || origem !== "all"
                ? t("metrics.emptyFilteredTitle")
                : t("metrics.emptyBlankTitle")}
            </h2>
            <div className="flex flex-wrap justify-center gap-2">
              {periodo !== "all" || origem !== "all" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setPeriodo("all")
                    setOrigem("all")
                  }}
                >
                  {t("metrics.clearFiltersCap")}
                </Button>
              ) : onGoToKanban ? (
                <Button onClick={onGoToKanban} className="gap-1.5">
                  <Kanban className="h-4 w-4" /> {t("metrics.backToBoard")}
                </Button>
              ) : null}
            </div>
          </div>
        </NotebookPanel>
      ) : data ? (
        <>
          {/* KPIs principais */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <NotebookCard headerColor="var(--st-applied)">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-muted-foreground">{t("metrics.kpis.applications")}</div>
                <Kanban className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="mt-2 text-2xl font-extrabold tracking-tight">{data.totalCandidaturas}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {t("metrics.kpis.waitingAndInProgress", {
                  waiting: data.aguardandoResposta,
                  inProgress: data.emAndamento - data.aguardandoResposta,
                })}
              </div>
            </NotebookCard>

            <NotebookCard headerColor="var(--st-closed)">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-muted-foreground">{t("metrics.kpis.directClosed")}</div>
                <XCircle className="h-4 w-4" style={{ color: "var(--st-closed)" }} />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold tracking-tight">{data.diretasEncerradas}</span>
                <span className="text-xs font-bold" style={{ color: "var(--st-closed)" }}>
                  {formatPct(taxaDiretasEncerradas, locale)}
                </span>
              </div>
            </NotebookCard>

            <NotebookCard headerColor="var(--st-triage)">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-muted-foreground">{t("metrics.kpis.movedToScreening")}</div>
                <TrendingUp className="h-4 w-4" style={{ color: "var(--st-triage)" }} />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold tracking-tight">{data.avancaramParaTriagem}</span>
                <span className="text-xs font-bold" style={{ color: "var(--st-triage)" }}>
                  {formatPct(taxaTriagem, locale)}
                </span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {pularamTriagem > 0
                  ? t("metrics.kpis.skippedScreening", { count: pularamTriagem })
                  : t("metrics.kpis.advancedPastApplied", { count: data.avancaramDeAplicado })}
              </div>
            </NotebookCard>

            <NotebookCard headerColor="var(--st-interview)">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-muted-foreground">{t("metrics.kpis.interviewsAndOffers")}</div>
                <Sparkles className="h-4 w-4" style={{ color: "var(--st-interview)" }} />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold tracking-tight">{data.chegaramEntrevista}</span>
                <span className="text-xs font-bold" style={{ color: "var(--st-interview)" }}>
                  {formatPct(taxaEntrevista, locale)}
                </span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {t("metrics.kpis.offersReceived", { count: data.chegaramOferta })}
              </div>
            </NotebookCard>

            <NotebookCard headerColor="var(--primary)">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-semibold text-muted-foreground">{t("metrics.kpis.firstReplyAvg")}</div>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="mt-2 text-2xl font-extrabold tracking-tight">
                {formatDias(data.tempoMedioPrimeiraRespostaDias)}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {t("metrics.kpis.transitionsRecorded", { count: data.totalTransicoes })}
              </div>
            </NotebookCard>
          </div>

          {/* Diagrama de Sankey */}
          <NotebookPanel
            title={t("metrics.sankey.panelTitle")}
            headerColor="var(--primary)"
            holes
            ruled
            badge={
              <span className="rounded-full border border-ink/20 bg-secondary px-2.5 py-0.5 text-[11px] font-bold">
                {t("metrics.sankey.jobsCount", { count: data.totalCandidaturas })}
              </span>
            }
          >
            <SankeyFunil
              fluxos={data.fluxosSankey}
              totalCandidaturas={data.totalCandidaturas}
              selecao={selecao}
              onSelect={setSelecao}
            />

            {selecao && (
              <div className="mt-4 rounded-xl border-[1.5px] border-ink/20 bg-[var(--nb-paper)]/80 p-3.5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold tracking-tight">
                    <span>{t("metrics.sankey.jobsInSelection", { title: selecaoTitulo })}</span>
                    <Badge variant="outline" className="text-[11px]">
                      {candidaturasFiltradas.length}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setSelecao(null)}
                  >
                    {t("metrics.sankey.closeList")}
                  </Button>
                </div>

                {candidaturasFiltradas.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t("metrics.sankey.emptySelection")}</p>
                ) : (
                  <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {candidaturasFiltradas.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenDetail(c.id)}
                        className="flex flex-col gap-1.5 rounded-xl border border-ink/20 bg-card p-3 text-left shadow-hard-xs transition-transform hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold">{c.cargo}</div>
                            <div className="truncate text-[11px] text-muted-foreground">{c.empresa}</div>
                          </div>
                          <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {getOrigemLabel(c.origem)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold">
                          {c.caminho.map((etapa, idx) => (
                            <span key={`${c.id}-${etapa}-${idx}`} className="inline-flex items-center gap-1">
                              {idx > 0 && <ArrowRight className="h-2.5 w-2.5 text-muted-foreground" />}
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5"
                                style={{
                                  background: SANKEY_NODE_META[etapa]?.soft ?? "var(--muted)",
                                  color: getStatusColor(etapa),
                                }}
                              >
                                {getNodeLabel(etapa)}
                              </span>
                            </span>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </NotebookPanel>

          {/* Histórico de transições + Desempenho por origem */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <NotebookPanel
              title={t("metrics.history.title")}
              headerColor="var(--st-triage)"
              badge={
                data.totalRetornos > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-ink/20 bg-accent px-2.5 py-0.5 text-[11px] font-bold">
                    <RotateCcw className="h-3 w-3" /> {t("metrics.history.returnsBadge", { count: data.totalRetornos })}
                  </span>
                ) : undefined
              }
            >
              {data.transicoes.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  {t("metrics.history.empty")}
                </div>
              ) : (
                <div className="space-y-3">
                  {data.transicoes.map((tr) => {
                    const share =
                      data.totalTransicoes > 0
                        ? Math.round((tr.quantidade / data.totalTransicoes) * 1000) / 10
                        : 0

                    return (
                      <div
                        key={`${tr.origem}->${tr.destino}`}
                        className="space-y-1.5 rounded-xl border border-ink/15 bg-[var(--nb-paper)]/55 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-ink/25"
                              style={{ background: getStatusColor(tr.origem) }}
                            />
                            <span>{getNodeLabel(tr.origem)}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-ink/25"
                              style={{ background: getStatusColor(tr.destino) }}
                            />
                            <span>{getNodeLabel(tr.destino)}</span>
                            {tr.ehRetorno && (
                              <span className="ml-1 inline-flex items-center gap-0.5 rounded-full border border-ink/20 bg-accent px-1.5 py-0.5 text-[10px] font-semibold">
                                <RotateCcw className="h-2.5 w-2.5" /> {t("metrics.history.returnTag")}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-extrabold">{tr.quantidade}x</span>
                            {tr.candidaturasUnicas !== tr.quantidade && (
                              <span className="text-[11px] text-muted-foreground">
                                {t("metrics.history.uniqueJobs", { count: tr.candidaturasUnicas })}
                              </span>
                            )}
                            <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                              {formatHoras(tr.tempoMedioHoras, locale)}
                            </span>
                          </div>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(share, 3)}%`,
                              background: getStatusColor(tr.destino),
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </NotebookPanel>

            <NotebookPanel
              title={t("metrics.byOrigin.title")}
              headerColor="var(--st-offer)"
            >
              <div className="space-y-3">
                {data.porOrigem.map((item) => {
                  const pctAvancou = item.total > 0 ? (item.avancaram / item.total) * 100 : 0
                  const pctDiretaEncerrada = item.total > 0 ? (item.diretasEncerradas / item.total) * 100 : 0
                  const pctAguardando = Math.max(0, 100 - pctAvancou - pctDiretaEncerrada)

                  return (
                    <div
                      key={item.origem}
                      className="space-y-2 rounded-xl border border-ink/15 bg-[var(--nb-paper)]/55 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold">{getOrigemLabel(item.origem)}</span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            {t("metrics.sankey.jobsCount", { count: item.total })}
                          </span>
                        </div>
                        <span className="text-xs font-extrabold" style={{ color: "var(--st-offer)" }}>
                          {t("metrics.byOrigin.advancedPct", { pct: formatPct(item.taxaAvanco, locale) })}
                        </span>
                      </div>

                      <div className="flex h-2.5 w-full overflow-hidden rounded-full border border-ink/15 bg-muted">
                        {pctAvancou > 0 && (
                          <div
                            style={{ width: `${pctAvancou}%`, background: "var(--st-triage)" }}
                            title={t("metrics.byOrigin.tooltipAdvanced", { count: item.avancaram })}
                          />
                        )}
                        {pctAguardando > 0 && (
                          <div
                            style={{ width: `${pctAguardando}%`, background: "var(--crayon-orange)" }}
                            title={t("metrics.byOrigin.tooltipWaiting", { count: item.total - item.avancaram - item.diretasEncerradas })}
                          />
                        )}
                        {pctDiretaEncerrada > 0 && (
                          <div
                            style={{ width: `${pctDiretaEncerrada}%`, background: "var(--st-closed)" }}
                            title={t("metrics.byOrigin.tooltipDirectClosed", { count: item.diretasEncerradas })}
                          />
                        )}
                      </div>

                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span>
                          <strong className="text-foreground">{item.avancaram}</strong> {t("metrics.byOrigin.advancedCount")}
                        </span>
                        <span>
                          <strong className="text-foreground">{item.entrevistas}</strong> {t("metrics.byOrigin.interviews", { count: item.entrevistas })}
                        </span>
                        <span>
                          <strong className="text-foreground">{item.ofertas}</strong> {t("metrics.byOrigin.offers", { count: item.ofertas })}
                        </span>
                        <span>
                          <strong style={{ color: "var(--st-closed)" }}>{item.diretasEncerradas}</strong> {t("metrics.byOrigin.directClosed", { count: item.diretasEncerradas })}
                        </span>
                      </div>
                    </div>
                  )
                })}

                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: "var(--st-triage)" }} />
                    {t("metrics.byOrigin.legendAdvanced")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: "var(--crayon-orange)" }} />
                    {t("metrics.byOrigin.legendWaiting")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: "var(--st-closed)" }} />
                    {t("metrics.byOrigin.legendDirectClosed")}
                  </span>
                </div>
              </div>
            </NotebookPanel>
          </div>
        </>
      ) : null}
    </div>
  )
}
