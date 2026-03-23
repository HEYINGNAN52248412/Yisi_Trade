import prisma from "../utils/prisma";

export async function deleteBuyIntent(id: string, userId: string, role: string) {
  const intent = await prisma.buyIntent.findUnique({ where: { id } });
  if (!intent) throw new Error("Buy intent not found");

  if (role !== "ADMIN" && intent.buyerId !== userId) {
    throw new Error("Access denied");
  }

  if (intent.status === "MATCHED") {
    throw new Error("This intent is matched to an order. Unmatch the order first.");
  }

  await prisma.buyIntent.delete({ where: { id } });
  return { message: "Buy intent deleted" };
}

export async function deleteSellIntent(id: string, userId: string, role: string) {
  const intent = await prisma.sellIntent.findUnique({ where: { id } });
  if (!intent) throw new Error("Sell intent not found");

  if (role !== "ADMIN" && intent.sellerId !== userId) {
    throw new Error("Access denied");
  }

  if (intent.status === "MATCHED") {
    throw new Error("This intent is matched to an order. Unmatch the order first.");
  }

  await prisma.sellIntent.delete({ where: { id } });
  return { message: "Sell intent deleted" };
}

export async function createBuyIntent(
  buyerId: string,
  data: {
    product: string;
    quantity: string;
    budgetRange: string;
    deliveryRequirements?: string;
    notes?: string;
  }
) {
  const intent = await prisma.buyIntent.create({
    data: {
      buyerId,
      product: data.product,
      quantity: data.quantity,
      budgetRange: data.budgetRange,
      deliveryRequirements: data.deliveryRequirements,
      notes: data.notes,
      status: "PENDING",
    },
  });
  return intent;
}

export async function listBuyIntents(userId: string, role: string) {
  if (role === "ADMIN") {
    return prisma.buyIntent.findMany({
      include: {
        buyer: {
          select: { id: true, name: true, email: true, companyName: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // BUYER sees only their own
  return prisma.buyIntent.findMany({
    where: { buyerId: userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getBuyIntent(id: string, userId: string, role: string) {
  const intent = await prisma.buyIntent.findUnique({
    where: { id },
    include: {
      buyer: {
        select: { id: true, name: true, email: true, companyName: true },
      },
    },
  });

  if (!intent) {
    throw new Error("Buy intent not found");
  }

  if (role !== "ADMIN" && intent.buyerId !== userId) {
    throw new Error("Access denied");
  }

  return intent;
}

export async function createSellIntent(
  sellerId: string,
  data: {
    product: string;
    capacity: string;
    priceRange: string;
    shippingCapability?: string;
    notes?: string;
  }
) {
  const intent = await prisma.sellIntent.create({
    data: {
      sellerId,
      product: data.product,
      capacity: data.capacity,
      priceRange: data.priceRange,
      shippingCapability: data.shippingCapability,
      notes: data.notes,
      status: "PENDING",
    },
  });
  return intent;
}

export async function listSellIntents(userId: string, role: string) {
  if (role === "ADMIN") {
    return prisma.sellIntent.findMany({
      include: {
        seller: {
          select: { id: true, name: true, email: true, companyName: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // SELLER sees only their own
  return prisma.sellIntent.findMany({
    where: { sellerId: userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getSellIntent(id: string, userId: string, role: string) {
  const intent = await prisma.sellIntent.findUnique({
    where: { id },
    include: {
      seller: {
        select: { id: true, name: true, email: true, companyName: true },
      },
    },
  });

  if (!intent) {
    throw new Error("Sell intent not found");
  }

  if (role !== "ADMIN" && intent.sellerId !== userId) {
    throw new Error("Access denied");
  }

  return intent;
}
