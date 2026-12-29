import { Link } from "react-router-dom";
import { Table, Td, Th } from "../../../components/ui/Table";
import { formatDateTime } from "../../../lib/format";
import type { PaymentPerson, PaymentRow } from "../types/payments.types";
import { IncidentBadges, PaymentStateBadge } from "./Badge";
import { fmtMoney } from "./paymentFormat";

export function PersonLink({ person }: { person: PaymentPerson | null }) {
  if (!person) return <span className="text-gray-400">–</span>;
  return (
    <Link to={`/usuarios/${person.id}`} className="font-medium text-gray-900 hover:underline">
      {person.name || person.email || `${person.id.slice(0, 8)}…`}
    </Link>
  );
}

export default function PaymentsTable(props: {
  rows: PaymentRow[];
  isLoading: boolean;
  emptyText: string;
  onOpen: (id: string) => void;
}) {
  const { rows, isLoading, emptyText, onOpen } = props;
  return (
    <Table>
      <thead>
        <tr>
          <Th>Fecha</Th>
          <Th>Pasajero</Th>
          <Th>Conductor</Th>
          <Th className="text-right">Importe</Th>
          <Th>Estado</Th>
          <Th>Incidencia</Th>
          <Th className="text-right">Acciones</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <Td colSpan={7} className="py-10 text-center text-sm text-gray-500">
              {isLoading ? "Cargando pagos…" : emptyText}
            </Td>
          </tr>
        ) : (
          rows.map((p) => (
            <tr key={p.id} className="hover:bg-panel-50">
              <Td className="whitespace-nowrap text-gray-600">{formatDateTime(p.created_at)}</Td>
              <Td>
                <PersonLink person={p.payer} />
              </Td>
              <Td>
                <PersonLink person={p.recipient} />
              </Td>
              <Td className="whitespace-nowrap text-right font-semibold tabular-nums">
                {fmtMoney(p.amount_cents, p.currency)}
              </Td>
              <Td>
                <PaymentStateBadge state={p.state} />
              </Td>
              <Td>
                <IncidentBadges incidents={p.incidents} />
              </Td>
              <Td className="text-right">
                <button
                  type="button"
                  onClick={() => onOpen(p.id)}
                  className="rounded-lg border border-panel-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-panel-50"
                >
                  Gestionar
                </button>
              </Td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  );
}
