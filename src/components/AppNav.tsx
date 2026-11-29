"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export function AppNav() {
  const session = useSession()?.data;
  const isAdmin = (session?.user as any)?.role === "ADMIN";

  return (
    <nav className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1e3a5f] px-5 py-3 shadow-lg">
      <Link href="/" className="flex items-center gap-2 text-base font-bold tracking-tight text-white">
        <img src="/logo-sscc.png" alt="SSCC" className="h-8 w-8 rounded-lg object-contain bg-white/10" />
        Parcela <span className="text-[#d4a853]">SSCC</span>
      </Link>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        {isAdmin && (
          <Link
            href="/admin"
            className="rounded-lg px-3 py-1.5 font-medium text-[#d4a853] transition-colors hover:bg-white/10 hover:text-white"
          >
            Admin
          </Link>
        )}
        <Link
          href="/reservar"
          className="rounded-lg px-3 py-1.5 font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          Reservar
        </Link>
        <Link
          href="/mis-reservas"
          className="rounded-lg px-3 py-1.5 font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          Mis reservas
        </Link>
        <Link
          href="/familia"
          className="rounded-lg px-3 py-1.5 font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          Mi familia
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="rounded-lg border border-white/20 px-3 py-1.5 font-medium text-white/70 transition-colors hover:border-red-300/50 hover:bg-red-500/20 hover:text-red-200"
        >
          Cerrar sesión
        </button>
      </div>
    </nav>
  );
}