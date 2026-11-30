import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const checks: Record<string, boolean> = {};

  // Database check
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = true;
  } catch {
    checks.database = false;
  }

  // Mercado Pago check
  checks.mercadoPago = !!(process.env.MERCADOPAGO_ACCESS_TOKEN && process.env.MERCADOPAGO_ACCESS_TOKEN !== "TEST-ACCESS-TOKEN");

  // Email check
  checks.email = !!(process.env.RESEND_API_KEY || process.env.GMAIL_USER);

  const allOk = Object.values(checks).every(Boolean);

  return NextResponse.json(
    { status: allOk ? "ok" : "degraded", checks, timestamp: new Date().toISOString() },
    { status: allOk ? 200 : 503 }
  );
}