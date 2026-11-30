"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { NotificationBell } from "@/components/NotificationBell";

export function AppNav() {
  const session = useSession()?.data;
  const isAdmin = (session?.user as any)?.role === "ADMIN";

  return (
    <nav className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 shadow-md border border-gray-200">
      <Link href={session ? "/reservar" : "/"} className="flex items-center gap-2">
        <img src="/logo-sscc-full.png" alt="SSCC" className="h-10 object-contain" />
      </Link>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <NotificationBell />
        {isAdmin && (
          <Link
            href="/admin"
            className="rounded-full px-3 py-1.5 font-medium text-[#2C5F8A] transition-colors hover:bg-[#2C5F8A]/10"
          >
            Admin
          </Link>
        )}
        <Link
          href="/reservar"
          className="rounded-full px-3 py-1.5 font-medium text-gray-700 transition-colors hover:bg-[#2C5F8A]/10 hover:text-[#2C5F8A]"
        >
          Reservar
        </Link>
        <Link
          href="/mis-reservas"
          className="rounded-full px-3 py-1.5 font-medium text-gray-700 transition-colors hover:bg-[#2C5F8A]/10 hover:text-[#2C5F8A]"
        >
          Mis reservas
        </Link>
        <Link
          href="/familia"
          className="rounded-full px-3 py-1.5 font-medium text-gray-700 transition-colors hover:bg-[#2C5F8A]/10 hover:text-[#2C5F8A]"
        >
          Mi familia
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="rounded-full border border-gray-300 px-3 py-1.5 font-medium text-gray-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600"
        >
          Cerrar sesión
        </button>
      </div>
    </nav>
  );
}