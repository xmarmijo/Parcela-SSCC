import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeRut, isValidRut } from "@/lib/rut";

const registerSchema = z.object({
  email: z.string().email("Formato de email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres")
    .regex(/[A-Z]/, "Debe incluir al menos una mayúscula")
    .regex(/[0-9]/, "Debe incluir al menos un número"),
  rut: z.string().min(1, "El RUT es obligatorio"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parseResult = registerSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: "Datos de entrada inválidos",
          ...(process.env.NODE_ENV === "production"
            ? {}
            : { details: parseResult.error.flatten() }),
        },
        { status: 400 }
      );
    }

    const { email, password, rut } = parseResult.data;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRut = normalizeRut(rut);
  if (!isValidRut(normalizedRut)) {
    return NextResponse.json(
      { error: "El RUT ingresado no es válido." },
      { status: 400 }
    );
  }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "El email ya está registrado" },
        { status: 409 }
      );
    }

    // Bloquear si el RUT ya pertenece a un núcleo/usuario
    const existingRutUser = await prisma.user.findUnique({
      where: { rut: normalizedRut },
    });
    const existingRutMember = await prisma.familyMember.findFirst({
      where: { rut: normalizedRut },
    });
    if (existingRutUser || existingRutMember) {
      return NextResponse.json(
        {
          error:
            "Este RUT ya pertenece a un núcleo familiar. Si no es así, contacta al administrador.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        rut: normalizedRut,
        passwordHash,
        role: "SOCIO",
      },
    });

    // Vinculación automática por correo y luego por RUT
    const matchingMember = await prisma.familyMember.findFirst({
      where: {
        userId: null,
        OR: [{ email: normalizedEmail }, { rut: normalizedRut }],
      },
      include: { family: { include: { owner: true } } },
    });

    if (matchingMember) {
      await prisma.familyMember.update({
        where: { id: matchingMember.id },
        data: { userId: user.id },
      });

      const familyHasOwner = !!matchingMember.family.ownerId;
      const ownerIsSocio = matchingMember.family.owner?.isSocio ?? false;

      if (!familyHasOwner) {
        // User becomes the titular/socio of the family
        await prisma.family.update({
          where: { id: matchingMember.family.id },
          data: { ownerId: user.id },
        });
        await prisma.user.update({
          where: { id: user.id },
          data: { isSocio: true, inscriptionPaid: true },
        });
      } else {
        // User is a family member of an existing socio → no inscription needed
        await prisma.user.update({
          where: { id: user.id },
          data: { isSocio: false, inscriptionPaid: true },
        });
      }
    }

    return NextResponse.json(
      {
        message: "Usuario registrado exitosamente",
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en registro:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
