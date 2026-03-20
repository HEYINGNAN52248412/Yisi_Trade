import client from "./client";
import type { Invite } from "../types";

export async function getInvites(): Promise<Invite[]> {
  const res = await client.get("/invites");
  return res.data.data;
}

export async function createInvite(data: {
  role: "BUYER" | "SELLER";
  expiresAt?: string;
}): Promise<Invite> {
  const res = await client.post("/invites", data);
  return res.data.data;
}
