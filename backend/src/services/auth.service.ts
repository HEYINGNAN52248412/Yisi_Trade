import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env";
import prisma from "../utils/prisma";
import { JwtPayload } from "../middleware/auth";
import { sendVerificationEmail, sendPasswordResetEmail } from "./email.service";

const BCRYPT_ROUNDS = 12;
const JWT_EXPIRY = "7d";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

export function stripPasswordHash(user: Record<string, unknown>) {
  const { passwordHash, ...rest } = user;
  return rest;
}

export async function registerUser(data: {
  inviteCode: string;
  email: string;
  password: string;
  name: string;
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
}) {
  const invite = await prisma.invite.findUnique({
    where: { code: data.inviteCode },
  });

  if (!invite) {
    throw new Error("Invalid invite code");
  }

  if (invite.status === "USED") {
    throw new Error("Invite code has already been used");
  }

  if (invite.status === "EXPIRED" || invite.expiresAt < new Date()) {
    throw new Error("Invite code has expired");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw new Error("Email already registered");
  }

  const passwordHash = await hashPassword(data.password);

  const verificationToken = crypto.randomUUID();
  const verificationTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
        role: invite.role,
        companyName: data.companyName,
        operationLocation: data.operationLocation,
        businessSector: data.businessSector,
        companyWebsite: data.companyWebsite,
        invitedById: invite.createdById,
        l1ReferrerId: invite.l1ReferrerId || null,
        l2GroupId: invite.l2GroupId || null,
        verificationToken,
        verificationTokenExpiresAt,
      },
    });

    await tx.invite.update({
      where: { id: invite.id },
      data: {
        status: "USED",
        usedById: newUser.id,
      },
    });

    return newUser;
  });

  // Send verification email (don't block registration on failure)
  sendVerificationEmail(user.email, verificationToken).catch((err) => {
    console.error("Failed to send verification email:", err);
  });

  const token = signToken({
    userId: user.id,
    role: user.role,
    email: user.email,
    emailVerified: user.emailVerified,
  });

  return { token, user: stripPasswordHash(user as unknown as Record<string, unknown>) };
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw new Error("Invalid email or password");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Account is disabled");
  }

  const token = signToken({
    userId: user.id,
    role: user.role,
    email: user.email,
    emailVerified: user.emailVerified,
  });

  return { token, user: stripPasswordHash(user as unknown as Record<string, unknown>) };
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      companyName: true,
      operationLocation: true,
      businessSector: true,
      companyWebsite: true,
      emailVerified: true,
      status: true,
      languagePreference: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}

export async function updateProfile(
  userId: string,
  data: {
    name?: string;
    companyName?: string;
    operationLocation?: string;
    businessSector?: string;
    companyWebsite?: string;
  }
) {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      companyName: true,
      operationLocation: true,
      businessSector: true,
      companyWebsite: true,
      emailVerified: true,
      status: true,
      languagePreference: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user;
}

export async function updateLanguagePreference(userId: string, languagePreference: string) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { languagePreference },
  });
  return stripPasswordHash(user as unknown as Record<string, unknown>);
}

export async function verifyEmail(token: string) {
  const user = await prisma.user.findUnique({
    where: { verificationToken: token },
  });

  if (!user || !user.verificationTokenExpiresAt || user.verificationTokenExpiresAt < new Date()) {
    throw new Error("Invalid or expired verification token");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      verificationToken: null,
      verificationTokenExpiresAt: null,
    },
  });
}

export async function resendVerification(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.emailVerified) {
    throw new Error("Email is already verified");
  }

  // Rate limit: only allow once per 2 minutes
  if (user.verificationTokenExpiresAt) {
    const cooldownEnd = new Date(user.verificationTokenExpiresAt.getTime() - 24 * 60 * 60 * 1000 + 2 * 60 * 1000);
    if (new Date() < cooldownEnd) {
      throw new Error("Please wait before requesting another verification email");
    }
  }

  const verificationToken = crypto.randomUUID();
  const verificationTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { verificationToken, verificationTokenExpiresAt },
  });

  await sendVerificationEmail(user.email, verificationToken);
}

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Don't reveal if email exists
  if (!user) return;

  const resetToken = crypto.randomUUID();
  const resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.user.update({
    where: { id: user.id },
    data: { resetToken, resetTokenExpiresAt },
  });

  await sendPasswordResetEmail(user.email, resetToken);
}

export async function resetPassword(token: string, newPassword: string) {
  const user = await prisma.user.findUnique({
    where: { resetToken: token },
  });

  if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw new Error("Invalid or expired reset token");
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiresAt: null,
    },
  });
}
