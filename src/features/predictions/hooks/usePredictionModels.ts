import { useQuery } from "@tanstack/react-query";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import { predictionKeys } from "./queryKeys";

export function usePredictionModels() {
  return useQuery({
    queryKey: predictionKeys.models(),
    queryFn: async () => (await predictionsAdminApi.getModels()).data,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}
