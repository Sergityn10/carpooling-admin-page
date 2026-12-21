import { useMutation, useQueryClient } from "@tanstack/react-query";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import type {
  EventPrediction,
  PredictionListResponse,
  UpcomingPredictionRow,
} from "../types/predictions.types";
import { predictionKeys } from "./queryKeys";

export function useRefreshEventPrediction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) =>
      (await predictionsAdminApi.refreshEvent(eventId)).data,
    onSuccess: (prediction: EventPrediction, eventId) => {
      // Actualiza solo la fila de ese evento en los listados en caché.
      queryClient.setQueriesData<PredictionListResponse<UpcomingPredictionRow>>(
        { queryKey: predictionKeys.upcoming() },
        (old) =>
          old?.data
            ? {
                ...old,
                data: old.data.map((row) =>
                  row.event_id === eventId
                    ? { ...row, prediction, current: prediction.current, age_hours: 0 }
                    : row,
                ),
              }
            : old,
      );
      queryClient.setQueryData(predictionKeys.event(eventId), prediction);
    },
  });
}
