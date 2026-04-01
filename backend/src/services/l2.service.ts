import prisma from "../utils/prisma";
import { UserStatus, IntentStatus } from "@prisma/client";
import { deleteUserCascade } from "./user.service";

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function getStats(l2UserId: string) {
  const memberIds = await prisma.user
    .findMany({ where: { l2GroupId: l2UserId }, select: { id: true } })
    .then((m) => m.map((u) => u.id));

  const [totalMembers, pendingBuyIntents, pendingSellIntents, activeOrders] =
    await Promise.all([
      prisma.user.count({ where: { l2GroupId: l2UserId } }),
      prisma.buyIntent.count({
        where: { buyerId: { in: memberIds }, status: "PENDING" },
      }),
      prisma.sellIntent.count({
        where: { sellerId: { in: memberIds }, status: "PENDING" },
      }),
      prisma.order.count({
        where: {
          OR: [
            { buyerId: { in: memberIds } },
            { sellerId: { in: memberIds } },
          ],
          status: { notIn: ["COMPLETED", "CANCELLED"] },
        },
      }),
    ]);

  return { totalMembers, pendingBuyIntents, pendingSellIntents, activeOrders };
}

export async function getRecentActivity(l2UserId: string) {
  const memberIds = await prisma.user
    .findMany({ where: { l2GroupId: l2UserId }, select: { id: true } })
    .then((m) => m.map((u) => u.id));

  const buyIntents = await prisma.buyIntent.findMany({
    where: { buyerId: { in: memberIds } },
    include: { buyer: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const sellIntents = await prisma.sellIntent.findMany({
    where: { sellerId: { in: memberIds } },
    include: { seller: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const combined = [
    ...buyIntents.map((i) => ({
      id: i.id,
      type: "buy" as const,
      product: i.product,
      memberName: i.buyer.name,
      createdAt: i.createdAt,
    })),
    ...sellIntents.map((i) => ({
      id: i.id,
      type: "sell" as const,
      product: i.product,
      memberName: i.seller.name,
      createdAt: i.createdAt,
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5);

  return combined;
}

// ─── Buy Intents ──────────────────────────────────────────────────────────────

export async function listBuyIntents(l2UserId: string) {
  const memberIds = await prisma.user
    .findMany({ where: { l2GroupId: l2UserId }, select: { id: true } })
    .then((m) => m.map((u) => u.id));

  return prisma.buyIntent.findMany({
    where: { buyerId: { in: memberIds } },
    include: {
      buyer: { select: { id: true, name: true, companyName: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createBuyIntent(
  l2UserId: string,
  data: {
    buyerId: string;
    product: string;
    quantity: string;
    budgetRange: string;
    deliveryRequirements?: string;
    notes?: string;
  }
) {
  const buyer = await prisma.user.findUnique({ where: { id: data.buyerId } });
  if (!buyer || buyer.l2GroupId !== l2UserId || buyer.role !== "BUYER") {
    throw new Error("Invalid buyer — must be a BUYER under this L2 group");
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

export async function updateBuyIntent(
  l2UserId: string,
  intentId: string,
  data: {
    product?: string;
    quantity?: string;
    budgetRange?: string;
    deliveryRequirements?: string;
    notes?: string;
  }
) {
  const intent = await prisma.buyIntent.findUnique({
    where: { id: intentId },
    include: { buyer: { select: { l2GroupId: true } } },
  });
  if (!intent || intent.buyer.l2GroupId !== l2UserId) {
    throw new Error("Intent not found");
  }
  if (intent.status !== "PENDING") {
    throw new Error("Can only edit PENDING intents");
  }

  return prisma.buyIntent.update({
    where: { id: intentId },
    data,
    include: {
      buyer: { select: { id: true, name: true, companyName: true } },
    },
  });
}

export async function deleteBuyIntent(l2UserId: string, intentId: string) {
  const intent = await prisma.buyIntent.findUnique({
    where: { id: intentId },
    include: { buyer: { select: { l2GroupId: true } } },
  });
  if (!intent || intent.buyer.l2GroupId !== l2UserId) {
    throw new Error("Intent not found");
  }
  if (intent.status !== "PENDING") {
    throw new Error("Can only delete PENDING intents");
  }

  await prisma.buyIntent.delete({ where: { id: intentId } });
  return { message: "Buy intent deleted" };
}

// ─── Sell Intents ─────────────────────────────────────────────────────────────

export async function listSellIntents(l2UserId: string) {
  const memberIds = await prisma.user
    .findMany({ where: { l2GroupId: l2UserId }, select: { id: true } })
    .then((m) => m.map((u) => u.id));

  return prisma.sellIntent.findMany({
    where: { sellerId: { in: memberIds } },
    include: {
      seller: { select: { id: true, name: true, companyName: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createSellIntent(
  l2UserId: string,
  data: {
    sellerId: string;
    product: string;
    capacity: string;
    priceRange: string;
    shippingCapability?: string;
    notes?: string;
  }
) {
  const seller = await prisma.user.findUnique({ where: { id: data.sellerId } });
  if (!seller || seller.l2GroupId !== l2UserId || seller.role !== "SELLER") {
    throw new Error("Invalid seller — must be a SELLER under this L2 group");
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

export async function updateSellIntent(
  l2UserId: string,
  intentId: string,
  data: {
    product?: string;
    capacity?: string;
    priceRange?: string;
    shippingCapability?: string;
    notes?: string;
  }
) {
  const intent = await prisma.sellIntent.findUnique({
    where: { id: intentId },
    include: { seller: { select: { l2GroupId: true } } },
  });
  if (!intent || intent.seller.l2GroupId !== l2UserId) {
    throw new Error("Intent not found");
  }
  if (intent.status !== "PENDING") {
    throw new Error("Can only edit PENDING intents");
  }

  return prisma.sellIntent.update({
    where: { id: intentId },
    data,
    include: {
      seller: { select: { id: true, name: true, companyName: true } },
    },
  });
}

export async function deleteSellIntent(l2UserId: string, intentId: string) {
  const intent = await prisma.sellIntent.findUnique({
    where: { id: intentId },
    include: { seller: { select: { l2GroupId: true } } },
  });
  if (!intent || intent.seller.l2GroupId !== l2UserId) {
    throw new Error("Intent not found");
  }
  if (intent.status !== "PENDING") {
    throw new Error("Can only delete PENDING intents");
  }

  await prisma.sellIntent.delete({ where: { id: intentId } });
  return { message: "Sell intent deleted" };
}

// ─── Orders (read-only for L2) ───────────────────────────────────────────────

export async function listOrders(l2UserId: string, view: "all" | "orders" | "intents" = "all") {
  const memberIds = await prisma.user
    .findMany({ where: { l2GroupId: l2UserId }, select: { id: true } })
    .then((m) => m.map((u) => u.id));

  const orders = view === "intents" ? [] : await prisma.order.findMany({
    where: {
      OR: [
        { buyerId: { in: memberIds } },
        { sellerId: { in: memberIds } },
      ],
    },
    include: {
      buyIntent: { select: { product: true } },
      buyer: { select: { id: true, name: true, companyName: true } },
      seller: { select: { id: true, name: true, companyName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const mappedOrders = orders.map((o) => {
    const buyerIsSub = memberIds.includes(o.buyerId);
    const sellerIsSub = memberIds.includes(o.sellerId);
    return {
      id: o.id,
      product: o.buyIntent.product,
      status: o.status,
      createdAt: o.createdAt,
      subAccount: buyerIsSub ? o.buyer : o.seller,
      subRole: buyerIsSub ? ("BUYER" as const) : ("SELLER" as const),
      bothSidesAreSub: buyerIsSub && sellerIsSub,
    };
  });

  let pendingIntents: {
    id: string;
    type: "buy" | "sell";
    product: string;
    memberName: string;
    memberCompany: string | null;
    status: string;
    createdAt: Date;
  }[] = [];

  if (view === "all" || view === "intents") {
    const [pendingBuy, pendingSell] = await Promise.all([
      prisma.buyIntent.findMany({
        where: { status: "PENDING", buyerId: { in: memberIds } },
        include: { buyer: { select: { name: true, companyName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.sellIntent.findMany({
        where: { status: "PENDING", sellerId: { in: memberIds } },
        include: { seller: { select: { name: true, companyName: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    pendingIntents = [
      ...pendingBuy.map((i) => ({
        id: i.id,
        type: "buy" as const,
        product: i.product,
        memberName: i.buyer.name,
        memberCompany: i.buyer.companyName,
        status: i.status,
        createdAt: i.createdAt,
      })),
      ...pendingSell.map((i) => ({
        id: i.id,
        type: "sell" as const,
        product: i.product,
        memberName: i.seller.name,
        memberCompany: i.seller.companyName,
        status: i.status,
        createdAt: i.createdAt,
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  return { orders: mappedOrders, pendingIntents };
}

export async function getOrderDetail(l2UserId: string, orderId: string) {
  const memberIds = await prisma.user
    .findMany({ where: { l2GroupId: l2UserId }, select: { id: true } })
    .then((m) => m.map((u) => u.id));

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyIntent: true,
      sellIntent: true,
      buyer: { select: { id: true, name: true, companyName: true } },
      seller: { select: { id: true, name: true, companyName: true } },
      checklist: {
        include: { updatedBy: { select: { id: true, name: true } } },
      },
    },
  });

  if (!order) throw new Error("Order not found");

  const buyerIsSub = memberIds.includes(order.buyerId);
  const sellerIsSub = memberIds.includes(order.sellerId);

  if (!buyerIsSub && !sellerIsSub) {
    throw new Error("Access denied");
  }

  // Determine which side the sub is on for checklist redaction
  const viewerSide = buyerIsSub ? "BUYER" : "SELLER";

  // Redact checklist same as buyer/seller views
  let redactedChecklist = order.checklist;
  if (order.checklist) {
    if (viewerSide === "BUYER") {
      redactedChecklist = {
        ...order.checklist,
        companyInfoSeller: order.checklist.companyInfoSeller
          ? "Provided"
          : "Not yet provided",
        adminNotes: null,
      };
    } else {
      redactedChecklist = {
        ...order.checklist,
        companyInfoBuyer: order.checklist.companyInfoBuyer
          ? "Provided"
          : "Not yet provided",
        adminNotes: null,
      };
    }
  }

  return {
    id: order.id,
    status: order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    buyIntent: buyerIsSub ? order.buyIntent : {
      id: order.buyIntent.id,
      product: order.buyIntent.product,
      quantity: order.buyIntent.quantity,
      budgetRange: order.buyIntent.budgetRange,
      status: order.buyIntent.status,
    },
    sellIntent: sellerIsSub ? order.sellIntent : {
      id: order.sellIntent.id,
      product: order.sellIntent.product,
      capacity: order.sellIntent.capacity,
      priceRange: order.sellIntent.priceRange,
      status: order.sellIntent.status,
    },
    subAccount: buyerIsSub ? order.buyer : order.seller,
    subRole: viewerSide,
    checklist: redactedChecklist,
    // Hide the other party
    buyer: buyerIsSub ? order.buyer : undefined,
    seller: sellerIsSub ? order.seller : undefined,
  };
}

export async function getMembers(l2UserId: string) {
  const members = await prisma.user.findMany({
    where: { l2GroupId: l2UserId },
    select: {
      id: true, email: true, name: true, role: true, companyName: true,
      status: true, createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return members;
}

export async function getMemberDetail(l2UserId: string, memberId: string) {
  const member = await prisma.user.findUnique({
    where: { id: memberId },
    select: {
      id: true, email: true, name: true, role: true, companyName: true,
      operationLocation: true, businessSector: true, companyWebsite: true,
      status: true, createdAt: true,
    },
  });

  if (!member) throw new Error("Member not found");
  // Verify ownership — must check l2GroupId via a separate query since select doesn't include it
  const full = await prisma.user.findUnique({ where: { id: memberId }, select: { l2GroupId: true } });
  if (full?.l2GroupId !== l2UserId) throw new Error("Member not found");

  return member;
}

export async function updateMember(
  l2UserId: string,
  memberId: string,
  data: {
    name?: string;
    companyName?: string;
    operationLocation?: string;
    businessSector?: string;
    companyWebsite?: string;
    status?: UserStatus;
  }
) {
  // Verify ownership
  const member = await prisma.user.findUnique({ where: { id: memberId } });
  if (!member || member.l2GroupId !== l2UserId) throw new Error("Member not found");

  const updated = await prisma.user.update({
    where: { id: memberId },
    data,
    select: {
      id: true, email: true, name: true, role: true, companyName: true,
      operationLocation: true, businessSector: true, companyWebsite: true,
      status: true, createdAt: true,
    },
  });
  return updated;
}

export async function deleteMember(l2UserId: string, memberId: string) {
  // Verify ownership
  const member = await prisma.user.findUnique({ where: { id: memberId } });
  if (!member || member.l2GroupId !== l2UserId) throw new Error("Member not found");

  // Check for IN_PROGRESS orders
  const activeOrders = await prisma.order.findMany({
    where: {
      OR: [{ buyerId: memberId }, { sellerId: memberId }],
      status: { in: ["IN_PROGRESS", "MEETING_SCHEDULED"] },
    },
  });

  if (activeOrders.length > 0) {
    throw new Error("Cannot delete member with active orders. Please contact admin.");
  }

  return deleteUserCascade(memberId, { force: false });
}
