import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import type { PredictionListFilters } from "../types/predictions.types";
import { predictionKeys } from "./queryKeys";

export function useUpcomingPredictions(filters: PredictionListFilters, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: predictionKeys.upcoming(filters),
    queryFn: () => predictionsAdminApi.listUpcoming(filters),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 30_000,
  });
}
