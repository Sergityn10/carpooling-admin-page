import type { HorizonBucket, PredictionEventKind } from "../types/predictions.types";

export const KIND_LABELS: Record<PredictionEventKind, string> = {
  platform_event: "Plataforma",
  service_event: "Servicio",
};

export const HORIZON_LABELS: Record<HorizonBucket, string> = {
  "<=1d": "≤1 d",
  "1-3d": "1–3 d",
  "3-7d": "3–7 d",
  "7-14d": "7–14 d",
  "14-30d": "14–30 d",
  ">30d": ">30 d",
};

/** Mínimo de eventos para que el GBM entre en la competición (prediction-service). */
export const GBM_MIN_EVENTS = 150;

/** Cobertura ideal del rango p10–p90. */
export const IDEAL_COVERAGE = 0.8;

const nf1 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });

export function fmtNumber(x: number | null | undefined, digits: 0 | 1 = 1) {
  if (x === null || x === undefined || !Number.isFinite(x)) return "–";
  return (digits === 0 ? nf0 : nf1).format(x);
}

export function fmtPct(x: number | null | undefined, digits: 0 | 1 = 1) {
  if (x === null || x === undefined || !Number.isFinite(x)) return "–";
  return `${fmtNumber(x * 100, digits)} %`;
}

export function fmtDays(days: number | null | undefined) {
  if (days === null || days === undefined || !Number.isFinite(days)) return "–";
  if (days < 1) return `${fmtNumber(days * 24, 0)} h`;
  return `${fmtNumber(days, days < 10 ? 1 : 0)} d`;
}

export function fmtAge(hours: number | null | undefined) {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) return "–";
  if (hours < 1) return "hace <1 h";
  if (hours < 48) return `hace ${fmtNumber(hours, 0)} h`;
  return `hace ${fmtNumber(hours / 24, 0)} d`;
}

export function fmtDate(iso: string | null | undefined) {
  if (!iso) return "–";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Las versiones del model store son marcas de tiempo (20261214T092445507972Z):
 * se muestran como fecha corta; cualquier otra cosa, tal cual.
 */
export function fmtVersion(version: string | null | undefined) {
  if (!version) return "–";
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/.exec(version);
  if (!m) return version;
  return `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}`;
}

export function modelLabel(type: string | null | undefined) {
  if (!type) return "–";
  if (type === "gbm") return "GBM";
  if (type === "baseline") return "Baseline";
  if (type === "naive") return "Ingenuo";
  return type;
}
