import client from "./client";
import type { Conversation, MessageItem } from "../types";

export async function getMessages(orderId?: string): Promise<Conversation[]> {
  const params = orderId ? { orderId } : {};
  const res = await client.get("/messages", { params });
  return res.data.data;
}

export async function sendMessage(data: {
  recipientId?: string;
  content: string;
  orderId?: string;
}): Promise<MessageItem> {
  const res = await client.post("/messages", data);
  return res.data.data;
}

export async function getUnreadCount(): Promise<number> {
  const res = await client.get("/messages/unread-count");
  return res.data.data.unreadCount;
}
