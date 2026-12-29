export type IncidentType =
  | "authorization_expired"
  | "capture_failed"
  | "payment_failed"
  | "charged_reservation_canceled"
  | "duplicate_payment"
  | "driver_transfer_failed";

export type IncidentStatus = "open" | "awaiting_payment" | "resolved" | "dismissed";

export type PaymentStateGroup = "pending" | "held" | "charged" | "canceled" | "refunded";

export type PaymentAction =
  | "sync"
  | "capture"
  | "release"
  | "refund"
  | "transfer"
  | "recovery-link";

export interface PaymentPerson {
  id: string;
  name: string | null;
  email: string | null;
}

export interface PaymentIncident {
  id: string;
  payment_intent_id: string;
  type: IncidentType;
  status: IncidentStatus;
  last_error: string | null;
  recovery_payment_intent_id: string | null;
  resolution_note: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  amount_cents: number;
  currency: string;
  /** Estado guardado; null si solo se conoce la incidencia. */
  state: string | null;
  failure_reason: string | null;
  id_reserva: string | null;
  id_trayecto: string | null;
  payer: PaymentPerson | null;
  recipient: PaymentPerson | null;
  created_at: string | null;
  incidents: PaymentIncident[];
}

export interface PaymentHistoryEntry {
  id: string;
  action: string;
  reason: string;
  result: "started" | "succeeded" | "failed";
  detail: string | null;
  admin: PaymentPerson | null;
  created_at: string;
}

export interface PaymentDetail extends PaymentRow {
  stripe: {
    status: string;
    amount_received_cents: number;
    amount_refunded_cents: number;
    cancellation_reason: string | null;
    last_error: string | null;
    capture_before: string | null;
    escrow: boolean;
    transferred: boolean;
    driver_amount_cents: number | null;
  } | null;
  stripe_error: string | null;
  reservation: { id: string; status: string; payment_status: string | null } | null;
  trip: {
    id: string;
    origen: string;
    destino: string;
    hora: string;
    status: string;
  } | null;
  allowed_actions: PaymentAction[];
  history: PaymentHistoryEntry[];
}

export interface PaymentListFilters {
  scope: "attention" | "all";
  user_id?: string;
  trip_id?: string;
  reservation_ids?: string[];
  state?: PaymentStateGroup | "";
  incident_type?: IncidentType | "";
  /** Fechas ISO, ambas incluidas. */
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface PaymentListResponse {
  status: string;
  data: PaymentRow[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface PaymentsSummary {
  open_incidents: number;
  by_type: Partial<Record<IncidentType, number>>;
  debt_cents: number;
  debt_count: number;
  expiring_holds: number;
  /** Solo si se pide para un usuario. */
  block?: { blocked: boolean; reason: string | null };
}

export interface PaymentActionResult {
  pending_sync?: boolean;
  recovery?: { url: string; notified: { email: boolean; push: boolean } };
}
