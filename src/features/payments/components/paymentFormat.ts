import type { IncidentStatus, IncidentType, PaymentAction, PaymentIncident } from "../types/payments.types";

export function fmtMoney(cents?: number | null, currency = "eur") {
  if (cents === null || cents === undefined) return "–";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

type Tone = "green" | "amber" | "red" | "gray" | "blue";

export const TONE_CLASS: Record<Tone, string> = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  gray: "bg-gray-100 text-gray-700",
  blue: "bg-blue-100 text-blue-800",
};

/** Estados de Stripe / payment_intents y de reservas.stripe_payment_intent_status. */
const STATE_META: Record<string, { label: string; tone: Tone }> = {
  requires_capture: { label: "Retenido", tone: "blue" },
  checkout_completed: { label: "Retenido", tone: "blue" },
  authorized: { label: "Retenido", tone: "blue" },
  succeeded: { label: "Cobrado", tone: "green" },
  captured: { label: "Cobrado", tone: "green" },
  canceled: { label: "Cancelado, sin cobrar", tone: "red" },
  refunded: { label: "Reembolsado", tone: "gray" },
  processing: { label: "Procesando", tone: "amber" },
};

export function stateMeta(state?: string | null) {
  if (!state) return { label: "Sin datos", tone: "gray" as Tone };
  return STATE_META[state] ?? { label: "Sin pagar", tone: "amber" as Tone };
}

export const STATE_FILTERS = [
  { id: "pending", label: "Sin pagar" },
  { id: "held", label: "Retenido" },
  { id: "charged", label: "Cobrado" },
  { id: "canceled", label: "Cancelado, sin cobrar" },
  { id: "refunded", label: "Reembolsado" },
] as const;

export const INCIDENT_LABELS: Record<IncidentType, string> = {
  authorization_expired: "Viaje hecho sin cobrar",
  capture_failed: "Falló el cobro",
  payment_failed: "Tarjeta rechazada",
  charged_reservation_canceled: "Pago de una reserva cancelada",
  duplicate_payment: "Pago duplicado",
  driver_transfer_failed: "Conductor sin cobrar",
};

export const INCIDENT_HELP: Record<IncidentType, string> = {
  authorization_expired:
    "El viaje se realizó, pero la retención caducó o se anuló. Envía al pasajero un enlace de pago nuevo.",
  capture_failed: "No se pudo cobrar la retención. Vuelve a intentarlo antes de que caduque.",
  payment_failed: "El pasajero puede reintentarlo. Si no paga, la reserva se cancelará sola.",
  charged_reservation_canceled: "Hay dinero de una reserva cancelada. Libera la retención o reembolsa.",
  duplicate_payment: "La reserva ya tenía otro pago activo. Devuelve este.",
  driver_transfer_failed: "El pasajero pagó, pero el dinero no ha llegado al conductor.",
};

export const INCIDENT_STATUS_META: Record<IncidentStatus, { label: string; tone: Tone }> = {
  open: { label: "Abierta", tone: "red" },
  awaiting_payment: { label: "Enlace enviado", tone: "amber" },
  resolved: { label: "Resuelta", tone: "green" },
  dismissed: { label: "Cerrada por un admin", tone: "gray" },
};

export const isActiveIncident = (i: PaymentIncident) =>
  i.status === "open" || i.status === "awaiting_payment";

export const ACTION_LABELS: Record<PaymentAction, string> = {
  sync: "Sincronizar con Stripe",
  capture: "Cobrar ahora",
  release: "Liberar retención",
  refund: "Reembolsar",
  transfer: "Transferir al conductor",
  "recovery-link": "Enviar enlace de pago",
};

const HISTORY_LABELS: Record<string, string> = {
  ...ACTION_LABELS,
  dismiss: "Cerrar incidencia",
  block: "Bloquear pagos",
  unblock: "Desbloquear pagos",
};
export const historyLabel = (action: string) => HISTORY_LABELS[action] ?? action;
