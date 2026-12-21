import { CheckCircle2, XCircle } from "lucide-react";
import { Table, Td, Th } from "../../../components/ui/Table";
import type { Pagination, PastPredictionRow } from "../types/predictions.types";
import Paginator from "./Paginator";
import { EventNameCell } from "./UpcomingPredictionsTable";
import {
  KIND_LABELS,
  fmtDate,
  fmtDays,
  fmtNumber,
  fmtVersion,
  modelLabel,
} from "./predictionFormat";

interface PastPredictionsTableProps {
  rows: PastPredictionRow[];
  isLoading?: boolean;
  pagination?: Pagination;
  onPageChange?: (page: number) => void;
  emptyMessage?: string;
}

export function InRangeBadge({ inRange }: { inRange: boolean }) {
  return inRange ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-emerald-700">
      <CheckCircle2 size={14} />
      Dentro del rango
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-red-700">
      <XCircle size={14} />
      Fuera del rango
    </span>
  );
}

const COLS = 8;

export default function PastPredictionsTable({
  rows,
  isLoading = false,
  pagination,
  onPageChange,
  emptyMessage = "Aún no hay eventos terminados con predicción",
}: PastPredictionsTableProps) {
  return (
    <div className="space-y-3">
      <Table>
        <thead>
          <tr>
            <Th>Evento</Th>
            <Th>Fecha</Th>
            <Th className="text-right">Real</Th>
            <Th className="text-right">Previsto</Th>
            <Th className="text-right">Error</Th>
            <Th>Rango p10–p90</Th>
            <Th className="text-right">Horizonte</Th>
            <Th>Modelo</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading && rows.length === 0 ? (
            <tr>
              <Td colSpan={COLS} className="py-12 text-center text-gray-500">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-panel-800 border-t-transparent" />
                  <span className="text-xs">Cargando eventos…</span>
                </div>
              </Td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <Td colSpan={COLS} className="py-12 text-center">
                <div className="text-sm font-medium text-gray-700">{emptyMessage}</div>
                <div className="mt-1 text-xs text-gray-400">
                  La precisión se mide cuando un evento con previsión ya ha empezado.
                </div>
              </Td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.event_id} className="hover:bg-panel-50">
                <Td>
                  <EventNameCell eventId={row.event_id} name={row.name} kind={row.kind} />
                  <div className="text-[11px] text-gray-500">
                    {KIND_LABELS[row.kind]}
                    {row.organizer ? ` · ${row.organizer.name}` : ""}
                  </div>
                </Td>
                <Td className="whitespace-nowrap text-gray-700">{fmtDate(row.start_at)}</Td>
                <Td className="text-right font-semibold tabular-nums text-gray-900">
                  {fmtNumber(row.actual, 0)}
                </Td>
                <Td className="text-right tabular-nums text-gray-700">
                  {fmtNumber(row.predicted, 0)}
                </Td>
                <Td className="text-right tabular-nums text-gray-900">
                  {fmtNumber(row.abs_error, 1)}
                </Td>
                <Td>
                  <div className="text-xs tabular-nums text-gray-600">
                    {fmtNumber(row.p10, 0)}–{fmtNumber(row.p90, 0)}
                  </div>
                  <InRangeBadge inRange={row.in_range} />
                </Td>
                <Td className="whitespace-nowrap text-right tabular-nums text-gray-600">
                  {fmtDays(row.horizon_days)}
                </Td>
                <Td className="whitespace-nowrap text-xs text-gray-600">
                  <span className="font-medium text-gray-800">{modelLabel(row.model_type)}</span>{" "}
                  <span title={row.model_version}>{fmtVersion(row.model_version)}</span>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      {pagination && onPageChange ? (
        <Paginator
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          disabled={isLoading}
          onPageChange={onPageChange}
        />
      ) : null}
    </div>
  );
}
