import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paymentsAdminApi } from "../services/paymentsAdminApi";
import type { PaymentAction, PaymentListFilters } from "../types/payments.types";

export const paymentKeys = {
  all: ["payments"] as const,
  list: (f: PaymentListFilters) => ["payments", "list", f] as const,
  summary: (userId?: string) => ["payments", "summary", userId ?? "global"] as const,
  detail: (id: string) => ["payments", "detail", id] as const,
};

export function usePayments(filters: PaymentListFilters, { enabled = true } = {}) {
  return useQuery({
    queryKey: paymentKeys.list(filters),
    queryFn: () => paymentsAdminApi.list(filters),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 15_000,
  });
}

export function usePaymentsSummary(userId?: string) {
  return useQuery({
    queryKey: paymentKeys.summary(userId),
    queryFn: async () => (await paymentsAdminApi.summary(userId)).data,
    staleTime: 15_000,
  });
}

export function usePaymentDetail(id: string) {
  return useQuery({
    queryKey: paymentKeys.detail(id),
    queryFn: async () => (await paymentsAdminApi.detail(id)).data,
    // Muestra el estado real de Stripe: no se reutiliza uno antiguo.
    staleTime: 0,
  });
}

/** Tras cualquier cambio (o intento fallido) se recargan pagos y reservas. */
function useRefreshPayments() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: paymentKeys.all });
    queryClient.invalidateQueries({ queryKey: ["reservas-trayecto"] });
  };
}

export function usePaymentAction(id: string) {
  const refresh = useRefreshPayments();
  return useMutation({
    mutationFn: async (v: { action: PaymentAction; reason: string }) =>
      (await paymentsAdminApi.act(id, v.action, v.reason)).data,
    onSettled: refresh,
  });
}

export function useDismissIncident() {
  const refresh = useRefreshPayments();
  return useMutation({
    mutationFn: (v: { incidentId: string; reason: string }) =>
      paymentsAdminApi.dismissIncident(v.incidentId, v.reason),
    onSettled: refresh,
  });
}

export function useSetPaymentBlock(userId: string) {
  const refresh = useRefreshPayments();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { blocked: boolean; reason: string }) =>
      paymentsAdminApi.setBlock(userId, v.blocked, v.reason),
    onSettled: () => {
      refresh();
      queryClient.invalidateQueries({ queryKey: ["wallet-config", userId] });
    },
  });
}
