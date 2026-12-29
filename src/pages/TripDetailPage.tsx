import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { RecorridoPunto, ReservaStatus } from "../api/types";
import SpatialReviewPanel from "../components/spatial/SpatialReviewPanel";
import TripMap from "../components/TripMap";
import TripEventsTimeline from "../components/TripEventsTimeline";
import Alert from "../components/ui/Alert";
import { Card, CardSubtitle, CardTitle } from "../components/ui/Card";
import Stat from "../components/ui/Stat";
import { Table, Td, Th } from "../components/ui/Table";
import { IncidentBadges, PaymentStateBadge } from "../features/payments/components/Badge";
import PaymentDrawer from "../features/payments/components/PaymentDrawer";
import { usePayments } from "../features/payments/hooks/usePayments";
import type { PaymentRow } from "../features/payments/types/payments.types";
import { formatDateTime } from "../lib/format";

function toLatLng(p: RecorridoPunto) {
  return { lat: Number(p.lat), lng: Number(p.lng) };
}

const RESERVA_STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  completed: "bg-green-100 text-green-700",
  canceled: "bg-red-100 text-red-700",
};

const RESERVA_STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  completed: "Confirmada",
  canceled: "Cancelada",
};

/**
 * Pago que se muestra de cada reserva: el que tiene asignado y, si no consta, el
 * primero con una incidencia activa o el más reciente.
 */
function pickPayment(payments: PaymentRow[], paymentIntentId?: string | null) {
  return (
    payments.find((p) => p.id === paymentIntentId) ??
    payments.find((p) => p.incidents.some((i) => i.status === "open")) ??
    payments[0]
  );
}

