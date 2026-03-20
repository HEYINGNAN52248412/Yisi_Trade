import prisma from "../utils/prisma";
import { hashPassword, stripPasswordHash } from "./auth.service";
import { Role } from "@prisma/client";

export async function createUser(data: {
  email: string;
  password: string;
  name: string;
  role: Role;
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
  invitedById: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error("Email already registered");

  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      name: data.name,
      role: data.role,
      companyName: data.companyName,
      operationLocation: data.operationLocation,
      businessSector: data.businessSector,
      companyWebsite: data.companyWebsite,
      invitedById: data.invitedById,
    },
  });
  return stripPasswordHash(user as unknown as Record<string, unknown>);
}

export async function listUsers(roleFilter?: string) {
  const where = roleFilter ? { role: roleFilter as Role } : {};
  const users = await prisma.user.findMany({
    where,
    select: {
      id: true, email: true, name: true, role: true, companyName: true,
      operationLocation: true, businessSector: true, companyWebsite: true,
      status: true, languagePreference: true, createdAt: true, updatedAt: true,
      invitedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return users;
}

export async function updateUser(id: string, data: {
  name?: string;
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
  status?: "ACTIVE" | "DISABLED";
}) {
  const user = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true, email: true, name: true, role: true, companyName: true,
      operationLocation: true, businessSector: true, companyWebsite: true,
      status: true, languagePreference: true, createdAt: true, updatedAt: true,
    },
  });
  return user;
}
