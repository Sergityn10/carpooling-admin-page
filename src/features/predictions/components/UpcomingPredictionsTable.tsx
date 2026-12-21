import { Link } from "react-router-dom";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { Table, Td, Th } from "../../../components/ui/Table";
import type { Pagination, UpcomingPredictionRow } from "../types/predictions.types";
import Paginator from "./Paginator";
import PredictionRangeBar from "./PredictionRangeBar";
import {
  KIND_LABELS,
  fmtAge,
  fmtDate,
  fmtDays,
  fmtNumber,
  fmtVersion,
  modelLabel,
} from "./predictionFormat";

interface UpcomingPredictionsTableProps {
  rows: UpcomingPredictionRow[];
  isLoading: boolean;
  pagination: Pagination;
  onPageChange: (page: number) => void;
  onRefresh: (eventId: string) => void;
  refreshingIds: Set<string>;
  serviceOnline: boolean | undefined;
}

export function StaleBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
      title="La previsión es más antigua de lo normal: el refresco automático no ha podido actualizarla."
    >
      <AlertTriangle size={11} />
      Previsión desactualizada
    </span>
  );
}

export function EventNameCell(props: {
  eventId: string;
  name: string;
  kind: UpcomingPredictionRow["kind"];
}) {
  // El detalle /eventos/:id solo existe para eventos de plataforma.
  return props.kind === "platform_event" ? (
    <Link
      to={`/eventos/${props.eventId}`}
      className="font-medium text-gray-900 hover:text-panel-800 hover:underline"
      onClick={(e) => e.stopPropagation()}
    >
      {props.name || "(sin nombre)"}
    </Link>
  ) : (
    <span className="font-medium text-gray-900">{props.name || "(sin nombre)"}</span>
  );
}

const COLS = 10;

export default function UpcomingPredictionsTable({
  rows,
  isLoading,
  pagination,
  onPageChange,
  onRefresh,
  refreshingIds,
  serviceOnline,
}: UpcomingPredictionsTableProps) {
  return (
    <div className="space-y-3">
      <Table>
        <thead>
          <tr>
            <Th>Evento</Th>
            <Th>Tipo</Th>
            <Th>Organizador</Th>
            <Th>Fecha</Th>
            <Th className="text-right">Faltan</Th>
            <Th className="text-right">Apuntados</Th>
            <Th className="text-right">Previsión</Th>
            <Th className="w-56">Rango p10–p90</Th>
            <Th>Modelo</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading && rows.length === 0 ? (
            <tr>
              <Td colSpan={COLS} className="py-12 text-center text-gray-500">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-panel-800 border-t-transparent" />
                  <span className="text-xs">Cargando previsiones…</span>
                </div>
              </Td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <Td colSpan={COLS} className="py-12 text-center">
                <div className="text-sm font-medium text-gray-700">
                  No hay eventos próximos en este periodo
                </div>
                <div className="mt-1 text-xs text-gray-400">
                  Prueba a ampliar la ventana de días o a cambiar los filtros.
                </div>
              </Td>
            </tr>
          ) : (
            rows.map((row) => {
              const p = row.prediction;
              const refreshing = refreshingIds.has(row.event_id);
              return (
                <tr key={row.event_id} className="align-top hover:bg-panel-50">
                  <Td>
                    <EventNameCell eventId={row.event_id} name={row.name} kind={row.kind} />
                  </Td>
                  <Td>
                    <span className="rounded-full bg-panel-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                      {KIND_LABELS[row.kind]}
                    </span>
                  </Td>
                  <Td className="text-gray-700">{row.organizer?.name ?? "–"}</Td>
                  <Td className="whitespace-nowrap text-gray-700">{fmtDate(row.start_at)}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums text-gray-700">
                    {fmtDays(row.days_until)}
                  </Td>
                  <Td className="text-right font-semibold tabular-nums text-gray-900">
                    {fmtNumber(row.current, 0)}
                  </Td>
                  <Td className="text-right">
                    {p ? (
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-semibold tabular-nums text-gray-900">
                          ~{fmtNumber(p.value, 0)}
                        </span>
                        {p.stale ? <StaleBadge /> : null}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Sin previsión</span>
                    )}
                  </Td>
                  <Td>
                    {p ? (
                      <PredictionRangeBar
                        current={row.current}
                        value={p.value}
                        p10={p.p10}
                        p90={p.p90}
                      />
                    ) : (
                      <span className="text-xs text-gray-400">–</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-gray-600">
                    {p ? (
                      <>
                        <div className="font-medium text-gray-800">
                          {modelLabel(p.model_type)}{" "}
                          <span className="font-normal text-gray-500" title={p.model_version}>
                            {fmtVersion(p.model_version)}
                          </span>
                        </div>
                        <div title={p.generated_at}>{fmtAge(row.age_hours)}</div>
                      </>
                    ) : (
                      "–"
                    )}
                  </Td>
                  <Td className="text-right">
                    <button
                      type="button"
                      onClick={() => onRefresh(row.event_id)}
                      disabled={refreshing || serviceOnline === false}
                      title={
                        serviceOnline === false
                          ? "Servicio de predicción no disponible"
                          : "Pedir una previsión nueva"
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-panel-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-panel-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {refreshing ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <RefreshCw size={12} />
                      )}
                      Recalcular
                    </button>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>

      <Paginator
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        disabled={isLoading}
        onPageChange={onPageChange}
      />
    </div>
  );
}
