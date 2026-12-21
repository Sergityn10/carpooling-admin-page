import { Link } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { HttpError } from "../../../api/http";
import { Card, CardSubtitle, CardTitle } from "../../../components/ui/Card";
import { useEventPrediction } from "../hooks/useEventPrediction";
import { useRefreshEventPrediction } from "../hooks/useRefreshEventPrediction";
import PredictionRangeBar from "./PredictionRangeBar";
import { StaleBadge } from "./UpcomingPredictionsTable";
import {
  fmtDays,
  fmtNumber,
  fmtVersion,
  modelLabel,
} from "./predictionFormat";
import { formatRelative } from "../../../lib/format";

/** Tarjeta compacta con la previsión de participantes de un evento. */
export default function EventPredictionCard({ eventId }: { eventId: string }) {
  const query = useEventPrediction(eventId);
  const refresh = useRefreshEventPrediction();
  const p = query.data;

  const errorMessage = (() => {
    if (!query.isError) return null;
    const err = query.error;
    if (err instanceof HttpError && err.status === 503)
      return "Servicio de predicción no disponible y sin previsiones guardadas.";
    if (err instanceof HttpError && err.status === 404)
      return "No hay previsión para este evento.";
    return err instanceof Error ? err.message : "No se pudo cargar la previsión.";
  })();

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <CardTitle>Previsión de participantes</CardTitle>
          <CardSubtitle>
            Calculada por el modelo ·{" "}
            <Link to="/predicciones" className="hover:underline">
              ver todas
            </Link>
          </CardSubtitle>
        </div>
        <button
          type="button"
          onClick={() => refresh.mutate(eventId)}
          disabled={refresh.isPending}
          className="inline-flex items-center gap-1 rounded-lg border border-panel-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-panel-50 disabled:opacity-50"
        >
          {refresh.isPending ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <RefreshCw size={12} />
          )}
          Recalcular
        </button>
      </div>

      <div className="mt-3">
        {query.isLoading ? (
          <div className="text-xs text-gray-500">Cargando previsión…</div>
        ) : errorMessage ? (
          <div className="text-xs text-gray-600">{errorMessage}</div>
        ) : p ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-2xl font-semibold tabular-nums text-gray-900">
                ~{fmtNumber(p.value, 0)}
              </span>
              <span className="text-xs text-gray-500">
                participantes previstos (rango {fmtNumber(p.p10, 0)}–{fmtNumber(p.p90, 0)})
              </span>
              {p.stale ? <StaleBadge /> : null}
            </div>
            <PredictionRangeBar current={p.current} value={p.value} p10={p.p10} p90={p.p90} />
            <div className="text-[11px] text-gray-500">
              {modelLabel(p.model_type)} {fmtVersion(p.model_version)} · horizonte{" "}
              {fmtDays(p.horizon_days)} · generada {formatRelative(p.generated_at)}
            </div>
          </div>
        ) : null}

        {refresh.isError ? (
          <div className="mt-2 text-xs text-red-700">
            {(refresh.error as Error)?.message ?? "No se pudo recalcular."}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
