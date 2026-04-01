import client from "./client";
import type { Invite, Role } from "../types";

export async function getInvites(): Promise<Invite[]> {
  const res = await client.get("/invites");
  return res.data.data;
}

export async function createInvite(data: {
  role: Role;
  expiresAt?: string;
  l1ReferrerId?: string | null;
  l2GroupId?: string | null;
}): Promise<Invite> {
  const res = await client.post("/invites", data);
  return res.data.data;
}
