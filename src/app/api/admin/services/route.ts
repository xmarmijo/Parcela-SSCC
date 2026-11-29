import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getResendClient } from "@/lib/email";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const services: Array<{
    name: string;
    description: string;
    status: "ok" | "warning" | "error";
    detail: string;
    icon: string;
  }> = [];

  // 1. Database (Neon PostgreSQL)
  try {
    await prisma.$queryRaw`SELECT 1`;
    services.push({
      name: "Base de datos",
      description: "PostgreSQL (Neon)",
      status: "ok",
      detail: "Conectada y operativa",
      icon: "db",
    });
  } catch (e: any) {
    services.push({
      name: "Base de datos",
      description: "PostgreSQL (Neon)",
      status: "error",
      detail: e?.message || "Sin conexión",
      icon: "db",
    });
  }

  // 2. Mercado Pago
  const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!mpToken || mpToken === "" || mpToken === "TEST-ACCESS-TOKEN") {
    services.push({
      name: "Mercado Pago",
      description: "Pagos online",
      status: "warning",
      detail: "Clave no configurada — pagos no funcionarán",
      icon: "payment",
    });
  } else {
    services.push({
      name: "Mercado Pago",
      description: "Pagos online",
      status: "ok",
      detail: mpToken.startsWith("TEST-") ? "Modo TEST (sandbox)" : "Producción",
      icon: "payment",
    });
  }

  // 3. Email - Resend
  const resendClient = getResendClient();
  if (resendClient) {
    services.push({
      name: "Correo (Resend)",
      description: "Envío de correos",
      status: "ok",
      detail: "API key configurada",
      icon: "email",
    });
  } else {
    services.push({
      name: "Correo (Resend)",
      description: "Envío de correos",
      status: "warning",
      detail: "RESEND_API_KEY no configurada",
      icon: "email",
    });
  }

  // 4. Email - Gmail SMTP (from AppSetting or env)
  let gmailUser = process.env.GMAIL_USER || "";
  let gmailPass = process.env.GMAIL_APP_PASSWORD || "";
  try {
    const settings = await prisma.appSetting.findMany({
      where: { key: { in: ["gmail_user", "gmail_app_password"] } },
    });
    const map: Record<string, string> = {};
    for (const s of settings) map[s.key] = s.value;
    if (map.gmail_user) gmailUser = map.gmail_user;
    if (map.gmail_app_password) gmailPass = map.gmail_app_password;
  } catch {
    // ignore
  }

  if (gmailUser && gmailPass) {
    services.push({
      name: "Correo (Gmail)",
      description: "SMTP alternativo",
      status: "ok",
      detail: gmailUser,
      icon: "email",
    });
  } else {
    services.push({
      name: "Correo (Gmail)",
      description: "SMTP alternativo",
      status: "warning",
      detail: "No configurado (opcional)",
      icon: "email",
    });
  }

  // 5. GitHub
  services.push({
    name: "GitHub",
    description: "Código fuente",
    status: "ok",
    detail: "xmarmijo/Parcela-SSCC",
    icon: "code",
  });

  // 6. Vercel
  services.push({
    name: "Vercel",
    description: "Hosting",
    status: "ok",
    detail: process.env.VERCEL_URL || "parcelasscc.vercel.app",
    icon: "cloud",
  });

  // 7. Cron jobs
  const cronSecret = process.env.CRON_SECRET;
  services.push({
    name: "Cron Jobs",
    description: "Recordatorios y resumen semanal",
    status: cronSecret ? "ok" : "warning",
    detail: cronSecret ? "CRON_SECRET configurado" : "CRON_SECRET no configurado",
    icon: "clock",
  });

  return NextResponse.json({ services });
}