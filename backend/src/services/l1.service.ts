import prisma from "../utils/prisma";

export async function getStats(l1UserId: string) {
  const [totalL2Groups, totalDirectMembers, totalIndirectMembers, totalTradeCredits] =
    await Promise.all([
      prisma.user.count({
        where: { l1ReferrerId: l1UserId, role: "L2_GROUP" },
      }),
      prisma.user.count({
        where: {
          l1ReferrerId: l1UserId,
          role: { in: ["BUYER", "SELLER"] },
          l2GroupId: null,
        },
      }),
      prisma.user.count({
        where: {
          role: { in: ["BUYER", "SELLER"] },
          l2Group: { l1ReferrerId: l1UserId },
        },
      }),
      prisma.tradeCredit.count({
        where: { userId: l1UserId },
      }),
    ]);

  // Active orders where any party is downstream of this L1
  const activeOrders = await prisma.order.count({
    where: {
      status: { notIn: ["COMPLETED", "CANCELLED"] },
      OR: [
        { buyer: { l1ReferrerId: l1UserId } },
        { seller: { l1ReferrerId: l1UserId } },
        { buyer: { l2Group: { l1ReferrerId: l1UserId } } },
        { seller: { l2Group: { l1ReferrerId: l1UserId } } },
      ],
    },
  });

  return {
    totalL2Groups,
    totalDirectMembers,
    totalIndirectMembers,
    totalTradeCredits,
    activeOrders,
  };
}

export async function getDownstream(l1UserId: string) {
  // Get all L2 groups under this L1, with their members
  const l2Groups = await prisma.user.findMany({
    where: { l1ReferrerId: l1UserId, role: "L2_GROUP" },
    select: {
      id: true,
      name: true,
      companyName: true,
      status: true,
      createdAt: true,
      l2Members: {
        select: {
          id: true,
          name: true,
          companyName: true,
          role: true,
          status: true,
        },
      },
      tradeCredits: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Get direct members (buyers/sellers under this L1 without an L2 in between)
  const directMembers = await prisma.user.findMany({
    where: {
      l1ReferrerId: l1UserId,
      role: { in: ["BUYER", "SELLER"] },
      l2GroupId: null,
    },
    select: {
      id: true,
      name: true,
      companyName: true,
      role: true,
      status: true,
      createdAt: true,
      tradeCredits: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Also fetch trade credits for each L2 member
  const l2MemberIds = l2Groups.flatMap((g) => g.l2Members.map((m) => m.id));
  const memberCredits = l2MemberIds.length > 0
    ? await prisma.tradeCredit.groupBy({
        by: ["userId"],
        where: { userId: { in: l2MemberIds } },
        _count: true,
      })
    : [];
  const memberCreditMap = new Map(memberCredits.map((c) => [c.userId, c._count]));

  return {
    l2Groups: l2Groups.map((g) => ({
      id: g.id,
      name: g.name,
      companyName: g.companyName,
      status: g.status,
      createdAt: g.createdAt,
      tradeCredits: g.tradeCredits.length,
      members: g.l2Members.map((m) => ({
        id: m.id,
        name: m.name,
        companyName: m.companyName,
        role: m.role,
        status: m.status,
        tradeCredits: memberCreditMap.get(m.id) ?? 0,
      })),
    })),
    directMembers: directMembers.map((m) => ({
      id: m.id,
      name: m.name,
      companyName: m.companyName,
      role: m.role,
      status: m.status,
      createdAt: m.createdAt,
      tradeCredits: m.tradeCredits.length,
    })),
  };
}

export async function listOrders(l1UserId: string, view: "all" | "orders" | "intents" = "all") {
  const orders = view === "intents" ? [] : await prisma.order.findMany({
    where: {
      OR: [
        { buyer: { l1ReferrerId: l1UserId } },
        { seller: { l1ReferrerId: l1UserId } },
        { buyer: { l2Group: { l1ReferrerId: l1UserId } } },
        { seller: { l2Group: { l1ReferrerId: l1UserId } } },
      ],
    },
    include: {
      buyIntent: { select: { product: true } },
      sellIntent: { select: { product: true } },
      buyer: {
        select: {
          id: true, name: true, companyName: true, role: true,
          l1ReferrerId: true, l2Group: { select: { l1ReferrerId: true } },
        },
      },
      seller: {
        select: {
          id: true, name: true, companyName: true, role: true,
          l1ReferrerId: true, l2Group: { select: { l1ReferrerId: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const mappedOrders = orders.map((order) => {
    const buyerIsDownstream =
      order.buyer.l1ReferrerId === l1UserId ||
      order.buyer.l2Group?.l1ReferrerId === l1UserId;
    const sellerIsDownstream =
      order.seller.l1ReferrerId === l1UserId ||
      order.seller.l2Group?.l1ReferrerId === l1UserId;

    const downstream = buyerIsDownstream
      ? { name: order.buyer.name, companyName: order.buyer.companyName, role: "BUYER" as const }
      : { name: order.seller.name, companyName: order.seller.companyName, role: "SELLER" as const };

    return {
      id: order.id,
      product: order.buyIntent.product || order.sellIntent.product,
      status: order.status,
      createdAt: order.createdAt,
      downstream,
      bothSidesDownstream: buyerIsDownstream && sellerIsDownstream,
    };
  });

  // Fetch pending intents from downstream members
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
    const downstreamWhere = {
      OR: [
        { l1ReferrerId: l1UserId },
        { l2Group: { l1ReferrerId: l1UserId } },
      ],
    };

    const [pendingBuy, pendingSell] = await Promise.all([
      prisma.buyIntent.findMany({
        where: { status: "PENDING", buyer: downstreamWhere },
        include: { buyer: { select: { name: true, companyName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.sellIntent.findMany({
        where: { status: "PENDING", seller: downstreamWhere },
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

export async function getOrderDetail(l1UserId: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyIntent: { select: { product: true, quantity: true } },
      sellIntent: { select: { product: true, capacity: true } },
      buyer: {
        select: {
          id: true, name: true, companyName: true, role: true,
          l1ReferrerId: true, l2Group: { select: { l1ReferrerId: true } },
        },
      },
      seller: {
        select: {
          id: true, name: true, companyName: true, role: true,
          l1ReferrerId: true, l2Group: { select: { l1ReferrerId: true } },
        },
      },
      checklist: {
        select: {
          paymentStatus: true,
          shippingStatus: true,
        },
      },
    },
  });

  if (!order) throw new Error("Order not found");

  const buyerIsDownstream =
    order.buyer.l1ReferrerId === l1UserId ||
    order.buyer.l2Group?.l1ReferrerId === l1UserId;
  const sellerIsDownstream =
    order.seller.l1ReferrerId === l1UserId ||
    order.seller.l2Group?.l1ReferrerId === l1UserId;

  if (!buyerIsDownstream && !sellerIsDownstream) {
    throw new Error("Access denied");
  }

  const downstream = buyerIsDownstream
    ? { name: order.buyer.name, companyName: order.buyer.companyName, role: "BUYER" as const }
    : { name: order.seller.name, companyName: order.seller.companyName, role: "SELLER" as const };

  return {
    id: order.id,
    status: order.status,
    product: order.buyIntent.product || order.sellIntent.product,
    quantity: order.buyIntent.quantity,
    capacity: order.sellIntent.capacity,
    createdAt: order.createdAt,
    downstream,
    bothSidesDownstream: buyerIsDownstream && sellerIsDownstream,
    checklist: order.checklist
      ? {
          paymentStatus: order.checklist.paymentStatus,
          shippingStatus: order.checklist.shippingStatus,
        }
      : null,
  };
}
