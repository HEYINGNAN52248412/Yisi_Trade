import prisma from "../utils/prisma";

export async function sendMessage(
  senderId: string,
  senderRole: string,
  data: {
    recipientId?: string;
    content: string;
    orderId?: string;
  }
) {
  let recipientId = data.recipientId;

  if (senderRole === "ADMIN") {
    // Admin must specify a recipientId
    if (!recipientId) {
      throw new Error("Admin must specify a recipientId");
    }
  } else {
    // Buyer/Seller: cannot message each other directly
    if (recipientId) {
      const recipient = await prisma.user.findUnique({
        where: { id: recipientId },
        select: { role: true },
      });
      if (!recipient) throw new Error("Recipient not found");

      // Buyer cannot message seller and vice versa
      if (
        (senderRole === "BUYER" && recipient.role === "SELLER") ||
        (senderRole === "SELLER" && recipient.role === "BUYER")
      ) {
        throw new Error("Direct messaging between buyers and sellers is not allowed");
      }
    } else {
      // Auto-resolve to admin: use invitedBy or first admin
      const sender = await prisma.user.findUnique({
        where: { id: senderId },
        select: { invitedById: true },
      });

      if (sender?.invitedById) {
        recipientId = sender.invitedById;
      } else {
        const admin = await prisma.user.findFirst({
          where: { role: "ADMIN" },
          select: { id: true },
          orderBy: { createdAt: "asc" },
        });
        if (!admin) throw new Error("No admin available to receive messages");
        recipientId = admin.id;
      }
    }
  }

  const message = await prisma.message.create({
    data: {
      senderId,
      recipientId,
      content: data.content,
      orderId: data.orderId,
    },
    include: {
      sender: { select: { id: true, name: true, role: true } },
      recipient: { select: { id: true, name: true, role: true } },
    },
  });

  return message;
}

interface ConversationGroup {
  partnerId: string;
  partnerName: string;
  partnerEmail: string;
  unreadCount: number;
  messages: Array<{
    id: string;
    senderId: string;
    recipientId: string;
    content: string;
    read: boolean;
    orderId: string | null;
    createdAt: Date;
    sender: { id: string; name: string; role: string };
    recipient: { id: string; name: string; role: string };
  }>;
}

export async function listMessages(userId: string, orderId?: string) {
  const whereClause: {
    OR: Array<{ senderId: string } | { recipientId: string }>;
    orderId?: string;
  } = {
    OR: [{ senderId: userId }, { recipientId: userId }],
  };

  if (orderId) {
    whereClause.orderId = orderId;
  }

  const messages = await prisma.message.findMany({
    where: whereClause,
    orderBy: { createdAt: "asc" },
    include: {
      sender: { select: { id: true, name: true, email: true, role: true } },
      recipient: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  // Mark unread messages addressed to this user as read
  await prisma.message.updateMany({
    where: {
      recipientId: userId,
      read: false,
      ...(orderId ? { orderId } : {}),
    },
    data: { read: true },
  });

  // Group by conversation partner
  const groupMap = new Map<string, ConversationGroup>();

  for (const msg of messages) {
    const isFromMe = msg.senderId === userId;
    const partner = isFromMe ? msg.recipient : msg.sender;
    const partnerId = partner.id;

    if (!groupMap.has(partnerId)) {
      const partnerEmail = isFromMe ? msg.recipient.email : msg.sender.email;
      groupMap.set(partnerId, {
        partnerId,
        partnerName: partner.name,
        partnerEmail,
        unreadCount: 0,
        messages: [],
      });
    }

    const group = groupMap.get(partnerId)!;
    group.messages.push({
      id: msg.id,
      senderId: msg.senderId,
      recipientId: msg.recipientId,
      content: msg.content,
      read: msg.read,
      orderId: msg.orderId,
      createdAt: msg.createdAt,
      sender: { id: msg.sender.id, name: msg.sender.name, role: msg.sender.role },
      recipient: { id: msg.recipient.id, name: msg.recipient.name, role: msg.recipient.role },
    });

    // Count messages that were unread and addressed to this user
    if (msg.recipientId === userId && !msg.read) {
      group.unreadCount++;
    }
  }

  return Array.from(groupMap.values());
}

export async function getUnreadCount(userId: string) {
  const count = await prisma.message.count({
    where: {
      recipientId: userId,
      read: false,
    },
  });
  return count;
}
