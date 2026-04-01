import client from "./client";
import type { BuyIntent, SellIntent } from "../types";

export async function getBuyIntents(): Promise<BuyIntent[]> {
  const res = await client.get("/intents/buy");
  return res.data.data;
}

export async function getBuyIntent(id: string): Promise<BuyIntent> {
  const res = await client.get(`/intents/buy/${id}`);
  return res.data.data;
}

export async function createBuyIntent(data: {
  product: string;
  quantity: string;
  budgetRange: string;
  deliveryRequirements?: string;
  notes?: string;
}): Promise<BuyIntent> {
  const res = await client.post("/intents/buy", data);
  return res.data.data;
}

export async function getSellIntents(): Promise<SellIntent[]> {
  const res = await client.get("/intents/sell");
  return res.data.data;
}

export async function getSellIntent(id: string): Promise<SellIntent> {
  const res = await client.get(`/intents/sell/${id}`);
  return res.data.data;
}

export async function createSellIntent(data: {
  product: string;
  capacity: string;
  priceRange: string;
  shippingCapability?: string;
  notes?: string;
}): Promise<SellIntent> {
  const res = await client.post("/intents/sell", data);
  return res.data.data;
}

export async function deleteBuyIntent(id: string): Promise<{ message: string }> {
  const res = await client.delete(`/intents/buy/${id}`);
  return res.data.data;
}

export async function deleteSellIntent(id: string): Promise<{ message: string }> {
  const res = await client.delete(`/intents/sell/${id}`);
  return res.data.data;
}

export async function adminCreateBuyIntent(data: {
  buyerId: string;
  product: string;
  quantity: string;
  budgetRange: string;
  deliveryRequirements?: string;
  notes?: string;
}): Promise<BuyIntent> {
  const res = await client.post("/admin/users/intents/buy", data);
  return res.data.data;
}

export async function adminCreateSellIntent(data: {
  sellerId: string;
  product: string;
  capacity: string;
  priceRange: string;
  shippingCapability?: string;
  notes?: string;
}): Promise<SellIntent> {
  const res = await client.post("/admin/users/intents/sell", data);
  return res.data.data;
}
