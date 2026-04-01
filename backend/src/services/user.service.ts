import prisma from "../utils/prisma";
import { hashPassword, stripPasswordHash, comparePassword } from "./auth.service";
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
  l1ReferrerId?: string | null;
  l2GroupId?: string | null;
}) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error("Email already registered");

  // Validation for organizational fields
  if (data.role === "L1_REFERRER") {
    if (data.l1ReferrerId || data.l2GroupId) {
      throw new Error("L1_REFERRER cannot be placed under another L1 or L2");
    }
  }
  if (data.role === "L2_GROUP") {
    if (data.l2GroupId) {
      throw new Error("L2_GROUP cannot be placed under another L2");
    }
    if (data.l1ReferrerId) {
      const l1User = await prisma.user.findUnique({ where: { id: data.l1ReferrerId } });
      if (!l1User || l1User.role !== "L1_REFERRER") {
        throw new Error("Invalid L1 referrer");
      }
    }
  }
  if (data.role === "BUYER" || data.role === "SELLER") {
    if (data.l1ReferrerId) {
      const l1User = await prisma.user.findUnique({ where: { id: data.l1ReferrerId } });
      if (!l1User || l1User.role !== "L1_REFERRER") {
        throw new Error("Invalid L1 referrer");
      }
    }
    if (data.l2GroupId) {
      const l2User = await prisma.user.findUnique({ where: { id: data.l2GroupId } });
      if (!l2User || l2User.role !== "L2_GROUP") {
        throw new Error("Invalid L2 group");
      }
    }
  }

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
      l1ReferrerId: data.l1ReferrerId || null,
      l2GroupId: data.l2GroupId || null,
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
      l1Referrer: { select: { id: true, name: true, email: true } },
      l2Group: { select: { id: true, name: true, email: true } },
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

export async function deleteUserCascade(
  userId: string,
  options: { force?: boolean } = {}
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    // Find all orders involving this user
    const orders = await tx.order.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
      include: {
        checklist: true,
        buyIntent: { select: { id: true, product: true } },
        sellIntent: { select: { id: true, product: true } },
      },
    });

    // Check for IN_PROGRESS or MEETING_SCHEDULED orders
    const blockingOrders = orders.filter(
      (o) => o.status === "IN_PROGRESS" || o.status === "MEETING_SCHEDULED"
    );

    if (blockingOrders.length > 0 && !options.force) {
      const orderList = blockingOrders
        .map((o) => `${o.id.substring(0, 8)} (${o.status})`)
        .join(", ");
      throw new Error(
        `Cannot delete: user has ${blockingOrders.length} active order(s) [${orderList}]. Admin must handle these first.`
      );
    }

    const orderIds = orders.map((o) => o.id);

    // Delete all messages for orders being deleted (includes messages between other parties about these orders)
    if (orderIds.length > 0) {
      await tx.message.deleteMany({ where: { orderId: { in: orderIds } } });
    }

    // Delete trade credits for orders being deleted
    if (orderIds.length > 0) {
      await tx.tradeCredit.deleteMany({ where: { orderId: { in: orderIds } } });
    }

    // Delete checklists for these orders
    if (orderIds.length > 0) {
      await tx.checklist.deleteMany({ where: { orderId: { in: orderIds } } });
    }

    // Revert the other user's intent to PENDING for active orders
    for (const order of orders) {
      if (order.status === "COMPLETED") continue;
      if (order.buyerId === userId) {
        await tx.sellIntent.update({
          where: { id: order.sellIntentId },
          data: { status: "PENDING" },
        });
      } else {
        await tx.buyIntent.update({
          where: { id: order.buyIntentId },
          data: { status: "PENDING" },
        });
      }
    }

    // Delete all orders involving this user
    if (orderIds.length > 0) {
      await tx.order.deleteMany({ where: { id: { in: orderIds } } });
    }

    // Delete remaining messages where user is sender or recipient
    await tx.message.deleteMany({
      where: { OR: [{ senderId: userId }, { recipientId: userId }] },
    });

    // Delete all buy/sell intents
    await tx.buyIntent.deleteMany({ where: { buyerId: userId } });
    await tx.sellIntent.deleteMany({ where: { sellerId: userId } });

    // Null out updatedById on checklists this user updated (other orders)
    await tx.checklist.updateMany({
      where: { updatedById: userId },
      data: { updatedById: null },
    });

    // Delete invites created by this user
    await tx.invite.deleteMany({ where: { createdById: userId } });

    // Null out usedById on invite used by this user
    await tx.invite.updateMany({
      where: { usedById: userId },
      data: { usedById: null },
    });

    // Null out invitedById on users invited by this user
    await tx.user.updateMany({
      where: { invitedById: userId },
      data: { invitedById: null },
    });

    // Null out l1ReferrerId on users referencing this user as L1
    await tx.user.updateMany({
      where: { l1ReferrerId: userId },
      data: { l1ReferrerId: null },
    });

    // Null out l2GroupId on users referencing this user as L2
    await tx.user.updateMany({
      where: { l2GroupId: userId },
      data: { l2GroupId: null },
    });

    // Delete trade credits for this user
    await tx.tradeCredit.deleteMany({ where: { userId } });

    // Delete the user
    await tx.user.delete({ where: { id: userId } });

    return { message: "User deleted successfully" };
  });
}

export async function deleteAccountWithPassword(userId: string, confirmPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const valid = await comparePassword(confirmPassword, user.passwordHash);
  if (!valid) throw new Error("Incorrect password");

  return deleteUserCascade(userId, { force: false });
}

export async function adminDeleteUser(
  targetUserId: string,
  options: { force?: boolean } = {}
) {
  return deleteUserCascade(targetUserId, options);
}
