import clsx from "clsx";
import Alert from "../../../components/ui/Alert";
import { Card, CardSubtitle, CardTitle } from "../../../components/ui/Card";
import Stat from "../../../components/ui/Stat";
import { Table, Td, Th } from "../../../components/ui/Table";
import { usePredictionAccuracy } from "../hooks/usePredictionAccuracy";
import HorizonErrorChart from "./HorizonErrorChart";
import PastPredictionsTable from "./PastPredictionsTable";
import {
  IDEAL_COVERAGE,
  fmtNumber,
  fmtPct,
  fmtVersion,
  modelLabel,
} from "./predictionFormat";

export const ACCURACY_PERIODS = [30, 90, 180] as const;

function coverageHint(coverage: number | null) {
  if (coverage === null) return "Ideal ~80 %";
  const diff = coverage - IDEAL_COVERAGE;
  if (Math.abs(diff) <= 0.1) return "Ideal ~80 %: bien calibrado";
  return diff < 0
    ? "Ideal ~80 %: el rango es demasiado estrecho"
    : "Ideal ~80 %: el rango es demasiado ancho";
}

export default function AccuracyPanel({
  days,
  onDaysChange,
}: {
  days: number;
  onDaysChange: (days: number) => void;
}) {
  const query = usePredictionAccuracy(days);
  const report = query.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-gray-500">
          Previsiones emitidas antes del inicio de eventos ya celebrados, comparadas
          con los participantes reales.
        </div>
        <div
          role="group"
          aria-label="Periodo"
          className="inline-flex rounded-lg border border-panel-200 bg-white p-0.5 shadow-sm"
        >
          {ACCURACY_PERIODS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onDaysChange(d)}
              aria-pressed={days === d}
              className={clsx(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                days === d
                  ? "bg-panel-800 text-white"
                  : "text-gray-700 hover:bg-panel-50",
              )}
            >
              {d} días
            </button>
          ))}
        </div>
      </div>

      {query.isError ? (
        <Alert variant="error" title="No se pudo calcular la precisión">
          {(query.error as Error)?.message}
        </Alert>
      ) : query.isLoading || !report ? (
        <Alert title="Cargando">Calculando la precisión…</Alert>
      ) : report.n_events === 0 ? (
        <Alert title="Aún no hay eventos terminados con predicción">
          En los últimos {days} días no ha empezado ningún evento que tuviera una
          previsión previa. Prueba con un periodo más largo.
        </Alert>
      ) : (
        <>
          <div
            className={clsx(
              "grid grid-cols-2 gap-3 md:grid-cols-4",
              query.isFetching && "opacity-60",
            )}
          >
            <Stat
              label="MAE (error medio)"
              value={fmtNumber(report.overall.mae)}
              hint={`Última previsión: ${fmtNumber(report.final.mae)} participantes`}
            />
            <Stat
              label="WAPE"
              value={fmtPct(report.overall.wape)}
              hint={`Última previsión: ${fmtPct(report.final.wape)}`}
            />
            <Stat
              label="Cobertura p10–p90"
              value={fmtPct(report.overall.coverage, 0)}
              hint={coverageHint(report.overall.coverage)}
            />
            <Stat
              label="Eventos evaluados"
              value={fmtNumber(report.n_events, 0)}
              hint={`${fmtNumber(report.n_predictions, 0)} previsiones`}
            />
          </div>

          <Card>
            <CardTitle>Error por horizonte</CardTitle>
            <CardSubtitle>
              MAE según los días que faltaban al hacer la previsión. Lo normal es que
              el error baje al acercarse el evento.
            </CardSubtitle>
            <div className="mt-3">
              <HorizonErrorChart
                data={report.by_horizon}
                overallMae={report.overall.mae}
              />
            </div>
          </Card>

          {report.by_model.length ? (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-gray-900">Por versión de modelo</div>
              <Table>
                <thead>
                  <tr>
                    <Th>Modelo</Th>
                    <Th>Versión</Th>
                    <Th className="text-right">Previsiones</Th>
                    <Th className="text-right">MAE</Th>
                    <Th className="text-right">WAPE</Th>
                    <Th className="text-right">Cobertura</Th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {report.by_model.map((m) => (
                    <tr key={`${m.model_type}@${m.model_version}`}>
                      <Td className="font-medium">{modelLabel(m.model_type)}</Td>
                      <Td className="text-gray-600">
                        <span title={m.model_version}>{fmtVersion(m.model_version)}</span>
                      </Td>
                      <Td className="text-right">{m.n}</Td>
                      <Td className="text-right">{fmtNumber(m.mae)}</Td>
                      <Td className="text-right">{fmtPct(m.wape)}</Td>
                      <Td className="text-right">{fmtPct(m.coverage, 0)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ) : null}

          <div className="space-y-2">
            <div className="text-sm font-semibold text-gray-900">
              Mayores errores (última previsión antes del inicio)
            </div>
            <PastPredictionsTable rows={report.worst} />
          </div>
        </>
      )}
    </div>
  );
}
