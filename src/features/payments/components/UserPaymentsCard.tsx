import { useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../../components/ui/Alert";
import { Card, CardSubtitle, CardTitle } from "../../../components/ui/Card";
import { usePayments, usePaymentsSummary, useSetPaymentBlock } from "../hooks/usePayments";
import PaymentDrawer from "./PaymentDrawer";
import PaymentsTable from "./PaymentsTable";
import ReasonForm from "./ReasonForm";
import { fmtMoney } from "./paymentFormat";

/** Pagos de un usuario (como pasajero y conductor), deuda y bloqueo. */
export default function UserPaymentsCard({ userId }: { userId: string }) {
  const summary = usePaymentsSummary(userId);
  const list = usePayments({ scope: "all", user_id: userId, limit: 10 });
  const block = useSetPaymentBlock(userId);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const blocked = summary.data?.block?.blocked ?? false;
  const debt = summary.data?.debt_cents ?? 0;
  const total = list.data?.pagination.total ?? 0;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Pagos de reservas</CardTitle>
          <CardSubtitle>Como pasajero y como conductor</CardSubtitle>
        </div>
        {summary.data && !confirming ? (
          <button
            type="button"
            onClick={() => {
              block.reset();
              setConfirming(true);
            }}
            className="rounded-lg border border-panel-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-panel-50"
          >
            {blocked ? "Desbloquear pagos" : "Bloquear pagos"}
          </button>
        ) : null}
      </div>

      <div className="mt-3 space-y-3">
        {debt > 0 ? (
          <Alert variant="error" title={`Debe ${fmtMoney(debt)}`}>
            {summary.data?.debt_count === 1
              ? "Un viaje realizado sin cobrar."
              : `${summary.data?.debt_count} viajes realizados sin cobrar.`}
          </Alert>
        ) : null}
        {blocked ? (
          <Alert title="Pagos bloqueados">
            No puede hacer reservas de pago. Motivo: {summary.data?.block?.reason ?? "no indicado"}
          </Alert>
        ) : null}
        {confirming ? (
          <ReasonForm
            title={blocked ? "Desbloquear pagos" : "Bloquear pagos"}
            confirmLabel={blocked ? "Desbloquear" : "Bloquear"}
            danger={!blocked}
            isPending={block.isPending}
            error={block.error?.message}
            onCancel={() => setConfirming(false)}
            onConfirm={(reason) =>
              block.mutate({ blocked: !blocked, reason }, { onSuccess: () => setConfirming(false) })
            }
          >
            {blocked
              ? "Podrá volver a hacer reservas de pago."
              : "No podrá hacer reservas de pago nuevas. Sí podrá pagar sus deudas con el enlace que le envíes."}
          </ReasonForm>
        ) : null}
        {list.isError || summary.isError ? (
          <Alert variant="error">No se pudieron cargar los pagos.</Alert>
        ) : (
          <PaymentsTable
            rows={list.data?.data ?? []}
            isLoading={list.isLoading}
            emptyText="Este usuario no tiene pagos de reservas."
            onOpen={setOpenId}
          />
        )}
        {total > 10 ? (
          <Link className="text-sm underline" to={`/pagos?tab=all&user_id=${userId}`}>
            Ver los {total} pagos
          </Link>
        ) : null}
      </div>
      {openId ? <PaymentDrawer paymentId={openId} onClose={() => setOpenId(null)} /> : null}
    </Card>
  );
}
