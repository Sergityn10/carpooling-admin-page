import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RotateCw, Search } from "lucide-react";
import clsx from "clsx";
import Alert from "../components/ui/Alert";
import ModelHealthPanel from "../features/predictions/components/ModelHealthPanel";
import UpcomingPredictionsTable from "../features/predictions/components/UpcomingPredictionsTable";
import PastPredictionsTable from "../features/predictions/components/PastPredictionsTable";
import AccuracyPanel, { ACCURACY_PERIODS } from "../features/predictions/components/AccuracyPanel";
import { usePredictionModels } from "../features/predictions/hooks/usePredictionModels";
import { useUpcomingPredictions } from "../features/predictions/hooks/useUpcomingPredictions";
import { usePastPredictions } from "../features/predictions/hooks/usePastPredictions";
import { useRefreshEventPrediction } from "../features/predictions/hooks/useRefreshEventPrediction";
import type {
  Pagination,
  PredictionEventKind,
} from "../features/predictions/types/predictions.types";

type Tab = "upcoming" | "accuracy" | "past";

const TABS: { id: Tab; label: string }[] = [
  { id: "upcoming", label: "Próximos eventos" },
  { id: "accuracy", label: "Precisión" },
  { id: "past", label: "Eventos pasados" },
];

const WINDOWS = [14, 30, 60, 90, 180];
const LIMIT = 20;
const EMPTY_PAGINATION: Pagination = { page: 1, limit: LIMIT, total: 0, totalPages: 1 };

const selectCls =
  "rounded-lg border border-panel-200 bg-white px-2.5 py-2 text-xs text-gray-700 shadow-sm focus:border-panel-800 focus:outline-none";

