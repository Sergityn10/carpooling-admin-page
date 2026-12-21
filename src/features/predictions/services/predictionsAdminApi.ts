import { http } from "../../../api/http";
import type {
  AccuracyReport,
  EventPrediction,
  ModelsResponse,
  PastPredictionRow,
  PredictionListFilters,
  PredictionListResponse,
  TrainResult,
  UpcomingPredictionRow,
} from "../types/predictions.types";

const BASE = "/api/admin/predictions";

// Reentrenar hace backtest de todos los candidatos: el backend espera hasta 120 s.
const TRAIN_TIMEOUT_MS = 130_000;

function listQuery(scope: "upcoming" | "past", f: PredictionListFilters) {
  const qs = new URLSearchParams({ scope });
  if (f.days) qs.set("days", String(f.days));
  if (f.kind) qs.set("kind", f.kind);
  if (f.q?.trim()) qs.set("q", f.q.trim());
  if (f.page) qs.set("page", String(f.page));
  if (f.limit) qs.set("limit", String(f.limit));
  return `${BASE}/events?${qs.toString()}`;
}

export const predictionsAdminApi = {
  /** Estado de prediction-service y campeón de cada objetivo. */
  getModels: () =>
    http<{ status: string; data: ModelsResponse }>("users", `${BASE}/models`),

  /** Eventos próximos con su última predicción. */
  listUpcoming: (filters: PredictionListFilters) =>
    http<PredictionListResponse<UpcomingPredictionRow>>(
      "users",
      listQuery("upcoming", filters),
    ),

  /** Eventos celebrados: real frente a la última previsión antes del inicio. */
  listPast: (filters: PredictionListFilters) =>
    http<PredictionListResponse<PastPredictionRow>>(
      "users",
      listQuery("past", filters),
    ),

  /** Precisión real (MAE, WAPE, cobertura, por horizonte y por modelo). */
  getAccuracy: (days: number) =>
    http<{ status: string; data: AccuracyReport }>(
      "users",
      `${BASE}/accuracy?days=${encodeURIComponent(String(days))}`,
    ),

  /** Reentrena el modelo de participantes. */
  train: () =>
    http<{ status: string; data: TrainResult }>("users", `${BASE}/train`, {
      method: "POST",
      timeoutMs: TRAIN_TIMEOUT_MS,
    }),

  /** Fuerza una predicción nueva de un evento. */
  refreshEvent: (eventId: string) =>
    http<{ status: string; data: EventPrediction }>(
      "users",
      `${BASE}/events/${encodeURIComponent(eventId)}/refresh`,
      { method: "POST" },
    ),

  /** Predicción de un evento (endpoint público para organizador/admin, con caché). */
  getEventPrediction: (eventId: string) =>
    http<{ status: string; data: EventPrediction }>(
      "users",
      `/api/events/${encodeURIComponent(eventId)}/prediction`,
    ),
};