export default function TripDetailPage() {
  const { id } = useParams();
  const location = useLocation();

  const viajeQuery = useQuery({
    queryKey: ["viaje-admin", id],
    queryFn: () => api.viajes.adminById(id!),
    enabled: Boolean(id),
  });

  const recorridoQuery = useQuery({
    queryKey: ["recorrido", id],
    queryFn: () => api.viajes.recorridoById(id!),
    enabled: Boolean(id),
  });

  const comentariosQuery = useQuery({
    queryKey: ["comentarios", id],
    queryFn: () => api.comentarios.byTravelId(id!),
    enabled: Boolean(id),
  });

  const reservasQuery = useQuery({
    queryKey: ["reservas-trayecto", id],
    queryFn: () => api.reservas.adminList({ id_trayecto: id, limit: 100 }),
    enabled: Boolean(id),
  });

  const [openPaymentId, setOpenPaymentId] = useState<string | null>(null);
  const reservationIds = (reservasQuery.data?.data ?? []).map((r) => r.id_reserva);
  const paymentsQuery = usePayments(
    { scope: "all", reservation_ids: reservationIds, limit: 100 },
    { enabled: reservationIds.length > 0 },
  );

  const queryClient = useQueryClient();

  const updateReservaMutation = useMutation({
    mutationFn: ({
      reservaId,
      data,
    }: {
      reservaId: string;
      data: Partial<{
        status: ReservaStatus;
        trip_outcome: string;
        trip_outcome_reason: string;
      }>;
    }) => api.reservas.adminUpdate(reservaId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservas-trayecto", id] });
    },
  });

  const points = useMemo(() => {
    const arr = recorridoQuery.data?.recorridos ?? [];
    return arr.map(toLatLng);
  }, [recorridoQuery.data]);

  useEffect(() => {
    if (location.hash !== "#spatial-review" || viajeQuery.isLoading) return;
    const el = document.getElementById("spatial-review");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.hash, viajeQuery.isLoading]);

  if (!id) {
    return (
      <Alert title="Error" variant="error">
        Falta el id del viaje en la URL.
      </Alert>
    );
  }

  if (viajeQuery.isLoading) {
    return <Alert title="Cargando">Cargando viaje…</Alert>;
  }

  if (viajeQuery.isError || !viajeQuery.data) {
    return (
      <Alert title="Error" variant="error">
        No se pudo cargar el viaje.
      </Alert>
    );
  }

  const viaje = viajeQuery.data.data;
  const comentarios = comentariosQuery.data?.opinionsList ?? [];
  const reservas = reservasQuery.data?.data ?? [];

  // byId obtiene coordenadas desde GET /api/trayecto (lista); fallback a puntos del recorrido
  const recorridos = recorridoQuery.data?.recorridos ?? [];
  const start =
    viaje.origen_lat != null && viaje.origen_lng != null
      ? { lat: Number(viaje.origen_lat), lng: Number(viaje.origen_lng) }
      : recorridos[0]
        ? { lat: Number(recorridos[0].lat), lng: Number(recorridos[0].lng) }
        : null;
  const end =
    viaje.destino_lat != null && viaje.destino_lng != null
      ? { lat: Number(viaje.destino_lat), lng: Number(viaje.destino_lng) }
      : recorridos[recorridos.length - 1]
        ? {
            lat: Number(recorridos[recorridos.length - 1].lat),
            lng: Number(recorridos[recorridos.length - 1].lng),
          }
        : null;

  const recorridoLoading = recorridoQuery.isLoading;
  const mapReady = !recorridoLoading && !recorridoQuery.isError && start && end;

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold">
          {viaje.origen} → {viaje.destino}
        </div>
        <div className="text-sm text-gray-600">
          Estado: <span className="font-medium">{viaje.status ?? "-"}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <Stat label="Fecha" value={formatDateTime(viaje.hora)} />
        <Stat label="Plazas" value={`${viaje.disponible}/${viaje.plazas}`} />
        <Stat label="Precio" value={`${viaje.precio}€`} />
        <Stat label="Conductor" value={viaje.conductor ?? "-"} />
      </div>

      <Card>
        <CardTitle>Recorrido GPS</CardTitle>
        <CardSubtitle>
          Puntos GPS registrados durante el trayecto (si hay)
        </CardSubtitle>

        <div className="mt-3">
          {recorridoLoading ? (
            <Alert>Cargando ubicaciones y recorrido…</Alert>
          ) : recorridoQuery.isError ? (
            <Alert variant="error">
              No se pudo cargar el recorrido del viaje.
            </Alert>
          ) : points.length === 0 && !start && !end ? (
            <Alert variant="info">
              No hay coordenadas ni puntos GPS disponibles para este viaje.
            </Alert>
          ) : mapReady ? (
            <>
              <TripMap
                start={start!}
                end={end!}
                points={points.length > 0 ? points : [start!, end!]}
              />
              <div className="mt-3 text-xs text-gray-500">
                Puntos GPS registrados:{" "}
                {recorridoQuery.data?.recorridos.length ?? 0}
              </div>
            </>
          ) : null}
        </div>
      </Card>

      <TripEventsTimeline tripId={id} />

      <SpatialReviewPanel tripId={id} />

      <Card>
        <CardTitle>Reservas</CardTitle>
        <CardSubtitle>Pasajeros con reserva en este trayecto</CardSubtitle>

        <div className="mt-3 space-y-3">
          {updateReservaMutation.isError ? (
            <Alert variant="error" title="No se pudo cambiar la reserva">
              {updateReservaMutation.error.message}
            </Alert>
          ) : null}
          {paymentsQuery.isError ? (
            <Alert variant="error">No se pudieron cargar los pagos.</Alert>
          ) : null}
          {reservasQuery.isLoading ? (
            <Alert>Cargando reservas…</Alert>
          ) : reservasQuery.isError ? (
            <Alert variant="error">No se pudieron cargar las reservas.</Alert>
          ) : reservas.length === 0 ? (
            <div className="text-sm text-gray-500">
              Sin reservas para este trayecto.
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Pasajero</Th>
                  <Th>Estado reserva</Th>
                  <Th>Resultado viaje</Th>
                  <Th>Pago</Th>
                  <Th>Fecha</Th>
                </tr>
              </thead>
              <tbody>
                {reservas.map((r) => {
                  const payment = pickPayment(
                    (paymentsQuery.data?.data ?? []).filter(
                      (p) => p.id_reserva === r.id_reserva,
                    ),
                    r.stripe_payment_intent_id,
                  );
                  const hasPayment = Boolean(
                    payment ||
                      r.stripe_payment_intent_id ||
                      r.stripe_checkout_session_id,
                  );
                  return (
                  <tr key={r.id_reserva} className="hover:bg-panel-50">
                    <Td className="font-medium">
                      <Link
                        className="text-panel-900 hover:underline"
                        to={`/usuarios/${r.user_id}`}
                      >
                        {r.User?.name ??
                          payment?.payer?.name ??
                          `${r.user_id.slice(0, 8)}…`}
                      </Link>
                      {r.User?.email ? (
                        <div className="text-xs text-gray-500">
                          {r.User.email}
                        </div>
                      ) : null}
                    </Td>
                    <Td>
                      {hasPayment ? (
                        // Con dinero de por medio la reserva cambia desde el pago.
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${RESERVA_STATUS_COLORS[r.status] ?? "bg-gray-100 text-gray-700"}`}
                        >
                          {RESERVA_STATUS_LABELS[r.status] ?? r.status}
                        </span>
                      ) : (
                        <select
                          aria-label="Estado de la reserva"
                          value={r.status}
                          onChange={(e) =>
                            updateReservaMutation.mutate({
                              reservaId: r.id_reserva,
                              data: { status: e.target.value as ReservaStatus },
                            })
                          }
                          disabled={updateReservaMutation.isPending || r.status === "canceled"}
                          className={`rounded-full px-2 py-0.5 text-xs font-medium border-0 ${RESERVA_STATUS_COLORS[r.status] ?? "bg-gray-100 text-gray-700"}`}
                        >
                          {Object.entries(RESERVA_STATUS_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      )}
                    </Td>
                    <Td>
                      <select
                        aria-label="Resultado del viaje"
                        value={r.trip_outcome ?? "pending"}
                        onChange={(e) => {
                          const newOutcome = e.target.value;
                          if (newOutcome !== (r.trip_outcome ?? "pending")) {
                            updateReservaMutation.mutate({
                              reservaId: r.id_reserva,
                              data: { trip_outcome: newOutcome },
                            });
                          }
                        }}
                        disabled={updateReservaMutation.isPending}
                        className="rounded-lg border border-panel-200 bg-white px-2 py-0.5 text-xs"
                      >
                        <option value="pending">Pendiente</option>
                        <option value="success">Realizado</option>
                        <option value="issue">Con problema</option>
                      </select>
                    </Td>
                    <Td className="text-xs">
                      {payment ? (
                        <div className="flex flex-col items-start gap-1">
                          <PaymentStateBadge
                            state={r.stripe_payment_intent_status ?? payment.state}
                          />
                          <IncidentBadges incidents={payment.incidents} />
                          <button
                            type="button"
                            onClick={() => setOpenPaymentId(payment.id)}
                            className="font-medium underline"
                          >
                            Gestionar
                          </button>
                        </div>
                      ) : hasPayment ? (
                        <PaymentStateBadge
                          state={r.stripe_payment_intent_status ?? "pending"}
                        />
                      ) : (
                        "-"
                      )}
                    </Td>
                    <Td className="text-gray-600 text-sm">
                      {formatDateTime(r.created_at)}
                    </Td>
                  </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </div>
      </Card>

      <Card>
        <CardTitle>Opiniones</CardTitle>
        <CardSubtitle>Comentarios y valoraciones de este trayecto</CardSubtitle>

        <div className="mt-3">
          {comentariosQuery.isLoading ? (
            <Alert>Cargando opiniones…</Alert>
          ) : null}
          {comentariosQuery.isError ? (
            <Alert variant="error">No se pudieron cargar las opiniones.</Alert>
          ) : null}

          {!comentariosQuery.isLoading && !comentariosQuery.isError ? (
            <div className="space-y-2">
              {comentarios.length === 0 ? (
                <div className="text-sm text-gray-500">
                  Sin opiniones para este trayecto.
                </div>
              ) : null}
              {comentarios.map((c) => (
                <div
                  key={c.id_comment}
                  className="rounded-lg border border-panel-200 p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">
                      Valoración: {c.rating}/10
                    </div>
                  </div>
                  <div className="mt-1 text-sm text-gray-700">{c.opinion}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Card>

      {openPaymentId ? (
        <PaymentDrawer
          paymentId={openPaymentId}
          onClose={() => setOpenPaymentId(null)}
        />
      ) : null}

      <div className="text-sm text-gray-600">
        <Link className="underline" to="/viajes">
          Volver a viajes
        </Link>
      </div>
    </div>
  );
}
