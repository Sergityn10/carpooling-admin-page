import { http } from "../../../api/http";
import type {
  PaymentAction,
  PaymentActionResult,
  PaymentDetail,
  PaymentListFilters,
  PaymentListResponse,
  PaymentsSummary,
} from "../types/payments.types";

const BASE = "/api/admin/payments";

// Una acción encadena varias llamadas a Stripe y, en los recobros, email y push.
const ACTION_TIMEOUT_MS = 45_000;

const post = <T>(path: string, body: unknown) =>
  http<T>("users", path, {
    method: "POST",
    body: JSON.stringify(body),
    timeoutMs: ACTION_TIMEOUT_MS,
  });

export const paymentsAdminApi = {
  list: ({ reservation_ids, ...filters }: PaymentListFilters) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") qs.set(key, String(value));
    }
    if (reservation_ids?.length) qs.set("reservation_ids", reservation_ids.join(","));
    return http<PaymentListResponse>("users", `${BASE}?${qs.toString()}`);
  },

  summary: (userId?: string) =>
    http<{ status: string; data: PaymentsSummary }>(
      "users",
      `${BASE}/summary${userId ? `?user_id=${encodeURIComponent(userId)}` : ""}`,
    ),

  detail: (id: string) =>
    http<{ status: string; data: PaymentDetail }>(
      "users",
      `${BASE}/${encodeURIComponent(id)}`,
    ),

  act: (id: string, action: PaymentAction, reason: string) =>
    post<{ status: string; data: PaymentActionResult }>(
      `${BASE}/${encodeURIComponent(id)}/${action}`,
      { reason },
    ),

  dismissIncident: (incidentId: string, reason: string) =>
    post<{ status: string }>(
      `/api/admin/payment-incidents/${encodeURIComponent(incidentId)}/dismiss`,
      { reason },
    ),

  setBlock: (userId: string, blocked: boolean, reason: string) =>
    http<{ status: string }>(
      "users",
      `/api/admin/users/${encodeURIComponent(userId)}/payment-block`,
      { method: "PATCH", body: JSON.stringify({ blocked, reason }) },
    ),
};
