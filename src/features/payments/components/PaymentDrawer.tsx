import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import Alert from "../../../components/ui/Alert";
import { formatDateTime } from "../../../lib/format";
import { useDismissIncident, usePaymentAction, usePaymentDetail } from "../hooks/usePayments";
import type {
  PaymentAction,
  PaymentActionResult,
  PaymentDetail,
  PaymentIncident,
} from "../types/payments.types";
import { Badge, PaymentStateBadge } from "./Badge";
import { PersonLink } from "./PaymentsTable";
import ReasonForm from "./ReasonForm";
import {
  ACTION_LABELS,
  INCIDENT_HELP,
  INCIDENT_LABELS,
  INCIDENT_STATUS_META,
  fmtMoney,
  historyLabel,
  isActiveIncident,
  stateMeta,
} from "./paymentFormat";

const DANGER: PaymentAction[] = ["release", "refund"];

/** Qué va a pasar, con importe y destinatario, antes de mover dinero. */
function describeAction(action: PaymentAction, p: PaymentDetail): string {
  const amount = fmtMoney(p.amount_cents, p.currency);
  const driverAmount = fmtMoney(p.stripe?.driver_amount_cents, p.currency);
  const payer = p.payer?.name || p.payer?.email || "el pasajero";
  const driver = p.recipient?.name || p.recipient?.email || "el conductor";
  switch (action) {
    case "sync":
      return "Copia el estado real de Stripe a la base de datos y a la reserva. No mueve dinero.";
    case "capture":
      return `Se cobrarán ${amount} a ${payer} y ${driver} recibirá ${driverAmount}.`;
    case "release":
      return `Se devolverá a ${payer} la retención de ${amount}. Ya no se podrá cobrar, y si el viaje no ha empezado se cancelará la reserva.`;
    case "refund":
      return `Se devolverán ${amount} a ${payer}. Si ${driver} ya había cobrado su parte, se le retirará. No se puede deshacer.`;
    case "transfer":
      return `Se transferirán ${driverAmount} a ${driver}.`;
    case "recovery-link":
      return `${payer} recibirá por email y push un enlace para pagar ${amount}, válido 24 horas. Si había un enlace anterior, dejará de funcionar.`;
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1 text-sm">
      <dt className="shrink-0 text-gray-500">{label}</dt>
      <dd className="text-right text-gray-900">{children}</dd>
    </div>
  );
}

function RecoveryResult({ recovery }: { recovery: NonNullable<PaymentActionResult["recovery"]> }) {
  const [copied, setCopied] = useState(false);
  const { email, push } = recovery.notified;
  const channels = [email && "email", push && "push"].filter(Boolean).join(" y ");
  return (
    <Alert variant={channels ? "info" : "error"} title="Enlace creado">
      {channels
        ? `Enviado por ${channels}.`
        : "No se ha podido avisar al pasajero. Copia el enlace y envíaselo tú."}
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(recovery.url);
          setCopied(true);
        }}
        className="mt-2 flex items-center gap-1.5 text-xs font-semibold underline"
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
        {copied ? "Copiado" : "Copiar enlace"}
      </button>
    </Alert>
  );
}

type Pending = { kind: "action"; action: PaymentAction } | { kind: "dismiss"; incident: PaymentIncident };

