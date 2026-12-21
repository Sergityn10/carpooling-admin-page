import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import type { PredictionListFilters } from "../types/predictions.types";
import { predictionKeys } from "./queryKeys";

export function usePastPredictions(filters: PredictionListFilters, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: predictionKeys.past(filters),
    queryFn: () => predictionsAdminApi.listPast(filters),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 60_000,
  });
}
