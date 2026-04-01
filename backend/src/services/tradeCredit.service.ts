import prisma from "../utils/prisma";

export async function distributeCreditForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyer: {
        include: {
          l2Group: { include: { l1Referrer: true } },
          l1Referrer: true,
        },
      },
      seller: {
        include: {
          l2Group: { include: { l1Referrer: true } },
          l1Referrer: true,
        },
      },
    },
  });

  if (!order) throw new Error("Order not found");

  const credits: {
    orderId: string;
    userId: string;
    role: "BUYER" | "SELLER" | "L2_GROUP" | "L1_REFERRER";
    creditType: string;
  }[] = [];

  // Direct credits for buyer and seller
  credits.push({
    orderId,
    userId: order.buyerId,
    role: "BUYER",
    creditType: "DIRECT",
  });
  credits.push({
    orderId,
    userId: order.sellerId,
    role: "SELLER",
    creditType: "DIRECT",
  });

  // L2 group credits
  if (order.buyer.l2GroupId) {
    credits.push({
      orderId,
      userId: order.buyer.l2GroupId,
      role: "L2_GROUP",
      creditType: "L2_GROUP",
    });
  }
  if (order.seller.l2GroupId) {
    credits.push({
      orderId,
      userId: order.seller.l2GroupId,
      role: "L2_GROUP",
      creditType: "L2_GROUP",
    });
  }

  // L1 referrer credits
  const buyerL1 = order.buyer.l1ReferrerId || order.buyer.l2Group?.l1ReferrerId;
  if (buyerL1) {
    credits.push({
      orderId,
      userId: buyerL1,
      role: "L1_REFERRER",
      creditType: "L1_REFERRER",
    });
  }

  const sellerL1 = order.seller.l1ReferrerId || order.seller.l2Group?.l1ReferrerId;
  if (sellerL1) {
    credits.push({
      orderId,
      userId: sellerL1,
      role: "L1_REFERRER",
      creditType: "L1_REFERRER",
    });
  }

  await prisma.tradeCredit.createMany({
    data: credits,
    skipDuplicates: true,
  });
}

export async function revokeCreditForOrder(orderId: string) {
  await prisma.tradeCredit.deleteMany({ where: { orderId } });
}

export async function getCreditsForUser(userId: string) {
  const credits = await prisma.tradeCredit.findMany({
    where: { userId },
    include: {
      order: {
        include: {
          buyIntent: { select: { product: true } },
          sellIntent: { select: { product: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const directCredits = credits.filter((c) => c.creditType === "DIRECT").length;
  const l2Credits = credits.filter((c) => c.creditType === "L2_GROUP").length;
  const l1Credits = credits.filter((c) => c.creditType === "L1_REFERRER").length;

  return {
    totalCredits: credits.length,
    directCredits,
    l2Credits,
    l1Credits,
    credits: credits.map((c) => ({
      id: c.id,
      orderId: c.orderId,
      creditType: c.creditType,
      role: c.role,
      createdAt: c.createdAt,
      order: {
        product: c.order.buyIntent.product || c.order.sellIntent.product,
        status: c.order.status,
        completedDate: c.order.updatedAt,
      },
    })),
  };
}

export async function getCreditSummaryForUser(userId: string) {
  const credits = await prisma.tradeCredit.findMany({
    where: { userId },
  });

  return {
    totalCredits: credits.length,
    directCredits: credits.filter((c) => c.creditType === "DIRECT").length,
    l2Credits: credits.filter((c) => c.creditType === "L2_GROUP").length,
    l1Credits: credits.filter((c) => c.creditType === "L1_REFERRER").length,
  };
}
