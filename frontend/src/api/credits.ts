import client from "./client";

export interface CreditItem {
  id: string;
  orderId: string;
  creditType: string;
  role: string;
  createdAt: string;
  order: {
    product: string;
    status: string;
    completedDate: string;
  };
}

export interface CreditsResponse {
  totalCredits: number;
  directCredits: number;
  l2Credits: number;
  l1Credits: number;
  credits: CreditItem[];
}

export interface CreditSummary {
  totalCredits: number;
  directCredits: number;
  l2Credits: number;
  l1Credits: number;
}

export async function getMyCredits(): Promise<CreditsResponse> {
  const res = await client.get("/credits");
  return res.data.data;
}

export async function getMyCreditsSummary(): Promise<CreditSummary> {
  const res = await client.get("/credits/summary");
  return res.data.data;
}

export async function getUserCredits(userId: string): Promise<CreditsResponse> {
  const res = await client.get(`/credits/user/${userId}`);
  return res.data.data;
}
