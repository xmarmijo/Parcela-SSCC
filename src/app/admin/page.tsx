"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/AppNav";
import { AdminNav } from "@/components/AdminNav";
import { OnboardingTour } from "@/components/OnboardingTour";
import Link from "next/link";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/dashboard").then((r) => r.json()),
      fetch("/api/admin/services").then((r) => r.json()),
    ])
      .then(([d, s]) => {
        setData(d);
        setServices(Array.isArray(s?.services) ? s.services : []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-500">Cargando...</div>;
  if (!data) return <div className="min-h-screen flex items-center justify-center text-gray-500">Sin datos</div>;

  const statusColors: Record<string, string> = {
    PENDIENTE_PAGO: "#f59e0b",
    CONFIRMADA: "#10b981",
    COMPLETADA: "#3b82f6",
    CANCELADA: "#ef4444",
  };

  const totalStatus = (data.byStatus ?? []).reduce((a: number, b: any) => a + b.count, 0) || 1;
  const statusGradient = (data.byStatus ?? []).reduce((acc: { stops: string[]; offset: number }, s: any) => {
    const pct = (s.count / totalStatus) * 100;
    const color = statusColors[s.status] ?? "#94a3b8";
    acc.stops.push(`${color} ${acc.offset}% ${acc.offset + pct}%`);
    acc.offset += pct;
    return acc;
  }, { stops: [], offset: 0 });

  const maxDay = Math.max(...(data.dayStats ?? []).map((d: any) => d.count), 1);

  const serviceStatusColor = (s: string) =>
    s === "ok" ? "bg-emerald-100 text-emerald-800" : s === "warning" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800";
  const serviceStatusDot = (s: string) =>
    s === "ok" ? "bg-emerald-500" : s === "warning" ? "bg-amber-500" : "bg-red-500";

  const serviceIcon = (icon: string) => {
    const paths: Record<string, string> = {
      db: "M4 7v10c0 2 3 3 8 3s8-1 8-3V7M4 7c0-2 3-3 8-3s8 1 8 3M4 7c0 2 3 3 8 3s8-1 8-3",
      payment: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
      email: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
      code: "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22",
      cloud: "M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z",
      clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    };
    return paths[icon] || paths.cloud;
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <AppNav />
        <AdminNav />
        <OnboardingTour />
        <h1 className="text-3xl font-extrabold tracking-tight text-[#1A3A5C]">Panel de Administración</h1>
        <p className="mt-1 text-sm text-gray-500">Resumen general de la parcela y estado de los servicios.</p>

        {/* Stat cards */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard title="Familias" value={data.familiesCount} href="/admin/familias" />
          <StatCard title="Usuarios" value={data.usersCount} href="/admin/usuarios" />
          <StatCard title="Reservas hoy" value={data.reservationsToday} href="/admin/reservas" />
          <StatCard title="Reservas este mes" value={data.reservationsMonth} href="/admin/reservas" />
          <StatCard title="Ingresos este mes" value={`$${(data.incomeMonth ?? 0).toLocaleString("es-CL")}`} href="/admin/reservas" />
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard title="Cancelaciones este mes" value={data.cancellationsMonth ?? 0} href="/admin/reservas?status=CANCELADA" />
          <StatCard title="Multas pendientes" value={null} href="/admin/multas" placeholder="Ver" />
        </div>

        {/* Service status */}
        <div className="mt-8">
          <h2 className="text-lg font-bold text-[#1A3A5C] mb-4">Estado de servicios</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {services.map((s: any, i: number) => (
              <div key={i} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 h-2.5 w-2.5 rounded-full flex-shrink-0 ${serviceStatusDot(s.status)}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1A3A5C] truncate">{s.name}</p>
                      <span className={`badge ${serviceStatusColor(s.status)}`}>{s.status === "ok" ? "OK" : s.status === "warning" ? "Pendiente" : "Error"}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{s.description}</p>
                    <p className="text-xs text-gray-400 mt-1 truncate">{s.detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Charts */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1A3A5C] mb-4">Reservas por estado</h2>
            <div className="flex items-center gap-6">
              <div
                className="w-32 h-32 rounded-full flex-shrink-0"
                style={{ background: `conic-gradient(${statusGradient.stops.join(", ")})` }}
              />
              <div className="space-y-2 text-sm flex-1">
                {(data.byStatus ?? []).map((s: any) => (
                  <a
                    key={s.status}
                    href={`/admin/reservas?status=${s.status}`}
                    className="flex items-center gap-2 hover:underline"
                  >
                    <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: statusColors[s.status] ?? "#94a3b8" }} />
                    <span className="text-gray-600">{s.status}</span>
                    <span className="font-semibold text-[#1A3A5C] ml-auto">{s.count}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1A3A5C] mb-4">Días más usados (este mes)</h2>
            <div className="space-y-2">
              {[...(data.dayStats ?? [])].sort((a: any, b: any) => b.count - a.count).map((d: any) => {
                const pct = Math.round((d.count / maxDay) * 100);
                return (
                  <div key={d.day}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-600">{d.day}</span>
                      <span className="font-semibold text-[#1A3A5C]">{d.count}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full bg-[#2C5F8A]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top families */}
        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1A3A5C] mb-4">Familias más activas</h2>
          <div className="space-y-2 text-sm">
            {(data.topFamilies ?? []).map((f: any, i: number) => (
              <div key={i} className="flex justify-between py-1.5 border-b border-gray-100 last:border-0">
                <span className="text-gray-700">{f.name}</span>
                <span className="font-semibold text-[#1A3A5C]">{f.count} reserva{f.count !== 1 ? "s" : ""}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent reservations */}
        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-[#1A3A5C]">Últimas reservas</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por familia o RUT"
              className="input max-w-xs"
            />
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Familia</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(data.recentReservations ?? [])
                  .filter((r: any) => {
                    const q = search.toLowerCase();
                    const name = (r.family?.name ?? "").toLowerCase();
                    const rut = (r.family?.owner?.rut ?? "").toLowerCase();
                    const email = (r.family?.owner?.email ?? "").toLowerCase();
                    return name.includes(q) || rut.includes(q) || email.includes(q);
                  })
                  .map((r: any) => (
                  <tr key={r.id}>
                    <td className="font-medium">{r.family?.name ?? "-"}</td>
                    <td>{new Date(r.date).toLocaleDateString("es-CL", { timeZone: "UTC" })}</td>
                    <td>
                      <a href={`/admin/reservas?status=${r.status}`} className="text-[#2C5F8A] hover:underline font-medium">
                        {r.status}
                      </a>
                    </td>
                    <td className="font-mono font-semibold">${Number(r.totalAmount).toLocaleString("es-CL")}</td>
                    <td>
                      <a href={`/reservas/${r.id}`} className="btn-ghost text-xs">Ver</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, href, placeholder }: { title: string; value: any; href: string; placeholder?: string }) {
  return (
    <Link href={href} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-[#5BA3E0] transition-all">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{title}</p>
      <p className="mt-1 text-2xl font-bold text-[#2C5F8A]">{value ?? placeholder ?? "-"}</p>
    </Link>
  );
}