function PaymentContent({ payment }: { payment: PaymentDetail }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [result, setResult] = useState<PaymentActionResult | null>(null);
  const actionMutation = usePaymentAction(payment.id);
  const dismissMutation = useDismissIncident();
  const { stripe, trip, reservation } = payment;

  const outOfSync =
    stripe && payment.state && stateMeta(stripe.status).label !== stateMeta(payment.state).label;
  const active = payment.incidents.filter(isActiveIncident);
  const closed = payment.incidents.filter((i) => !isActiveIncident(i));

  const open = (next: Pending) => {
    actionMutation.reset();
    dismissMutation.reset();
    setResult(null);
    setPending(next);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <div className="text-2xl font-semibold tabular-nums">
            {fmtMoney(payment.amount_cents, payment.currency)}
          </div>
          <PaymentStateBadge state={stripe?.status ?? payment.state} />
        </div>
        <div className="mt-1 break-all font-mono text-[11px] text-gray-500">{payment.id}</div>
      </div>

      {payment.stripe_error ? (
        <Alert variant="error" title="No se pudo consultar Stripe">
          {payment.stripe_error}
        </Alert>
      ) : null}
      {outOfSync ? (
        <Alert title="Estado desactualizado">
          La base de datos dice «{stateMeta(payment.state).label}», pero en Stripe está «
          {stateMeta(stripe.status).label}». Sincroniza para corregirlo.
        </Alert>
      ) : null}

      {active.map((i) => (
        <div key={i.id} className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-red-900">{INCIDENT_LABELS[i.type]}</span>
            <Badge tone={INCIDENT_STATUS_META[i.status].tone}>{INCIDENT_STATUS_META[i.status].label}</Badge>
          </div>
          <p className="mt-1 text-red-900">{INCIDENT_HELP[i.type]}</p>
          {i.last_error ? <p className="mt-1 text-xs text-red-800">Detalle: {i.last_error}</p> : null}
          <button
            type="button"
            onClick={() => open({ kind: "dismiss", incident: i })}
            className="mt-2 text-xs font-medium text-red-900 underline"
          >
            Cerrar sin cobrar ni devolver
          </button>
        </div>
      ))}

      {result?.recovery ? <RecoveryResult recovery={result.recovery} /> : null}
      {result && !result.recovery ? (
        <Alert title="Hecho">
          {result.pending_sync
            ? "La operación se ha realizado en Stripe. Los datos se actualizarán en unos minutos."
            : "Operación realizada."}
        </Alert>
      ) : null}

      {pending?.kind === "action" ? (
        <ReasonForm
          key={pending.action}
          title={ACTION_LABELS[pending.action]}
          confirmLabel={ACTION_LABELS[pending.action]}
          danger={DANGER.includes(pending.action)}
          isPending={actionMutation.isPending}
          error={actionMutation.error?.message}
          onCancel={() => setPending(null)}
          onConfirm={(reason) =>
            actionMutation.mutate(
              { action: pending.action, reason },
              {
                onSuccess: (data) => {
                  setResult(data);
                  setPending(null);
                },
              },
            )
          }
        >
          {describeAction(pending.action, payment)}
        </ReasonForm>
      ) : pending?.kind === "dismiss" ? (
        <ReasonForm
          key={pending.incident.id}
          title="Cerrar incidencia"
          confirmLabel="Cerrar incidencia"
          danger
          isPending={dismissMutation.isPending}
          error={dismissMutation.error?.message}
          onCancel={() => setPending(null)}
          onConfirm={(reason) =>
            dismissMutation.mutate(
              { incidentId: pending.incident.id, reason },
              { onSuccess: () => setPending(null) },
            )
          }
        >
          No mueve dinero. Si había un enlace de pago enviado, dejará de funcionar.
        </ReasonForm>
      ) : payment.allowed_actions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {payment.allowed_actions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => open({ kind: "action", action })}
              className={
                action === "sync"
                  ? "rounded-lg border border-panel-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-panel-50"
                  : DANGER.includes(action)
                    ? "rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                    : "rounded-lg bg-panel-800 px-3 py-2 text-xs font-medium text-white hover:bg-panel-900"
              }
            >
              {ACTION_LABELS[action]}
            </button>
          ))}
        </div>
      ) : null}

      <Section title="Detalles">
        <dl className="divide-y divide-panel-100">
          <Row label="Pasajero">
            <PersonLink person={payment.payer} />
          </Row>
          <Row label="Conductor">
            <PersonLink person={payment.recipient} />
          </Row>
          {stripe ? (
            <>
              <Row label="Parte del conductor">
                {fmtMoney(stripe.driver_amount_cents, payment.currency)}
                <div className="text-xs text-gray-500">
                  {stripe.transferred
                    ? "Transferida"
                    : stripe.escrow
                      ? "En custodia hasta que acabe el viaje"
                      : "Pendiente de cobro"}
                </div>
              </Row>
              {stripe.amount_refunded_cents > 0 ? (
                <Row label="Reembolsado">{fmtMoney(stripe.amount_refunded_cents, payment.currency)}</Row>
              ) : null}
              {stripe.status === "requires_capture" && stripe.capture_before ? (
                <Row label="La retención caduca">{formatDateTime(stripe.capture_before)}</Row>
              ) : null}
            </>
          ) : null}
          {payment.failure_reason ? <Row label="Último motivo">{payment.failure_reason}</Row> : null}
          {trip ? (
            <Row label="Viaje">
              <Link to={`/viajes/${trip.id}`} className="font-medium hover:underline">
                {trip.origen} → {trip.destino}
              </Link>
              <div className="text-xs text-gray-500">
                {formatDateTime(trip.hora)} · {trip.status}
              </div>
            </Row>
          ) : null}
          <Row label="Reserva">
            {reservation ? (
              <>
                {{ pending: "Pendiente", completed: "Confirmada", canceled: "Cancelada" }[
                  reservation.status
                ] ?? reservation.status}
                <div className="break-all font-mono text-[11px] text-gray-500">{reservation.id}</div>
              </>
            ) : (
              <span className="text-gray-500">No encontrada</span>
            )}
          </Row>
        </dl>
        {payment.id.startsWith("pi_") ? (
          <a
            href={`https://dashboard.stripe.com/payments/${payment.id}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-panel-800 underline"
          >
            Ver en Stripe <ExternalLink size={12} />
          </a>
        ) : (
          <p className="mt-2 text-xs text-gray-500">
            El pasajero abrió el pago, pero todavía no lo ha completado.
          </p>
        )}
      </Section>

      {closed.length > 0 ? (
        <Section title="Incidencias cerradas">
          <ul className="space-y-2 text-sm">
            {closed.map((i) => (
              <li key={i.id}>
                <span className="font-medium">{INCIDENT_LABELS[i.type]}</span>{" "}
                <Badge tone={INCIDENT_STATUS_META[i.status].tone}>
                  {INCIDENT_STATUS_META[i.status].label}
                </Badge>
                <div className="text-xs text-gray-500">
                  {formatDateTime(i.resolved_at)} · {i.resolution_note ?? "–"}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title="Historial de administración">
        {payment.history.length === 0 ? (
          <p className="text-sm text-gray-500">Ningún admin ha actuado sobre este pago.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {payment.history.map((h) => (
              <li key={h.id} className="border-l-2 border-panel-200 pl-3">
                <span className="font-medium">{historyLabel(h.action)}</span>
                {h.result === "failed" ? <span className="text-red-700"> · falló</span> : null}
                {h.result === "started" ? <span className="text-amber-700"> · sin terminar</span> : null}
                <div className="text-gray-700">{h.reason}</div>
                <div className="break-words text-xs text-gray-500">
                  {h.admin?.name || h.admin?.email || "Admin"} · {formatDateTime(h.created_at)}
                  {h.detail ? ` · ${h.detail}` : ""}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

export default function PaymentDrawer({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const query = usePaymentDetail(paymentId);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Cierra con Escape y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[1100] flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Detalle del pago"
        tabIndex={-1}
        className="relative h-full w-full max-w-md overflow-y-auto bg-white p-5 shadow-xl outline-none"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Pago</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-gray-500 hover:bg-panel-100"
          >
            <X size={18} />
          </button>
        </div>
        {query.data ? (
          <PaymentContent key={paymentId} payment={query.data} />
        ) : query.isError ? (
          <Alert variant="error" title="No se pudo cargar el pago">
            {query.error.message}
          </Alert>
        ) : (
          <div className="text-sm text-gray-500">Consultando Stripe…</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
