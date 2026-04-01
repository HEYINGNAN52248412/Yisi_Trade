import prisma from "../utils/prisma";
import { OrderStatus } from "@prisma/client";
import { distributeCreditForOrder, revokeCreditForOrder } from "./tradeCredit.service";

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  MATCHED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["MEETING_SCHEDULED", "COMPLETED", "CANCELLED"],
  MEETING_SCHEDULED: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
  COMPLETED: ["IN_PROGRESS"],
  CANCELLED: [],
};

export async function matchOrder(buyIntentId: string, sellIntentId: string) {
  return prisma.$transaction(async (tx) => {
    const buyIntent = await tx.buyIntent.findUnique({ where: { id: buyIntentId } });
    if (!buyIntent) throw new Error("Buy intent not found");
    if (buyIntent.status !== "PENDING") throw new Error("Buy intent is not in PENDING status");

    const sellIntent = await tx.sellIntent.findUnique({ where: { id: sellIntentId } });
    if (!sellIntent) throw new Error("Sell intent not found");
    if (sellIntent.status !== "PENDING") throw new Error("Sell intent is not in PENDING status");

    const order = await tx.order.create({
      data: {
        buyIntentId,
        sellIntentId,
        buyerId: buyIntent.buyerId,
        sellerId: sellIntent.sellerId,
        status: "MATCHED",
      },
    });

    await tx.buyIntent.update({
      where: { id: buyIntentId },
      data: { status: "MATCHED" },
    });

    await tx.sellIntent.update({
      where: { id: sellIntentId },
      data: { status: "MATCHED" },
    });

    const checklist = await tx.checklist.create({
      data: {
        orderId: order.id,
      },
    });

    const fullOrder = await tx.order.findUnique({
      where: { id: order.id },
      include: {
        buyIntent: true,
        sellIntent: true,
        buyer: { select: { id: true, name: true, email: true, companyName: true } },
        seller: { select: { id: true, name: true, email: true, companyName: true } },
        checklist: true,
      },
    });

    return fullOrder;
  });
}

