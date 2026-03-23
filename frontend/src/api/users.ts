import client from "./client";
import type { User } from "../types";

export async function getUsers(role?: string): Promise<User[]> {
  const params = role ? { role } : {};
  const res = await client.get("/admin/users", { params });
  return res.data.data;
}

export async function createUser(data: {
  email: string;
  password: string;
  name: string;
  role: "BUYER" | "SELLER";
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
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
