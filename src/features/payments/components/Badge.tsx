import type { ReactNode } from "react";
import clsx from "clsx";
import type { PaymentIncident } from "../types/payments.types";
import { INCIDENT_LABELS, INCIDENT_STATUS_META, TONE_CLASS, isActiveIncident, stateMeta } from "./paymentFormat";

const base = "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold";

export function Badge(props: { tone: keyof typeof TONE_CLASS; children: ReactNode; title?: string }) {
  return (
    <span className={clsx(base, TONE_CLASS[props.tone])} title={props.title}>
      {props.children}
    </span>
  );
}

export function PaymentStateBadge({ state }: { state?: string | null }) {
  const { label, tone } = stateMeta(state);
  return <Badge tone={tone}>{label}</Badge>;
}

/** Incidencias activas de un pago. */
export function IncidentBadges({ incidents }: { incidents: PaymentIncident[] }) {
  const active = incidents.filter(isActiveIncident);
  if (active.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {active.map((i) => (
        <Badge key={i.id} tone={INCIDENT_STATUS_META[i.status].tone} title={i.last_error ?? undefined}>
          {INCIDENT_LABELS[i.type]}
          {i.status === "awaiting_payment" ? " · enlace enviado" : ""}
        </Badge>
      ))}
    </span>
  );
}
