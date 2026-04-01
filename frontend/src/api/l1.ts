import client from "./client";

export interface L1Stats {
  totalL2Groups: number;
  totalDirectMembers: number;
  totalIndirectMembers: number;
  totalTradeCredits: number;
  activeOrders: number;
}

export interface L1DownstreamMember {
  id: string;
  name: string;
  companyName: string | null;
  role: string;
  status: string;
  tradeCredits: number;
}

export interface L1DownstreamL2Group {
  id: string;
  name: string;
  companyName: string | null;
  status: string;
  createdAt: string;
  tradeCredits: number;
  members: L1DownstreamMember[];
}

export interface L1Downstream {
  l2Groups: L1DownstreamL2Group[];
  directMembers: (L1DownstreamMember & { createdAt: string })[];
}

export interface L1OrderListItem {
  id: string;
  product: string;
  status: string;
  createdAt: string;
  downstream: {
    name: string;
    companyName: string | null;
    role: string;
  };
  bothSidesDownstream: boolean;
}

export interface L1OrderDetail {
  id: string;
  status: string;
  product: string;
  quantity: string;
  capacity: string;
  createdAt: string;
  downstream: {
    name: string;
    companyName: string | null;
    role: string;
  };
  bothSidesDownstream: boolean;
  checklist: {
    paymentStatus: string;
    shippingStatus: string;
  } | null;
}

export async function getL1Stats(): Promise<L1Stats> {
  const res = await client.get("/l1/stats");
  return res.data.data;
}

export async function getL1Downstream(): Promise<L1Downstream> {
  const res = await client.get("/l1/downstream");
  return res.data.data;
}

export interface L1PendingIntent {
  id: string;
  type: "buy" | "sell";
  product: string;
  memberName: string;
  memberCompany: string | null;
  status: string;
  createdAt: string;
}

export interface L1OrdersResponse {
  orders: L1OrderListItem[];
  pendingIntents: L1PendingIntent[];
}

export async function getL1Orders(view?: "all" | "orders" | "intents"): Promise<L1OrdersResponse> {
  const res = await client.get("/l1/orders", { params: view ? { view } : undefined });
  return res.data.data;
}

export async function getL1OrderDetail(id: string): Promise<L1OrderDetail> {
  const res = await client.get(`/l1/orders/${id}`);
  return res.data.data;
}
