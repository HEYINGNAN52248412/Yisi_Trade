import prisma from "../utils/prisma";
import { Role, UserStatus, IntentStatus } from "@prisma/client";
import { hashPassword, stripPasswordHash } from "./auth.service";
import { deleteUserCascade } from "./user.service";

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
  const where: Record<string, unknown> = {};
  if (roleFilter && ["ADMIN", "L1_REFERRER", "L2_GROUP", "BUYER", "SELLER"].includes(roleFilter)) {
    where.role = roleFilter as Role;
  }
  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      companyName: true,
      operationLocation: true,
      businessSector: true,
      companyWebsite: true,
      status: true,
      languagePreference: true,
      createdAt: true,
      updatedAt: true,
      invitedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return users;
}

export async function updateUser(
  id: string,
  data: {
    name?: string;
    companyName?: string;
    operationLocation?: string;
    businessSector?: string;
    companyWebsite?: string;
    status?: UserStatus;
  }
) {
  const user = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      companyName: true,
      operationLocation: true,
      businessSector: true,
      companyWebsite: true,
      status: true,
      languagePreference: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return user;
}

export async function getPairingBoardData() {
  const buyIntents = await prisma.buyIntent.findMany({
    where: { status: "PENDING" },
    include: {
      buyer: { select: { id: true, name: true, companyName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const sellIntents = await prisma.sellIntent.findMany({
    where: { status: "PENDING" },
    include: {
      seller: { select: { id: true, name: true, companyName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const existingMatches = await prisma.order.findMany({
    select: {
      id: true,
      buyIntentId: true,
      sellIntentId: true,
      status: true,
    },
  });

  return { buyIntents, sellIntents, existingMatches };
}

export async function getHierarchy() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      companyName: true,
      status: true,
      invitedById: true,
      l1ReferrerId: true,
      l2GroupId: true,
      createdAt: true,
      _count: { select: { tradeCredits: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return {
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      companyName: u.companyName,
      status: u.status,
      invitedById: u.invitedById,
      l1ReferrerId: u.l1ReferrerId,
      l2GroupId: u.l2GroupId,
      tradeCreditCount: u._count.tradeCredits,
      createdAt: u.createdAt,
    })),
  };
}

type HierarchyChange =
  | { type: "UPDATE_USER"; userId: string; fields: { name?: string; companyName?: string; operationLocation?: string; businessSector?: string; companyWebsite?: string; status?: "ACTIVE" | "DISABLED" } }
  | { type: "DELETE_USER"; userId: string }
  | { type: "REASSIGN_L1"; userId: string; newL1Id: string | null }
  | { type: "REASSIGN_L2"; userId: string; newL2Id: string | null };

export async function batchUpdateHierarchy(changes: HierarchyChange[]) {
  const errors: string[] = [];
  let applied = 0;

  // Separate changes by type; process deletions last
  const updates = changes.filter((c) => c.type === "UPDATE_USER") as Extract<HierarchyChange, { type: "UPDATE_USER" }>[];
  const reassignL1 = changes.filter((c) => c.type === "REASSIGN_L1") as Extract<HierarchyChange, { type: "REASSIGN_L1" }>[];
  const reassignL2 = changes.filter((c) => c.type === "REASSIGN_L2") as Extract<HierarchyChange, { type: "REASSIGN_L2" }>[];
  const deletions = changes.filter((c) => c.type === "DELETE_USER") as Extract<HierarchyChange, { type: "DELETE_USER" }>[];

  // Process updates and reassignments in a single transaction
  await prisma.$transaction(async (tx) => {
    for (const change of updates) {
      try {
        await tx.user.update({
          where: { id: change.userId },
          data: change.fields,
        });
        applied++;
      } catch (e) {
        errors.push(`UPDATE_USER ${change.userId}: ${e instanceof Error ? e.message : "Unknown error"}`);
      }
    }

    for (const change of reassignL1) {
      try {
        if (change.newL1Id) {
          const l1 = await tx.user.findUnique({ where: { id: change.newL1Id } });
          if (!l1 || l1.role !== "L1_REFERRER") {
            errors.push(`REASSIGN_L1 ${change.userId}: Target is not an L1_REFERRER`);
            continue;
          }
        }
        await tx.user.update({
          where: { id: change.userId },
          data: { l1ReferrerId: change.newL1Id },
        });
        applied++;
      } catch (e) {
        errors.push(`REASSIGN_L1 ${change.userId}: ${e instanceof Error ? e.message : "Unknown error"}`);
      }
    }

    for (const change of reassignL2) {
      try {
        if (change.newL2Id) {
          const l2 = await tx.user.findUnique({ where: { id: change.newL2Id } });
          if (!l2 || l2.role !== "L2_GROUP") {
            errors.push(`REASSIGN_L2 ${change.userId}: Target is not an L2_GROUP`);
            continue;
          }
        }
        await tx.user.update({
          where: { id: change.userId },
          data: { l2GroupId: change.newL2Id },
        });
        applied++;
      } catch (e) {
        errors.push(`REASSIGN_L2 ${change.userId}: ${e instanceof Error ? e.message : "Unknown error"}`);
      }
    }
  });

  // Process deletions last, outside the transaction (deleteUserCascade has its own)
  for (const change of deletions) {
    try {
      await deleteUserCascade(change.userId, { force: true });
      applied++;
    } catch (e) {
      errors.push(`DELETE_USER ${change.userId}: ${e instanceof Error ? e.message : "Unknown error"}`);
    }
  }

  return { applied, errors };
}

export async function adminCreateBuyIntent(data: {
  buyerId: string;
  product: string;
  quantity: string;
  budgetRange: string;
  deliveryRequirements?: string;
  notes?: string;
}) {
  const buyer = await prisma.user.findUnique({ where: { id: data.buyerId } });
  if (!buyer || buyer.role !== "BUYER") {
    throw new Error("Invalid buyer — user must have role BUYER");
  }
  if (buyer.status !== "ACTIVE") {
    throw new Error("Buyer account is not active");
  }

  return prisma.buyIntent.create({
    data: {
      buyerId: data.buyerId,
      product: data.product,
      quantity: data.quantity,
      budgetRange: data.budgetRange,
      deliveryRequirements: data.deliveryRequirements,
      notes: data.notes,
    },
    include: {
      buyer: { select: { id: true, name: true, companyName: true } },
    },
  });
}

export async function adminCreateSellIntent(data: {
  sellerId: string;
  product: string;
  capacity: string;
  priceRange: string;
  shippingCapability?: string;
  notes?: string;
}) {
  const seller = await prisma.user.findUnique({ where: { id: data.sellerId } });
  if (!seller || seller.role !== "SELLER") {
    throw new Error("Invalid seller — user must have role SELLER");
  }
  if (seller.status !== "ACTIVE") {
    throw new Error("Seller account is not active");
  }

  return prisma.sellIntent.create({
    data: {
      sellerId: data.sellerId,
      product: data.product,
      capacity: data.capacity,
      priceRange: data.priceRange,
      shippingCapability: data.shippingCapability,
      notes: data.notes,
    },
    include: {
      seller: { select: { id: true, name: true, companyName: true } },
    },
  });
}
