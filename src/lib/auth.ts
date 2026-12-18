import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/lib/auth.config";
import type { Role } from "@/generated/prisma/client";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function verifyCredentials(credentials: unknown): Promise<{
  id: string;
  email: string;
  role: Role;
} | null> {
  const parsed = credentialsSchema.safeParse(credentials);
  if (!parsed.success) {
    return null;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.passwordHash) {
    return null;
  }

  if (user.loginLockedUntil && user.loginLockedUntil > new Date()) {
    return null;
  }

  const passwordsMatch = await bcrypt.compare(
    parsed.data.password,
    user.passwordHash
  );

  if (!passwordsMatch) {
    const failures = user.loginFailures + 1;
    const lock = failures >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await prisma.user.update({
      where: { id: user.id },
      data: { loginFailures: lock ? 0 : failures, loginLockedUntil: lock },
    });
    return null;
  }

  if (user.loginFailures > 0 || user.loginLockedUntil) {
    await prisma.user.update({
      where: { id: user.id },
      data: { loginFailures: 0, loginLockedUntil: null },
    });
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

const nextAuth = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const user = await verifyCredentials(credentials);
        if (!user) return null;
        return {
          id: user.id,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
});

export const { handlers, signIn, signOut } = nextAuth;

import { headers } from "next/headers";
import { jwtVerify } from "jose";

export const auth = (async (...args: any[]) => {
  if ((globalThis as any).__mockSession !== undefined) {
    return (globalThis as any).__mockSession;
  }

  // Support mobile Bearer JWT
  try {
    const h = await headers();
    const authHeader = h.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const secret = new TextEncoder().encode(process.env.MOBILE_JWT_SECRET ?? "dev-only-insecure-secret");
      const { payload } = await jwtVerify(token, secret);
      if (payload?.sub && payload?.type === "access") {
        return {
          user: {
            id: payload.sub as string,
            email: payload.email as string,
            role: payload.role as Role,
          },
        };
      }
    }
  } catch {
    // fall through to cookie session
  }

  return (nextAuth.auth as any)(...args);
}) as typeof nextAuth.auth;

export async function requireRole(role: Role | "SOCIO" | "ADMIN") {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHORIZED");
  }

  const userRole = session.user.role;
  if (role === "ADMIN" && userRole !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }

  if (role === "SOCIO" && userRole !== "SOCIO" && userRole !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }

  return session.user;
}
