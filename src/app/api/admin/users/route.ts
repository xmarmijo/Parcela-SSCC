import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["SOCIO", "ADMIN", "GUARDIA"]),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    // Auto-fix: family members of socios should not need inscription
    const familyMembers = await prisma.familyMember.findMany({
      where: { userId: { not: null } },
      include: { family: { include: { owner: true } } },
    });
    for (const fm of familyMembers) {
      if (fm.userId && fm.family.ownerId && fm.family.ownerId !== fm.userId) {
        // This user is a family member (not the owner) of a socio family
        await prisma.user.updateMany({
          where: { id: fm.userId, isSocio: false, inscriptionPaid: false },
          data: { inscriptionPaid: true },
        });
      }
    }

    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true, rut: true, isSocio: true, inscriptionPaid: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(users);
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }
    const { email, password, role } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "El email ya está registrado" }, { status: 409 });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, role, rut: null },
    });
    logAudit("user.create", "user", user.id, session.user.id, `Email: ${email}, Rol: ${role}`);
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
