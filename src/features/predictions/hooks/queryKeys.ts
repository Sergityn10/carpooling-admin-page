import type { PredictionListFilters } from "../types/predictions.types";

export const predictionKeys = {
  all: ["predictions"] as const,
  models: () => ["predictions", "models"] as const,
  upcoming: (f?: PredictionListFilters) =>
    f ? (["predictions", "upcoming", f] as const) : (["predictions", "upcoming"] as const),
  past: (f?: PredictionListFilters) =>
    f ? (["predictions", "past", f] as const) : (["predictions", "past"] as const),
  accuracy: (days?: number) =>
    days ? (["predictions", "accuracy", days] as const) : (["predictions", "accuracy"] as const),
  event: (eventId: string) => ["event-prediction", eventId] as const,
};
