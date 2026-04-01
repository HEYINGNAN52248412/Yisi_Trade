import crypto from "crypto";
import prisma from "../utils/prisma";
import { Role } from "@prisma/client";

function generateCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export async function createInvite(data: {
  role: Role;
  expiresAt?: Date;
  createdById: string;
  l1ReferrerId?: string | null;
  l2GroupId?: string | null;
}) {
  const code = generateCode();
  const expiresAt = data.expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const invite = await prisma.invite.create({
    data: {
      code,
      role: data.role,
      createdById: data.createdById,
      expiresAt,
      l1ReferrerId: data.l1ReferrerId || null,
      l2GroupId: data.l2GroupId || null,
    },
  });

  return invite;
}

export async function listInvites(filter?: { createdById?: string }) {
  const where: Record<string, unknown> = {};
  if (filter?.createdById) {
    where.createdById = filter.createdById;
  }

  const invites = await prisma.invite.findMany({
    where,
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      usedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Auto-mark expired invites
  const now = new Date();
  return invites.map((invite) => {
    if (invite.status === "PENDING" && invite.expiresAt < now) {
      return { ...invite, status: "EXPIRED" as const };
    }
    return invite;
  });
}
