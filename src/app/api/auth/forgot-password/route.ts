import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

const schema = z.object({
  email: z.string().email("Email inválido"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Email inválido" }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({ ok: true, message: "Si el correo existe, recibirás un enlace de recuperación." });
    }

    const token = crypto.randomUUID();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken: tokenHash, passwordResetExpires: expires },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://parcelasscc.vercel.app";
    const resetUrl = `${appUrl}/reset-password?token=${token}`;

    await sendEmail({
      to: email,
      subject: "Recuperar contraseña — Parcela SSCC",
      html: `
        <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:20px;">
          <h2 style="color:#2C5F8A;">Recuperar contraseña</h2>
          <p>Hola,</p>
          <p>Recibimos una solicitud para restablecer tu contraseña. Haz clic en el siguiente enlace:</p>
          <p style="margin:20px 0;">
            <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#2C5F8A;color:white;text-decoration:none;border-radius:8px;font-weight:600;">
              Restablecer contraseña
            </a>
          </p>
          <p style="color:#64748b;font-size:12px;">Este enlace expira en 1 hora. Si no solicitaste este cambio, ignora este correo.</p>
          <p style="color:#64748b;font-size:12px;">Parcela SSCC</p>
        </div>
      `,
    });

    return NextResponse.json({ ok: true, message: "Si el correo existe, recibirás un enlace de recuperación." });
  } catch (error) {
    console.error("Error in forgot-password:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}