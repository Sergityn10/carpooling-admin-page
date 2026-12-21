import { useQuery } from "@tanstack/react-query";
import { HttpError } from "../../../api/http";
import { predictionsAdminApi } from "../services/predictionsAdminApi";
import { predictionKeys } from "./queryKeys";

/** Predicción de un evento vía GET /api/events/:id/prediction (con caché en backend). */
export function useEventPrediction(eventId: string | undefined) {
  return useQuery({
    queryKey: predictionKeys.event(eventId ?? ""),
    queryFn: async () => (await predictionsAdminApi.getEventPrediction(eventId!)).data,
    enabled: Boolean(eventId),
    staleTime: 5 * 60_000,
    // 503 = servicio caído y sin histórico: no tiene sentido reintentar en bucle.
    retry: (count, err) =>
      !(err instanceof HttpError && [403, 404, 503].includes(err.status)) && count < 2,
  });
}
