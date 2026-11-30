import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { z } from "zod";
import { calculateTotal } from "@/lib/pricing";

type RouteContext = {
  params: Promise<{ id: string }> | { id: string };
};

export async function GET(req: Request, context: RouteContext) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await Promise.resolve(context.params);

    if (!id) {
      return NextResponse.json(
        { error: "ID de reserva requerido" },
        { status: 400 }
      );
    }

    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: {
        family: true,
        extraPersons: true,
        addOns: {
          include: {
            addOnSpace: true,
          },
        },
        payments: true,
        qrTokens: true,
      },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reserva no encontrada" },
        { status: 404 }
      );
    }

    // Permission check
    if (session.user.role !== "ADMIN") {
      const isOwner = reservation.family.ownerId === session.user.id;
      if (!isOwner) {
        const isMember = await prisma.familyMember.findFirst({
          where: {
            familyId: reservation.familyId,
            userId: session.user.id,
          },
        });
        if (!isMember) {
          return NextResponse.json(
            { error: "No tienes permiso para ver esta reserva" },
            { status: 403 }
          );
        }
      }
    }

    return NextResponse.json(reservation);
  } catch (error) {
    console.error("Error fetching reservation by id:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

const editSchema = z.object({
  extraPersons: z.array(z.object({
    fullName: z.string().trim().min(1),
    rut: z.string().trim().optional().nullable(),
    usesPool: z.boolean().optional().default(false),
  })).optional(),
  addOns: z.array(z.object({
    addOnSpaceId: z.string().trim().min(1),
    quantity: z.number().int().positive().optional().default(1),
  })).optional(),
});

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: { family: true, extraPersons: true, addOns: { include: { addOnSpace: true } } },
    });

    if (!reservation) {
      return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
    }

    if (session.user.role !== "ADMIN" && reservation.family.ownerId !== session.user.id) {
      return NextResponse.json({ error: "Sin permiso" }, { status: 403 });
    }

    if (reservation.status !== "PENDIENTE_PAGO") {
      return NextResponse.json({ error: "Solo se pueden editar reservas pendientes de pago" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = editSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const { extraPersons, addOns } = parsed.data;
    const availableSpaces = await prisma.addOnSpace.findMany();

    // Recalculate total
    const totalAmount = calculateTotal(
      { extraPersons: extraPersons || reservation.extraPersons.map((p: any) => ({ fullName: p.fullName, usesPool: p.usesPool })), addOns: addOns || reservation.addOns.map((a: any) => ({ addOnSpaceId: a.addOnSpaceId, quantity: a.quantity })) },
      { addOnSpaces: availableSpaces }
    );

    // Update reservation
    const updated = await prisma.reservation.update({
      where: { id },
      data: { totalAmount },
      include: { family: true, extraPersons: true, addOns: { include: { addOnSpace: true } } },
    });

    // Replace extra persons if provided
    if (extraPersons) {
      await prisma.extraPerson.deleteMany({ where: { reservationId: id } });
      if (extraPersons.length > 0) {
        await prisma.extraPerson.createMany({
          data: extraPersons.map((p) => ({
            fullName: p.fullName,
            rut: p.rut || null,
            usesPool: p.usesPool || false,
            reservationId: id,
          })),
        });
      }
    }

    // Replace addOns if provided
    if (addOns) {
      await prisma.reservationAddOn.deleteMany({ where: { reservationId: id } });
      if (addOns.length > 0) {
        await prisma.reservationAddOn.createMany({
          data: addOns.map((a) => {
            const matched = availableSpaces.find((s) => s.id === a.addOnSpaceId || s.name === a.addOnSpaceId);
            return {
              addOnSpaceId: matched ? matched.id : a.addOnSpaceId,
              quantity: a.quantity,
              reservationId: id,
            };
          }),
        });
      }
    }

    logAudit("reservation.edit", "reservation", id, session.user.id, "Invitados/espacios actualizados");

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error editing reservation:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function DELETE(req: Request, context: RouteContext) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await Promise.resolve(context.params);

    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: { family: true },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reserva no encontrada" },
        { status: 404 }
      );
    }

    if (session.user.role !== "ADMIN" && reservation.family.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "No tienes permiso para cancelar esta reserva" },
        { status: 403 }
      );
    }

    if (reservation.status === "CANCELADA" || reservation.status === "COMPLETADA") {
      return NextResponse.json(
        { error: "No se puede cancelar una reserva ya cancelada o completada." },
        { status: 400 }
      );
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status: "CANCELADA" },
    });

    logAudit("reservation.cancel", "reservation", id, session.user.id, `Estado anterior: ${reservation.status}`);

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error cancelling reservation:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
