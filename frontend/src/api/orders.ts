import client from "./client";
import type { Order, Checklist, PairingBoardData } from "../types";

export async function getOrders(): Promise<Order[]> {
  const res = await client.get("/orders");
  return res.data.data;
}

export async function getOrder(id: string): Promise<Order> {
  const res = await client.get(`/orders/${id}`);
  return res.data.data;
}

export async function matchOrder(
  buyIntentId: string,
  sellIntentId: string
): Promise<Order> {
  const res = await client.post("/admin/users/orders/match", {
    buyIntentId,
    sellIntentId,
  });
  return res.data.data;
}

export async function updateOrderStatus(
  id: string,
  status: string
): Promise<Order> {
  const res = await client.patch(`/admin/users/orders/${id}`, { status });
  return res.data.data;
}

export async function updateChecklist(
  orderId: string,
  data: Partial<Omit<Checklist, "id" | "orderId" | "updatedAt" | "updatedById" | "updatedBy">>
): Promise<Checklist> {
  const res = await client.patch(
    `/admin/users/orders/${orderId}/checklist`,
    data
  );
  return res.data.data;
}

export async function unmatchOrder(id: string): Promise<{ message: string }> {
  const res = await client.post(`/admin/users/orders/${id}/unmatch`);
  return res.data.data;
}

export async function getChecklist(orderId: string): Promise<Checklist> {
  const res = await client.get(`/orders/${orderId}/checklist`);
  return res.data.data;
}

export async function getPairingBoard(): Promise<PairingBoardData> {
  const res = await client.get("/admin/users/pairing-board");
  return res.data.data;
}

export async function deleteOrderApi(
  id: string,
  options: { confirm: true; force?: boolean }
): Promise<{ message: string }> {
  const res = await client.delete(`/admin/users/orders/${id}`, { data: options });
  return res.data.data;
}