function parseIntParam(v: string | null, fallback: number, allowed?: readonly number[]) {
  const n = parseInt(v ?? "", 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return allowed && !allowed.includes(n) ? fallback : n;
}

export default function PredictionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const state = useMemo(() => {
    const rawTab = searchParams.get("tab");
    const tab: Tab = rawTab === "accuracy" || rawTab === "past" ? rawTab : "upcoming";
    const rawKind = searchParams.get("kind");
    const kind: PredictionEventKind | "" =
      rawKind === "platform_event" || rawKind === "service_event" ? rawKind : "";
    return {
      tab,
      kind,
      q: searchParams.get("q") ?? "",
      page: parseIntParam(searchParams.get("page"), 1),
      days: parseIntParam(searchParams.get("days"), 60, WINDOWS),
      accDays: parseIntParam(searchParams.get("acc_days"), 90, ACCURACY_PERIODS),
    };
  }, [searchParams]);

  const update = (next: Partial<typeof state>) => {
    const s = { ...state, ...next };
    const params = new URLSearchParams();
    if (s.tab !== "upcoming") params.set("tab", s.tab);
    if (s.kind) params.set("kind", s.kind);
    if (s.q) params.set("q", s.q);
    if (s.days !== 60) params.set("days", String(s.days));
    if (s.accDays !== 90) params.set("acc_days", String(s.accDays));
    if (s.page > 1) params.set("page", String(s.page));
    setSearchParams(params, { replace: true });
  };

  // Búsqueda con debounce: el filtro va al servidor.
  const [search, setSearch] = useState(state.q);
  useEffect(() => setSearch(state.q), [state.q]);
  useEffect(() => {
    if (search === state.q) return;
    const t = setTimeout(() => update({ q: search, page: 1 }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filters = {
    days: state.days,
    kind: state.kind,
    q: state.q,
    page: state.page,
    limit: LIMIT,
  };

  const modelsQuery = usePredictionModels();
  const upcomingQuery = useUpcomingPredictions(filters, { enabled: state.tab === "upcoming" });
  const pastQuery = usePastPredictions(filters, { enabled: state.tab === "past" });
  const refresh = useRefreshEventPrediction();
  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const serviceOnline = modelsQuery.data?.online;

  const handleRefresh = async (eventId: string) => {
    setRefreshError(null);
    setRefreshingIds((s) => new Set(s).add(eventId));
    try {
      await refresh.mutateAsync(eventId);
    } catch (err) {
      setRefreshError(
        err instanceof Error ? err.message : "No se pudo recalcular la previsión.",
      );
    } finally {
      setRefreshingIds((s) => {
        const n = new Set(s);
        n.delete(eventId);
        return n;
      });
    }
  };

  const activeListQuery = state.tab === "past" ? pastQuery : upcomingQuery;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Predicciones de demanda</h1>
          <p className="mt-1 text-xs text-gray-500">
            Previsión de participantes de cada evento, salud del modelo y precisión
            real frente a lo ocurrido.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            modelsQuery.refetch();
            if (state.tab !== "accuracy") activeListQuery.refetch();
          }}
          disabled={modelsQuery.isFetching || activeListQuery.isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-panel-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-panel-50 disabled:opacity-50"
        >
          <RotateCw
            size={14}
            className={
              modelsQuery.isFetching || activeListQuery.isFetching ? "animate-spin" : ""
            }
          />
          Actualizar
        </button>
      </div>

      <ModelHealthPanel />

      {/* Pestañas */}
      <div className="border-b border-panel-200">
        <nav className="-mb-px flex gap-4" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={state.tab === t.id}
              onClick={() => update({ tab: t.id, page: 1 })}
              className={clsx(
                "border-b-2 px-1 pb-2 text-sm font-medium transition-colors",
                state.tab === t.id
                  ? "border-panel-800 text-gray-900"
                  : "border-transparent text-gray-500 hover:text-gray-800",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {state.tab === "accuracy" ? (
        <AccuracyPanel days={state.accDays} onDaysChange={(d) => update({ accDays: d })} />
      ) : (
        <div className="space-y-4">
          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar evento u organizador…"
                className="w-64 rounded-lg border border-panel-200 bg-white py-2 pl-8 pr-3 text-xs shadow-sm focus:border-panel-800 focus:outline-none"
              />
            </div>
            <select
              value={state.kind}
              onChange={(e) =>
                update({ kind: e.target.value as PredictionEventKind | "", page: 1 })
              }
              className={selectCls}
              aria-label="Tipo de evento"
            >
              <option value="">Todos los tipos</option>
              <option value="platform_event">Plataforma</option>
              <option value="service_event">Servicio</option>
            </select>
            <select
              value={state.days}
              onChange={(e) => update({ days: Number(e.target.value), page: 1 })}
              className={selectCls}
              aria-label="Ventana de días"
            >
              {WINDOWS.map((d) => (
                <option key={d} value={d}>
                  {state.tab === "past" ? `Últimos ${d} días` : `Próximos ${d} días`}
                </option>
              ))}
            </select>
          </div>

          {activeListQuery.isError ? (
            <Alert variant="error" title="No se pudieron cargar los eventos">
              {(activeListQuery.error as Error)?.message}
            </Alert>
          ) : null}

          {state.tab === "upcoming" ? (
            <>
              {serviceOnline === false ? (
                <Alert variant="error" title="Servicio de predicción no disponible">
                  Se muestran las últimas previsiones guardadas; las que tengan más de
                  6 horas aparecen como desactualizadas y no se pueden recalcular.
                </Alert>
              ) : null}
              {refreshError ? (
                <Alert variant="error" title="No se pudo recalcular">
                  {refreshError}
                </Alert>
              ) : null}
              <UpcomingPredictionsTable
                rows={upcomingQuery.data?.data ?? []}
                isLoading={upcomingQuery.isLoading}
                pagination={upcomingQuery.data?.pagination ?? EMPTY_PAGINATION}
                onPageChange={(page) => update({ page })}
                onRefresh={handleRefresh}
                refreshingIds={refreshingIds}
                serviceOnline={serviceOnline}
              />
            </>
          ) : (
            <PastPredictionsTable
              rows={pastQuery.data?.data ?? []}
              isLoading={pastQuery.isLoading}
              pagination={pastQuery.data?.pagination ?? EMPTY_PAGINATION}
              onPageChange={(page) => update({ page })}
            />
          )}
        </div>
      )}
    </div>
  );
}
