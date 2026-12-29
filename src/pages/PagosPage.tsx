import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RotateCw, X } from "lucide-react";
import clsx from "clsx";
import Alert from "../components/ui/Alert";
import Stat from "../components/ui/Stat";
import Paginator from "../features/predictions/components/Paginator";
import PaymentDrawer from "../features/payments/components/PaymentDrawer";
import PaymentsTable from "../features/payments/components/PaymentsTable";
import { INCIDENT_LABELS, STATE_FILTERS, fmtMoney } from "../features/payments/components/paymentFormat";
import { usePayments, usePaymentsSummary } from "../features/payments/hooks/usePayments";
import type { IncidentType, PaymentStateGroup } from "../features/payments/types/payments.types";

type Tab = "attention" | "all";

const TABS: { id: Tab; label: string }[] = [
  { id: "attention", label: "Requieren atención" },
  { id: "all", label: "Todos" },
];
const LIMIT = 20;

/** Límite de un día (YYYY-MM-DD) en la hora local del admin, como fecha ISO. */
function dayBoundary(day: string, time: string) {
  const date = new Date(`${day}T${time}`);
  return day && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined;
}
const validDay = (day: string | null) =>
  day && /^\d{4}-\d{2}-\d{2}$/.test(day) && dayBoundary(day, "00:00:00") ? day : "";

const selectCls =
  "rounded-lg border border-panel-200 bg-white px-2.5 py-2 text-xs text-gray-700 shadow-sm focus:border-panel-800 focus:outline-none";

export default function PagosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(null);

  const state = useMemo(() => {
    const type = searchParams.get("type") ?? "";
    const status = searchParams.get("state") ?? "";
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    return {
      tab: (searchParams.get("tab") === "all" ? "all" : "attention") as Tab,
      type: (type in INCIDENT_LABELS ? type : "") as IncidentType | "",
      status: (STATE_FILTERS.some((s) => s.id === status) ? status : "") as PaymentStateGroup | "",
      userId: searchParams.get("user_id") ?? "",
      from: validDay(searchParams.get("from")),
      to: validDay(searchParams.get("to")),
      page: Number.isFinite(page) && page > 0 ? page : 1,
    };
  }, [searchParams]);

  const update = (next: Partial<typeof state>) => {
    const s = { ...state, page: 1, ...next };
    const params = new URLSearchParams();
    if (s.tab !== "attention") params.set("tab", s.tab);
    if (s.type) params.set("type", s.type);
    if (s.status && s.tab === "all") params.set("state", s.status);
    if (s.userId) params.set("user_id", s.userId);
    if (s.from) params.set("from", s.from);
    if (s.to) params.set("to", s.to);
    if (s.page > 1) params.set("page", String(s.page));
    setSearchParams(params, { replace: true });
  };

  const summary = usePaymentsSummary();
  const list = usePayments({
    scope: state.tab,
    incident_type: state.type,
    state: state.tab === "all" ? state.status : "",
    user_id: state.userId || undefined,
    from: dayBoundary(state.from, "00:00:00"),
    to: dayBoundary(state.to, "23:59:59.999"),
    page: state.page,
    limit: LIMIT,
  });
  const pagination = list.data?.pagination ?? { page: state.page, limit: LIMIT, total: 0, totalPages: 1 };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Pagos</h1>
          <p className="mt-1 text-xs text-gray-500">
            Pagos de reservas, cobros fallidos y deudas pendientes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            summary.refetch();
            list.refetch();
          }}
          disabled={list.isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-panel-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 shadow-sm hover:bg-panel-50 disabled:opacity-50"
        >
          <RotateCw size={14} className={list.isFetching ? "animate-spin" : ""} />
          Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Stat label="Incidencias abiertas" value={summary.data?.open_incidents ?? "–"} />
        <Stat
          label="Pendiente de cobrar"
          value={fmtMoney(summary.data?.debt_cents)}
          hint={summary.data ? `${summary.data.debt_count} ${summary.data.debt_count === 1 ? "viaje hecho" : "viajes hechos"} sin cobrar` : undefined}
        />
        <Stat
          label="Retenciones por caducar"
          value={summary.data?.expiring_holds ?? "–"}
          hint="Con más de 5 días. Caducan a los 7."
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-panel-200">
        <div role="tablist" className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={state.tab === t.id}
              onClick={() => update({ tab: t.id })}
              className={clsx(
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
                state.tab === t.id
                  ? "border-panel-800 text-panel-900"
                  : "border-transparent text-gray-500 hover:text-gray-800",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pb-2">
          {state.userId ? (
            <button
              type="button"
              onClick={() => update({ userId: "" })}
              className="inline-flex items-center gap-1 rounded-lg bg-panel-100 px-2.5 py-2 text-xs font-medium text-gray-700"
            >
              Solo un usuario <X size={12} aria-label="Quitar filtro" />
            </button>
          ) : null}
          <label className="inline-flex items-center gap-1.5 text-xs text-gray-500">
            Desde
            <input
              type="date"
              className={selectCls}
              value={state.from}
              max={state.to || undefined}
              onChange={(e) => update({ from: e.target.value })}
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-gray-500">
            Hasta
            <input
              type="date"
              className={selectCls}
              value={state.to}
              min={state.from || undefined}
              onChange={(e) => update({ to: e.target.value })}
            />
          </label>
          {state.tab === "all" ? (
            <select
              aria-label="Estado del pago"
              className={selectCls}
              value={state.status}
              onChange={(e) => update({ status: e.target.value as PaymentStateGroup | "" })}
            >
              <option value="">Todos los estados</option>
              {STATE_FILTERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          ) : null}
          <select
            aria-label="Tipo de incidencia"
            className={selectCls}
            value={state.type}
            onChange={(e) => update({ type: e.target.value as IncidentType | "" })}
          >
            <option value="">Todas las incidencias</option>
            {Object.entries(INCIDENT_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {list.isError ? (
        <Alert variant="error" title="No se pudieron cargar los pagos">
          {list.error.message}
        </Alert>
      ) : (
        <>
          <PaymentsTable
            rows={list.data?.data ?? []}
            isLoading={list.isLoading}
            emptyText={
              state.tab === "attention"
                ? state.type || state.userId || state.from || state.to
                  ? "Ningún pago requiere atención con estos filtros."
                  : "Ningún pago requiere atención."
                : "No hay pagos con estos filtros."
            }
            onOpen={setOpenId}
          />
          <Paginator
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            disabled={list.isFetching}
            onPageChange={(page) => update({ page })}
          />
        </>
      )}
      {openId ? <PaymentDrawer paymentId={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}
