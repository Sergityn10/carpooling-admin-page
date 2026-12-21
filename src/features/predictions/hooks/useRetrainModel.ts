import { useMutation, useQueryClient } from "@tanstack/react-query";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import { predictionKeys } from "./queryKeys";

export function useRetrainModel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await predictionsAdminApi.train()).data,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: predictionKeys.models() });
      queryClient.invalidateQueries({ queryKey: predictionKeys.upcoming() });
      queryClient.invalidateQueries({ queryKey: predictionKeys.past() });
    },
  });
}
