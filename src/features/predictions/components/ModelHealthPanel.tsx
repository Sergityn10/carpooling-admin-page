import { useState, type ReactNode } from "react";
import { AlertTriangle, BrainCircuit, Loader2, RefreshCw, X } from "lucide-react";
import clsx from "clsx";
import Alert from "../../../components/ui/Alert";
import { Card } from "../../../components/ui/Card";
import { usePredictionModels } from "../hooks/usePredictionModels";
import { useRetrainModel } from "../hooks/useRetrainModel";
import type { TrainResult } from "../types/predictions.types";
import {
  GBM_MIN_EVENTS,
  fmtDate,
  fmtNumber,
  fmtPct,
  fmtVersion,
  modelLabel,
} from "./predictionFormat";

const TARGET = "participants";

function ServiceStatus({ online, loading }: { online?: boolean; loading: boolean }) {
  const state = loading ? "loading" : online ? "online" : "offline";
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        state === "online" && "bg-emerald-50 text-emerald-800",
        state === "offline" && "bg-red-50 text-red-800",
        state === "loading" && "bg-panel-100 text-gray-600",
      )}
    >
      <span
        aria-hidden
        className={clsx(
          "h-2 w-2 rounded-full",
          state === "online" && "bg-emerald-600",
          state === "offline" && "bg-red-600",
          state === "loading" && "animate-pulse bg-gray-400",
        )}
      />
      {state === "online"
        ? "Servicio online"
        : state === "offline"
          ? "Servicio offline"
          : "Comprobando…"}
    </span>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-wide text-gray-500">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-semibold text-gray-900">{children}</div>
    </div>
  );
}

export default function ModelHealthPanel() {
  const modelsQuery = usePredictionModels();
  const retrain = useRetrainModel();
  const [result, setResult] = useState<
    { ok: true; data: TrainResult } | { ok: false; message: string } | null
  >(null);

  const online = modelsQuery.data?.online;
  const model = modelsQuery.data?.models?.[TARGET] ?? null;
  const championMetrics = model ? model.backtest?.[model.model_type] : undefined;
  const naiveMetrics = model?.backtest?.naive;
  const gbmEligible = model?.candidates?.includes("gbm") ?? false;
  const improvement =
    championMetrics?.wape != null && naiveMetrics?.wape
      ? 1 - championMetrics.wape / naiveMetrics.wape
      : null;

  const handleRetrain = async () => {
    if (
      !confirm(
        "¿Reentrenar ahora el modelo de participantes? Puede tardar hasta un par de minutos.",
      )
    )
      return;
    setResult(null);
    try {
      const data = await retrain.mutateAsync();
      setResult({ ok: true, data });
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : "No se pudo reentrenar el modelo.",
      });
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-panel-100 p-2 text-panel-800">
            <BrainCircuit size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">
                Modelo de participantes
              </span>
              <ServiceStatus online={online} loading={modelsQuery.isLoading} />
            </div>
            <div className="text-xs text-gray-500">
              Campeón elegido por menor WAPE en backtest temporal
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRetrain}
          disabled={retrain.isPending || online === false}
          className="inline-flex items-center gap-1.5 rounded-lg bg-panel-800 px-3 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-panel-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {retrain.isPending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <RefreshCw size={14} />
          )}
          {retrain.isPending ? "Reentrenando…" : "Reentrenar ahora"}
        </button>
      </div>

      {modelsQuery.isError ? (
        <Alert variant="error" title="No se pudo consultar el estado del modelo">
          {(modelsQuery.error as Error)?.message}
        </Alert>
      ) : online === false ? (
        <Alert variant="error" title="Servicio de predicción no disponible">
          prediction-service no responde. Las previsiones que se muestran son las
          últimas guardadas y pueden estar desactualizadas.
        </Alert>
      ) : online && !model ? (
        <Alert title="Aún no hay modelo entrenado">
          El servicio está online pero no tiene campeón para «participants». Pulsa
          «Reentrenar ahora» para entrenar el primero.
        </Alert>
      ) : model ? (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <Field label="Campeón">{modelLabel(model.model_type)}</Field>
            <Field label="Versión">
              <span title={model.version}>{fmtVersion(model.version)}</span>
            </Field>
            <Field label="Entrenado">{fmtDate(model.trained_at)}</Field>
            <Field label="Eventos usados">{fmtNumber(model.n_entities, 0)}</Field>
            <Field label="Fuente">{model.source ?? "–"}</Field>
            <Field label="WAPE backtest">
              {fmtPct(championMetrics?.wape)}{" "}
              <span className="text-xs font-normal text-gray-500">
                vs {fmtPct(naiveMetrics?.wape)} ingenuo
              </span>
            </Field>
          </div>

          {improvement !== null ? (
            <div className="text-xs text-gray-600">
              {improvement > 0 ? (
                <>
                  El campeón reduce el error un{" "}
                  <span className="font-semibold text-gray-900">{fmtPct(improvement, 0)}</span>{" "}
                  frente a la referencia ingenua (apuntados actuales).
                </>
              ) : (
                <>
                  <AlertTriangle size={12} className="mr-1 inline text-amber-600" />
                  El campeón no mejora a la referencia ingenua: revisa los datos de
                  entrenamiento.
                </>
              )}
            </div>
          ) : null}

          {!gbmEligible ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                El GBM aún no puede competir: necesita al menos {GBM_MIN_EVENTS} eventos
                con historial y hay {fmtNumber(model.n_entities, 0)}. Mientras tanto se
                usa el baseline.
              </span>
            </div>
          ) : null}
        </>
      ) : null}

      {result ? (
        <Alert
          variant={result.ok ? "info" : "error"}
          title={result.ok ? "Modelo reentrenado" : "Error al reentrenar"}
          className="relative pr-10"
        >
          <button
            type="button"
            onClick={() => setResult(null)}
            className="absolute right-3 top-3 text-gray-500 hover:text-gray-800"
            aria-label="Cerrar"
          >
            <X size={14} />
          </button>
          {result.ok ? (
            <>
              Campeón: <strong>{modelLabel(result.data.champion)}</strong> · versión{" "}
              <strong title={result.data.version}>{fmtVersion(result.data.version)}</strong> ·{" "}
              {fmtNumber(result.data.n_entities, 0)} eventos.
              {Object.keys(result.data.backtest ?? {}).length ? (
                <span className="mt-1 block text-xs text-gray-600">
                  Backtest (WAPE):{" "}
                  {Object.entries(result.data.backtest)
                    .map(([name, m]) => `${modelLabel(name)} ${fmtPct(m.wape)}`)
                    .join(" · ")}
                </span>
              ) : (
                <span className="mt-1 block text-xs text-gray-600">
                  Sin backtest: muy pocos eventos para evaluar.
                </span>
              )}
            </>
          ) : (
            result.message
          )}
        </Alert>
      ) : null}
    </Card>
  );
}
