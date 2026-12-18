import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeRut } from "@/lib/rut";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    const userId = session.user.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }
    const rut = user.rut ? normalizeRut(user.rut) : null;
    const email = user.email?.toLowerCase() ?? null;

    // First, try to find an unlinked member matching this user
    const matchingMember = await prisma.familyMember.findFirst({
      where: {
        userId: null,
        OR: [
          ...(email ? [{ email }] : []),
          ...(rut ? [{ rut }] : []),
        ],
      },
      include: { family: { include: { owner: true } } },
    });

    if (matchingMember) {
      await prisma.familyMember.update({
        where: { id: matchingMember.id },
        data: { userId },
      });
      const familyHasOwner = !!matchingMember.family.ownerId;
      if (!familyHasOwner) {
        await prisma.family.update({
          where: { id: matchingMember.family.id },
          data: { ownerId: userId },
        });
        await prisma.user.update({
          where: { id: userId },
          data: { isSocio: true, inscriptionPaid: true },
        });
      } else {
        await prisma.user.update({
          where: { id: userId },
          data: { isSocio: false, inscriptionPaid: true },
        });
      }
      return NextResponse.json({ ok: true, linked: true });
    }

    // If already linked, check if user is a family member of a socio → fix inscriptionPaid
    const existingMember = await prisma.familyMember.findFirst({
      where: { userId },
      include: { family: { include: { owner: true } } },
    });

    if (existingMember) {
      const ownerIsSocio = existingMember.family.owner?.isSocio ?? false;
      const hasOwner = !!existingMember.family.ownerId;
      if (hasOwner && !ownerIsSocio) {
        // Owner is not a socio, but user is a member → they still shouldn't pay if owner exists
      }
      // Family members of any family don't pay inscription
      await prisma.user.update({
        where: { id: userId },
        data: { inscriptionPaid: true },
      });
      return NextResponse.json({ ok: true, linked: true, fixed: true });
    }

    return NextResponse.json({ ok: true, linked: false });
  } catch (error) {
    console.error("Error linking family:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
