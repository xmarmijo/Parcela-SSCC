import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f4f5f7]">
      {/* Navbar */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#1e3a5f] text-sm font-bold text-white shadow-sm">
            PS
          </span>
          <span className="text-lg font-bold tracking-tight text-[#0f172a]">
            Parcela <span className="text-[#d4a853]">SSCC</span>
          </span>
        </div>
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-[#1e3a5f]"
          >
            Iniciar sesión
          </Link>
          <Link
            href="/register"
            className="btn-primary"
          >
            Registrarme
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-3xl px-6 pb-16 pt-12 text-center sm:pt-20">
        <span className="inline-block rounded-full bg-[#1e3a5f]/8 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#1e3a5f]">
          Colegio Sagrados Corazones
        </span>
        <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-[#0f172a] sm:text-5xl">
          Reserva tu día en la Parcela SSCC
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">
          Sistema de reservas exclusivo para las familias socias. Elige el día,
          suma los espacios que necesites y recibe tu pase de acceso con código
          QR.
        </p>

        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/reservar"
            className="btn-primary px-6 py-3 text-base"
          >
            Hacer una reserva
          </Link>
          <Link
            href="/login"
            className="btn-secondary px-6 py-3 text-base"
          >
            Ya tengo cuenta
          </Link>
        </div>

        <p className="mt-4 text-sm text-gray-500">
          ¿Primera vez?{" "}
          <Link
            href="/register"
            className="font-medium text-[#1e3a5f] hover:underline"
          >
            Crea tu cuenta aquí
          </Link>
        </p>
      </section>

      {/* Features */}
      <section className="mx-auto grid max-w-5xl gap-5 px-6 pb-20 sm:grid-cols-3">
        <div className="card">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1e3a5f]/8">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1e3a5f" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          </div>
          <h2 className="text-base font-bold text-[#0f172a]">
            Reserva por día completo
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Cada reserva cubre la jornada completa del día elegido. Varias
            familias pueden reservar el mismo día.
          </p>
        </div>

        <div className="card">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d4a853]/12">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d4a853" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          </div>
          <h2 className="text-base font-bold text-[#0f172a]">
            Espacios con precios propios
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Quincho, sala de eventos y sala de cafetería, además de invitados
            extra y uso de piscina.
          </p>
        </div>

        <div className="card">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#10b981]/10">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
          </div>
          <h2 className="text-base font-bold text-[#0f172a]">
            Pago y QR de acceso
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Al confirmar el pago recibirás un código QR para presentar en la
            portería de la parcela.
          </p>
        </div>
      </section>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-6 text-center text-xs text-gray-500">
          Parcela SSCC — Colegio Sagrados Corazones
        </div>
      </footer>
    </main>
  );
}