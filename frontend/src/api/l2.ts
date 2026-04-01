import client from "./client";
import type { CreditSummary } from "./credits";
import type { User, BuyIntent, SellIntent, Checklist } from "../types";

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface L2Stats {
  totalMembers: number;
  pendingBuyIntents: number;
  pendingSellIntents: number;
  activeOrders: number;
}

export interface L2RecentActivity {
  id: string;
  type: "buy" | "sell";
  product: string;
  memberName: string;
  createdAt: string;
}

export async function getL2Stats(): Promise<L2Stats> {
  const res = await client.get("/l2/stats");
  return res.data.data;
}

export async function getL2RecentActivity(): Promise<L2RecentActivity[]> {
  const res = await client.get("/l2/recent-activity");
  return res.data.data;
}

// ─── Members ──────────────────────────────────────────────────────────────────

export async function getL2Members(): Promise<User[]> {
  const res = await client.get("/l2/members");
  return res.data.data;
}

export async function getL2Member(id: string): Promise<User> {
  const res = await client.get(`/l2/members/${id}`);
  return res.data.data;
}

export async function updateL2Member(
  id: string,
  data: {
    name?: string;
    companyName?: string;
    operationLocation?: string;
    businessSector?: string;
    companyWebsite?: string;
    status?: "ACTIVE" | "DISABLED";
  }
): Promise<User> {
  const res = await client.patch(`/l2/members/${id}`, data);
  return res.data.data;
}

export async function deleteL2Member(id: string): Promise<{ message: string }> {
  const res = await client.delete(`/l2/members/${id}`);
  return res.data.data;
}

export async function getL2MemberCredits(id: string): Promise<CreditSummary> {
  const res = await client.get(`/l2/members/${id}/credits`);
  return res.data.data;
}

// ─── Buy Intents ──────────────────────────────────────────────────────────────

export async function getL2BuyIntents(): Promise<BuyIntent[]> {
  const res = await client.get("/l2/intents/buy");
  return res.data.data;
}

export async function createL2BuyIntent(data: {
  buyerId: string;
  product: string;
  quantity: string;
  budgetRange: string;
  deliveryRequirements?: string;
  notes?: string;
}): Promise<BuyIntent> {
  const res = await client.post("/l2/intents/buy", data);
  return res.data.data;
}

export async function updateL2BuyIntent(
  id: string,
  data: {
    product?: string;
    quantity?: string;
    budgetRange?: string;
    deliveryRequirements?: string;
    notes?: string;
  }
): Promise<BuyIntent> {
  const res = await client.patch(`/l2/intents/buy/${id}`, data);
  return res.data.data;
}

export async function deleteL2BuyIntent(id: string): Promise<{ message: string }> {
  const res = await client.delete(`/l2/intents/buy/${id}`);
  return res.data.data;
}

// ─── Sell Intents ─────────────────────────────────────────────────────────────

export async function getL2SellIntents(): Promise<SellIntent[]> {
  const res = await client.get("/l2/intents/sell");
  return res.data.data;
}

export async function createL2SellIntent(data: {
  sellerId: string;
  product: string;
  capacity: string;
  priceRange: string;
  shippingCapability?: string;
  notes?: string;
}): Promise<SellIntent> {
  const res = await client.post("/l2/intents/sell", data);
  return res.data.data;
}

export async function updateL2SellIntent(
  id: string,
  data: {
    product?: string;
    capacity?: string;
    priceRange?: string;
    shippingCapability?: string;
    notes?: string;
  }
): Promise<SellIntent> {
  const res = await client.patch(`/l2/intents/sell/${id}`, data);
  return res.data.data;
}

export async function deleteL2SellIntent(id: string): Promise<{ message: string }> {
  const res = await client.delete(`/l2/intents/sell/${id}`);
  return res.data.data;
}

// ─── Orders (read-only) ──────────────────────────────────────────────────────

export interface L2OrderListItem {
  id: string;
  product: string;
  status: string;
  createdAt: string;
  subAccount: { id: string; name: string; companyName?: string | null };
  subRole: "BUYER" | "SELLER";
  bothSidesAreSub: boolean;
}

export interface L2OrderDetail {
  id: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  buyIntent?: Partial<BuyIntent>;
  sellIntent?: Partial<SellIntent>;
  subAccount: { id: string; name: string; companyName?: string | null };
  subRole: "BUYER" | "SELLER";
  checklist?: Checklist | null;
  buyer?: { id: string; name: string; companyName?: string | null };
  seller?: { id: string; name: string; companyName?: string | null };
}

export interface L2PendingIntent {
  id: string;
  type: "buy" | "sell";
  product: string;
  memberName: string;
  memberCompany: string | null;
  status: string;
  createdAt: string;
}

export interface L2OrdersResponse {
  orders: L2OrderListItem[];
  pendingIntents: L2PendingIntent[];
}

export async function getL2Orders(view?: "all" | "orders" | "intents"): Promise<L2OrdersResponse> {
  const res = await client.get("/l2/orders", { params: view ? { view } : undefined });
  return res.data.data;
}

export async function getL2Order(id: string): Promise<L2OrderDetail> {
  const res = await client.get(`/l2/orders/${id}`);
  return res.data.data;
}
