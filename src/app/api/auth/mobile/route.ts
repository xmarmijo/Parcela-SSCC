import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCredentials } from "@/lib/auth";
import { SignJWT } from "jose";

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const ACCESS_TTL = "7d";
const REFRESH_TTL = "30d";

function getSecret() {
  const secret = process.env.MOBILE_JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("MOBILE_JWT_SECRET no configurado o demasiado corto");
  }
  return new TextEncoder().encode(secret);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const user = await verifyCredentials(parsed.data);
    if (!user) {
      return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 });
    }

    const secret = getSecret();
    const now = Math.floor(Date.now() / 1000);

    const accessToken = await new SignJWT({ sub: user.id, role: user.role, email: user.email, type: "access" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(ACCESS_TTL)
      .sign(secret);

    const refreshToken = await new SignJWT({ sub: user.id, type: "refresh" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(REFRESH_TTL)
      .sign(secret);

    return NextResponse.json({
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Error in mobile login:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
