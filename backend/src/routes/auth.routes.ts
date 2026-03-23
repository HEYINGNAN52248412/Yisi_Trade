import { Router, Request, Response } from "express";
import { z } from "zod";
import {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  updateLanguagePreference,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
} from "../services/auth.service";
import { deleteAccountWithPassword } from "../services/user.service";
import { authMiddleware } from "../middleware/auth";

const router = Router();

const registerSchema = z.object({
  inviteCode: z.string().min(1, "Invite code is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
  companyName: z.string().optional(),
  operationLocation: z.string().optional(),
  businessSector: z.string().optional(),
  companyWebsite: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

router.post("/register", async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const result = await registerUser(parsed.data);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Registration failed";
    res.status(400).json({ success: false, error: message });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const result = await loginUser(parsed.data.email, parsed.data.password);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Login failed";
    res.status(401).json({ success: false, error: message });
  }
});

router.get("/me", authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = await getProfile(req.user!.userId);
    res.json({ success: true, data: user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get profile";
    res.status(400).json({ success: false, error: message });
  }
});

const updateMeSchema = z.object({
  languagePreference: z.enum(["en", "zh"]),
});

router.patch("/me", authMiddleware, async (req: Request, res: Response) => {
  try {
    const parsed = updateMeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const user = await updateLanguagePreference(
      req.user!.userId,
      parsed.data.languagePreference
    );
    res.json({ success: true, data: user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update profile";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /profile — get full user profile
router.get("/profile", authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = await getProfile(req.user!.userId);
    res.json({ success: true, data: user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get profile";
    res.status(400).json({ success: false, error: message });
  }
});

// PATCH /profile — update user profile
const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  companyName: z.string().optional(),
  operationLocation: z.string().optional(),
  businessSector: z.string().optional(),
  companyWebsite: z.string().optional(),
});

router.patch("/profile", authMiddleware, async (req: Request, res: Response) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const user = await updateProfile(req.user!.userId, parsed.data);
    res.json({ success: true, data: user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update profile";
    res.status(400).json({ success: false, error: message });
  }
});

// Verify email
const verifyEmailSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

router.post("/verify-email", async (req: Request, res: Response) => {
  try {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    await verifyEmail(parsed.data.token);
    res.json({ success: true, data: { message: "Email verified successfully" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Verification failed";
    res.status(400).json({ success: false, error: message });
  }
});

// Resend verification email
router.post("/resend-verification", authMiddleware, async (req: Request, res: Response) => {
  try {
    await resendVerification(req.user!.userId);
    res.json({ success: true, data: { message: "Verification email sent" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to resend verification email";
    res.status(400).json({ success: false, error: message });
  }
});

// Forgot password
const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

router.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    await forgotPassword(parsed.data.email);
    res.json({ success: true, data: { message: "If that email exists, a reset link has been sent" } });
  } catch (err) {
    // Don't reveal errors — always return success
    res.json({ success: true, data: { message: "If that email exists, a reset link has been sent" } });
  }
});

// Reset password
const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

router.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    await resetPassword(parsed.data.token, parsed.data.newPassword);
    res.json({ success: true, data: { message: "Password reset successfully" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Password reset failed";
    res.status(400).json({ success: false, error: message });
  }
});

// Delete account (self-deletion)
const deleteAccountSchema = z.object({
  confirmPassword: z.string().min(1, "Password is required"),
});

router.post("/delete-account", authMiddleware, async (req: Request, res: Response) => {
  try {
    const parsed = deleteAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const result = await deleteAccountWithPassword(req.user!.userId, parsed.data.confirmPassword);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete account";
    res.status(400).json({ success: false, error: message });
  }
});

export default router;
