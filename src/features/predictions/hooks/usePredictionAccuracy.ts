import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import { predictionKeys } from "./queryKeys";

export function usePredictionAccuracy(days: number) {
  return useQuery({
    queryKey: predictionKeys.accuracy(days),
    queryFn: async () => (await predictionsAdminApi.getAccuracy(days)).data,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}
