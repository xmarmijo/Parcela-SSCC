"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { useToast } from "@/components/Toast";

interface Reservation {
  id: string;
  date: string;
  status: string;
  totalAmount: number;
  family?: { name: string } | null;
  extraPersons: Array<{ id: string; fullName: string; usesPool: boolean }>;
  addOns: Array<{
    id: string;
    quantity: number;
    addOnSpace?: { name: string; pricePerUnit: number } | null;
  }>;
  payments: Array<{ id: string; status: string; amount: number }>;
  qrTokens: Array<{ id: string; token: string }>;
}

const STATUS_LABEL: Record<string, string> = {
  PENDIENTE_PAGO: "Pendiente de pago",
  CONFIRMADA: "Confirmada",
  COMPLETADA: "Completada",
  CANCELADA: "Cancelada",
};

export default function ReservaDetallePage() {
  const { showToast } = useToast();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id as string;

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reservations/${id}`);
      if (res.status === 401) {
        router.push(`/login?callbackUrl=/reservas/${id}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo cargar la reserva.");
        return;
      }
      setReservation(data);
    } catch {
      setError("Error de conexión al cargar la reserva.");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePay = async () => {
    if (!reservation) return;
    setError(null);
    setPaying(true);
    try {
      const res = await fetch("/api/payments/create-preference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId: reservation.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            "No se pudo iniciar el pago. Revisa la configuración de Mercado Pago."
        );
        return;
      }
      if (data.free) {
        await load();
        return;
      }
      const url = data.isTest
        ? data.sandbox_init_point || data.init_point
        : data.init_point || data.sandbox_init_point;
      if (url) {
        window.location.href = url;
        return;
      }
      setError("Mercado Pago no devolvió un enlace de pago.");
    } catch {
      setError("Error de conexión al iniciar el pago.");
    } finally {
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    if (!reservation) return;
    if (!confirm("¿Seguro que quieres cancelar esta reserva?")) return;
    setError(null);
    try {
      const res = await fetch(`/api/reservations/${reservation.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo cancelar la reserva.");
        return;
      }
      await load();
      showToast("Reserva cancelada", "success");
    } catch {
      setError("Error de conexión al cancelar la reserva.");
    }
  };

  const qrToken = reservation?.qrTokens?.[0]?.token;

  return (
    <div className="min-h-screen bg-[#FFFFFF] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <AppNav />

        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
          Detalle de la Reserva
        </h1>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-8 text-sm text-gray-500">Cargando...</p>
        ) : !reservation ? (
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <p className="text-gray-600">Reserva no encontrada.</p>
            <Link href="/mis-reservas" className="mt-4 inline-block text-[#2C5F8A] underline">
              Volver a mis reservas
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm text-gray-500">
                    {reservation.family?.name}
                  </p>
                  <p className="mt-1 text-xl font-semibold text-gray-900">
                    {new Date(reservation.date).toLocaleDateString("es-CL", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </p>
                </div>
                <span className="rounded-full border border-gray-200 bg-[#FFFFFF] px-3 py-1 text-xs font-medium text-gray-700">
                  {STATUS_LABEL[reservation.status] || reservation.status}
                </span>
              </div>

              <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Espacios</span>
                  <span className="font-medium text-gray-900">
                    {reservation.addOns.length > 0
                      ? reservation.addOns
                          .map((a) => a.addOnSpace?.name || "Espacio")
                          .join(", ")
                      : "Uso general de parcela"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Invitados extra</span>
                  <span className="font-medium text-gray-900">
                    {reservation.extraPersons.length > 0
                      ? reservation.extraPersons
                          .map(
                            (p) =>
                              `${p.fullName}${p.usesPool ? " (con piscina)" : ""}`
                          )
                          .join(", ")
                      : "Sin invitados extra"}
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-100 pt-3">
                  <span className="font-semibold text-gray-800">Total</span>
                  <span className="text-lg font-bold text-[#2C5F8A]">
                    ${Number(reservation.totalAmount).toLocaleString("es-CL")} CLP
                  </span>
                </div>
              </div>
            </div>

          {reservation.status === "PENDIENTE_PAGO" && (
            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#1A3A5C] mb-3">Editar invitados</h2>
              <div className="space-y-2">
                {reservation.extraPersons.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
                    <span className="text-sm">{p.fullName} {p.usesPool ? "(con piscina)" : ""}</span>
                    <button
                      onClick={async () => {
                        const newGuests = reservation.extraPersons.filter((g: any) => g.id !== p.id).map((g: any) => ({ fullName: g.fullName, rut: g.rut, usesPool: g.usesPool }));
                        const res = await fetch(`/api/reservations/${reservation.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ extraPersons: newGuests }),
                        });
                        if (res.ok) await load();
                      }}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <input type="text" placeholder="Nombre del invitado" className="input flex-1" id="newGuestName" />
                <label className="flex items-center gap-1 text-xs">
                  <input type="checkbox" id="newGuestPool" className="h-4 w-4" /> Piscina
                </label>
                <button
                  onClick={async () => {
                    const nameInput = document.getElementById("newGuestName") as HTMLInputElement;
                    const poolInput = document.getElementById("newGuestPool") as HTMLInputElement;
                    const name = nameInput?.value?.trim();
                    if (!name) return;
                    const newGuests = [...reservation.extraPersons.map((g: any) => ({ fullName: g.fullName, rut: g.rut, usesPool: g.usesPool })), { fullName: name, usesPool: poolInput?.checked || false }];
                    const res = await fetch(`/api/reservations/${reservation.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ extraPersons: newGuests }),
                    });
                    if (res.ok) { await load(); if (nameInput) nameInput.value = ""; }
                  }}
                  className="btn-primary text-xs"
                >
                  Agregar
                </button>
              </div>
            </div>
          )}

            {qrToken && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                <p className="text-sm font-medium text-emerald-800">
                  Tu pase de acceso está listo
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/qr/${qrToken}`}
                  alt="Código QR de acceso"
                  className="mx-auto mt-4 h-56 w-56 rounded-lg border border-emerald-200 bg-white p-2"
                />
                <p className="mt-3 break-all font-mono text-xs text-[#2C5F8A]">
                  {qrToken}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {reservation.status === "PENDIENTE_PAGO" && (
                <>
                  <button
                    onClick={handlePay}
                    disabled={paying}
                    className="rounded-lg bg-[#2C5F8A] px-6 py-2.5 font-medium text-white transition-colors hover:bg-[#3B7DD8] disabled:opacity-50"
                  >
                    {paying
                      ? "Procesando..."
                      : reservation.totalAmount > 0
                      ? "Pagar ahora"
                      : "Confirmar reserva"}
                  </button>
                  <button
                    onClick={handleCancel}
                    className="rounded-lg border border-gray-300 bg-white px-6 py-2.5 font-medium text-gray-700 transition-colors hover:bg-[#FFFFFF]"
                  >
                    Cancelar reserva
                  </button>
                </>
              )}
              <Link
                href="/mis-reservas"
                className="btn-secondary"
              >
                Volver
              </Link>
              <button
                onClick={() => window.print()}
                className="btn-secondary"
              >
                Descargar PDF
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Reserva Parcela SSCC`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                Compartir por WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
