import client from "./client";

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
