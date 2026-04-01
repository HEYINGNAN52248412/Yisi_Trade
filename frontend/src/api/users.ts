import client from "./client";
import type { User, Role } from "../types";

export interface HierarchyUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  companyName: string | null;
  status: "ACTIVE" | "DISABLED";
  invitedById: string | null;
  l1ReferrerId: string | null;
  l2GroupId: string | null;
  tradeCreditCount: number;
  createdAt: string;
}

export async function getHierarchy(): Promise<{ users: HierarchyUser[] }> {
  const res = await client.get("/admin/users/hierarchy");
  return res.data.data;
}

export type HierarchyChange =
  | { type: "UPDATE_USER"; userId: string; userName: string; userEmail: string; fields: { name?: string; companyName?: string; operationLocation?: string; businessSector?: string; companyWebsite?: string; status?: "ACTIVE" | "DISABLED" } }
  | { type: "DELETE_USER"; userId: string; userName: string; userEmail: string }
  | { type: "REASSIGN_L1"; userId: string; userName: string; newL1Id: string | null; newL1Name: string | null }
  | { type: "REASSIGN_L2"; userId: string; userName: string; newL2Id: string | null; newL2Name: string | null };

export async function batchUpdateHierarchy(changes: HierarchyChange[]): Promise<{ applied: number; errors: string[] }> {
  // Strip display-only fields before sending to backend
  const payload = changes.map((c) => {
    if (c.type === "UPDATE_USER") return { type: c.type, userId: c.userId, fields: c.fields };
    if (c.type === "DELETE_USER") return { type: c.type, userId: c.userId };
    if (c.type === "REASSIGN_L1") return { type: c.type, userId: c.userId, newL1Id: c.newL1Id };
    return { type: c.type, userId: c.userId, newL2Id: c.newL2Id };
  });
  const res = await client.post("/admin/users/hierarchy/batch", { changes: payload });
  return res.data.data;
}

export async function getUsers(role?: string): Promise<User[]> {
  const params = role ? { role } : {};
  const res = await client.get("/admin/users", { params });
  return res.data.data;
}

export async function createUser(data: {
  email: string;
  password: string;
  name: string;
  role: Role;
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
  l1ReferrerId?: string | null;
  l2GroupId?: string | null;
}): Promise<User> {
  const res = await client.post("/admin/users", data);
  return res.data.data;
}

export async function updateUser(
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
  const res = await client.patch(`/admin/users/${id}`, data);
  return res.data.data;
}

export async function adminDeleteUser(
  id: string,
  options: { confirm: true; force?: boolean }
): Promise<{ message: string }> {
  const res = await client.post(`/admin/users/${id}/delete`, options);
  return res.data.data;
}
