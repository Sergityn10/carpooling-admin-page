export type PredictionEventKind = "platform_event" | "service_event";

export interface PredictionOrganizer {
  type: "enterprise" | "company";
  id: string;
  name: string;
}

/** DTO de una predicción (igual que GET /api/events/:id/prediction). */
export interface EventPrediction {
  target: string;
  event_id: string;
  event_kind: PredictionEventKind;
  value: number;
  p10: number;
  p90: number;
  raw_value: number;
  current: number;
  horizon_days: number;
  model_type: string;
  model_version: string;
  generated_at: string;
  stale: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UpcomingPredictionRow {
  event_id: string;
  kind: PredictionEventKind;
  name: string;
  organizer: PredictionOrganizer | null;
  start_at: string;
  days_until: number;
  current: number;
  prediction: EventPrediction | null;
  age_hours: number | null;
}

export interface PastPredictionRow {
  event_id: string;
  kind: PredictionEventKind;
  name: string;
  organizer: PredictionOrganizer | null;
  start_at: string;
  actual: number;
  predicted: number;
  p10: number;
  p90: number;
  abs_error: number;
  in_range: boolean;
  horizon_days: number;
  model_type: string;
  model_version: string;
  generated_at?: string;
}

export interface PredictionListResponse<Row> {
  status: string;
  scope: "upcoming" | "past";
  data: Row[];
  pagination: Pagination;
}

export interface PredictionListFilters {
  days?: number;
  kind?: PredictionEventKind | "";
  q?: string;
  page?: number;
  limit?: number;
}

// ─── Modelos ───

export interface BacktestMetrics {
  mae: number | null;
  wape: number | null;
  n: number;
  by_horizon?: Record<string, { mae: number | null; wape: number | null; n: number }>;
}

export interface ModelInfo {
  version: string;
  model_type: string;
  trained_at: string;
  n_entities: number;
  candidates: string[];
  backtest: Record<string, BacktestMetrics>;
  source: string;
}

export interface ModelsResponse {
  online: boolean;
  /** Por objetivo (p. ej. "participants"); null si aún no hay modelo. */
  models: Record<string, ModelInfo | null> | null;
}

export interface TrainResult {
  target: string;
  champion: string;
  version: string;
  trained_at: string;
  n_entities: number;
  n_rows: number;
  source: string;
  candidates: string[];
  backtest: Record<string, BacktestMetrics>;
}

// ─── Precisión ───

export interface AccuracyMetrics {
  n: number;
  mae: number | null;
  wape: number | null;
  coverage: number | null;
  bias: number | null;
}

export type HorizonBucket = "<=1d" | "1-3d" | "3-7d" | "7-14d" | "14-30d" | ">30d";

export interface HorizonAccuracy extends AccuracyMetrics {
  bucket: HorizonBucket;
}

export interface ModelAccuracy extends AccuracyMetrics {
  model_type: string;
  model_version: string;
}

export interface AccuracyReport {
  days: number;
  from: string;
  to: string;
  n_events: number;
  n_predictions: number;
  overall: AccuracyMetrics;
  final: AccuracyMetrics;
  by_horizon: HorizonAccuracy[];
  by_model: ModelAccuracy[];
  worst: PastPredictionRow[];
}
