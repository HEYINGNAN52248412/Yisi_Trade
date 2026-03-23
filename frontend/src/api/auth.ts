import client from "./client";
import type { User } from "../types";

interface ProfileData {
  name?: string;
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
}

export async function getProfile(): Promise<User> {
  const res = await client.get("/auth/profile");
  return res.data.data;
}

export async function updateProfile(data: ProfileData): Promise<User> {
  const res = await client.patch("/auth/profile", data);
  return res.data.data;
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  const res = await client.post("/auth/verify-email", { token });
  return res.data.data;
}

export async function resendVerificationEmail(): Promise<{ message: string }> {
  const res = await client.post("/auth/resend-verification");
  return res.data.data;
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  const res = await client.post("/auth/forgot-password", { email });
  return res.data.data;
}

export async function resetPasswordApi(token: string, newPassword: string): Promise<{ message: string }> {
  const res = await client.post("/auth/reset-password", { token, newPassword });
  return res.data.data;
}

export async function deleteAccount(confirmPassword: string): Promise<{ message: string }> {
  const res = await client.post("/auth/delete-account", { confirmPassword });
  return res.data.data;
}