export async function listOrders(userId: string, role: string) {
  if (role === "ADMIN") {
    return prisma.order.findMany({
      include: {
        buyIntent: true,
        sellIntent: true,
        buyer: { select: { id: true, name: true, email: true, companyName: true } },
        seller: { select: { id: true, name: true, email: true, companyName: true } },
        checklist: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  if (role === "BUYER") {
    const orders = await prisma.order.findMany({
      where: { buyerId: userId },
      include: {
        buyIntent: true,
        sellIntent: {
          select: { id: true, product: true, capacity: true, priceRange: true, status: true },
        },
        buyer: { select: { id: true, name: true, email: true, companyName: true } },
        checklist: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return orders;
  }

  // SELLER
  const orders = await prisma.order.findMany({
    where: { sellerId: userId },
    include: {
      buyIntent: {
        select: { id: true, product: true, quantity: true, budgetRange: true, status: true },
      },
      sellIntent: true,
      seller: { select: { id: true, name: true, email: true, companyName: true } },
      checklist: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return orders;
}

export async function getOrder(id: string, userId: string, role: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      buyIntent: true,
      sellIntent: true,
      buyer: { select: { id: true, name: true, email: true, companyName: true } },
      seller: { select: { id: true, name: true, email: true, companyName: true } },
      checklist: true,
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          sender: { select: { id: true, name: true, role: true } },
          recipient: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!order) throw new Error("Order not found");

  if (role === "ADMIN") {
    return order;
  }

  if (role === "BUYER") {
    if (order.buyerId !== userId) throw new Error("Access denied");
    // Filter messages: buyer can only see messages involving them
    const filteredMessages = order.messages.filter(
      (m) => m.senderId === userId || m.recipientId === userId
    );
    // Limit sellIntent to same fields as listOrders; hide seller identity
    const { id: siId, product: siProduct, capacity, priceRange, status: siStatus } = order.sellIntent;
    return {
      ...order,
      sellIntent: { id: siId, product: siProduct, capacity, priceRange, status: siStatus },
      seller: undefined,
      messages: filteredMessages,
    };
  }

  // SELLER
  if (order.sellerId !== userId) throw new Error("Access denied");
  const filteredMessages = order.messages.filter(
    (m) => m.senderId === userId || m.recipientId === userId
  );
  // Limit buyIntent to same fields as listOrders; hide buyer identity
  const { id: biId, product: biProduct, quantity, budgetRange, status: biStatus } = order.buyIntent;
  return {
    ...order,
    buyIntent: { id: biId, product: biProduct, quantity, budgetRange, status: biStatus },
    buyer: undefined,
    messages: filteredMessages,
  };
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new Error("Order not found");

  const validNext = VALID_TRANSITIONS[order.status];
  if (!validNext.includes(status)) {
    throw new Error(
      `Invalid status transition from ${order.status} to ${status}`
    );
  }

  const previousStatus = order.status;

  const updated = await prisma.order.update({
    where: { id },
    data: { status },
    include: {
      buyIntent: true,
      sellIntent: true,
      buyer: { select: { id: true, name: true, email: true, companyName: true } },
      seller: { select: { id: true, name: true, email: true, companyName: true } },
      checklist: true,
    },
  });

  // Distribute credits when completed, revoke if moving away from completed
  if (status === "COMPLETED") {
    await distributeCreditForOrder(id);
  } else if (previousStatus === "COMPLETED") {
    await revokeCreditForOrder(id);
  }

  return updated;
}

export async function updateChecklist(
  orderId: string,
  data: {
    paymentMethod?: string;
    paymentStatus?: "PENDING" | "AGREED" | "DISPUTED";
    shippingPayment?: string;
    shippingStatus?: "PENDING" | "AGREED" | "DISPUTED";
    companyInfoBuyer?: string;
    companyInfoSeller?: string;
    risksChallenges?: string;
    adminNotes?: string;
  },
  adminUserId: string
) {
  const checklist = await prisma.checklist.findUnique({
    where: { orderId },
  });
  if (!checklist) throw new Error("Checklist not found for this order");

  const updated = await prisma.checklist.update({
    where: { orderId },
    data: {
      ...data,
      updatedById: adminUserId,
    },
  });

  return updated;
}

export async function unmatchOrder(id: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { checklist: true },
    });
    if (!order) throw new Error("Order not found");
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      throw new Error("Cannot unmatch a completed or cancelled order");
    }

    await tx.buyIntent.update({
      where: { id: order.buyIntentId },
      data: { status: "PENDING" },
    });

    await tx.sellIntent.update({
      where: { id: order.sellIntentId },
      data: { status: "PENDING" },
    });

    if (order.checklist) {
      await tx.checklist.delete({ where: { orderId: id } });
    }

    await tx.message.deleteMany({ where: { orderId: id } });
    await tx.tradeCredit.deleteMany({ where: { orderId: id } });

    await tx.order.delete({ where: { id } });

    return { message: "Order unmatched successfully" };
  });
}

export async function deleteOrder(id: string, options: { force?: boolean } = {}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { checklist: true },
    });
    if (!order) throw new Error("Order not found");

    const isActive = order.status === "IN_PROGRESS" || order.status === "MEETING_SCHEDULED";
    if (isActive && !options.force) {
      throw new Error("Order is in progress. Set force: true to delete.");
    }

    const revertIntents =
      order.status !== "COMPLETED" && order.status !== "CANCELLED";

    if (order.checklist) {
      await tx.checklist.delete({ where: { orderId: id } });
    }

    await tx.message.deleteMany({ where: { orderId: id } });
    await tx.tradeCredit.deleteMany({ where: { orderId: id } });

    await tx.order.delete({ where: { id } });

    if (revertIntents) {
      await tx.buyIntent.update({
        where: { id: order.buyIntentId },
        data: { status: "PENDING" },
      });
      await tx.sellIntent.update({
        where: { id: order.sellIntentId },
        data: { status: "PENDING" },
      });
    }

    return { message: "Order deleted successfully" };
  });
}

export async function getChecklist(orderId: string, userId: string, role: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      checklist: {
        include: {
          updatedBy: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!order) throw new Error("Order not found");

  if (role !== "ADMIN" && order.buyerId !== userId && order.sellerId !== userId) {
    throw new Error("Access denied");
  }

  if (!order.checklist) throw new Error("Checklist not found");

  if (role === "ADMIN") {
    return order.checklist;
  }

  if (role === "BUYER") {
    return {
      ...order.checklist,
      companyInfoSeller: order.checklist.companyInfoSeller
        ? "Provided"
        : "Not yet provided",
      adminNotes: undefined,
    };
  }

  // SELLER
  return {
    ...order.checklist,
    companyInfoBuyer: order.checklist.companyInfoBuyer
      ? "Provided"
      : "Not yet provided",
    adminNotes: undefined,
  };
}
