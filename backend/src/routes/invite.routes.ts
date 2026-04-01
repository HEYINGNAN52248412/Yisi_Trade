import { Router, Request, Response } from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { createInvite, listInvites } from "../services/invite.service";
import { env } from "../config/env";
import prisma from "../utils/prisma";

const router = Router();

const createInviteSchema = z.object({
  role: z.enum(["L1_REFERRER", "L2_GROUP", "BUYER", "SELLER"]),
  expiresAt: z.coerce.date().optional(),
  l1ReferrerId: z.string().uuid().optional().nullable(),
  l2GroupId: z.string().uuid().optional().nullable(),
});

router.post(
  "/",
  authMiddleware,
  requireRole("ADMIN", "L1_REFERRER", "L2_GROUP"),
  async (req: Request, res: Response) => {
    try {
      const parsed = createInviteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: parsed.error.errors.map((e) => e.message).join(", "),
        });
        return;
      }

      const { role: targetRole, expiresAt, l1ReferrerId, l2GroupId } = parsed.data;
      const currentRole = req.user!.role;
      const currentUserId = req.user!.userId;

      // Permission checks based on current user's role
      if (currentRole === "ADMIN") {
        // ADMIN can invite: L1_REFERRER, L2_GROUP, BUYER, SELLER
        if (targetRole === "L1_REFERRER") {
          if (l1ReferrerId || l2GroupId) {
            res.status(400).json({ success: false, error: "L1_REFERRER cannot be placed under another L1 or L2" });
            return;
          }
        }
        if (targetRole === "L2_GROUP") {
          if (l2GroupId) {
            res.status(400).json({ success: false, error: "L2_GROUP cannot be placed under another L2" });
            return;
          }
          // l1ReferrerId is optional — places L2 under an L1
          if (l1ReferrerId) {
            const l1User = await prisma.user.findUnique({ where: { id: l1ReferrerId } });
            if (!l1User || l1User.role !== "L1_REFERRER") {
              res.status(400).json({ success: false, error: "Invalid L1 referrer" });
              return;
            }
          }
        }
        if (targetRole === "BUYER" || targetRole === "SELLER") {
          if (l1ReferrerId) {
            const l1User = await prisma.user.findUnique({ where: { id: l1ReferrerId } });
            if (!l1User || l1User.role !== "L1_REFERRER") {
              res.status(400).json({ success: false, error: "Invalid L1 referrer" });
              return;
            }
          }
          if (l2GroupId) {
            const l2User = await prisma.user.findUnique({ where: { id: l2GroupId } });
            if (!l2User || l2User.role !== "L2_GROUP") {
              res.status(400).json({ success: false, error: "Invalid L2 group" });
              return;
            }
          }
        }

        const invite = await createInvite({
          role: targetRole,
          expiresAt,
          createdById: currentUserId,
          l1ReferrerId: l1ReferrerId || null,
          l2GroupId: l2GroupId || null,
        });

        const shareableLink = `${env.FRONTEND_URL}/register?code=${invite.code}`;
        res.status(201).json({ success: true, data: { ...invite, shareableLink } });
        return;
      }

      if (currentRole === "L1_REFERRER") {
        // L1_REFERRER can invite: L2_GROUP, BUYER, SELLER
        if (targetRole === "L1_REFERRER") {
          res.status(403).json({ success: false, error: "L1 referrers cannot invite this role" });
          return;
        }

        let resolvedL2GroupId: string | null = null;
        if (targetRole === "L2_GROUP") {
          // L2 doesn't belong to another L2
          resolvedL2GroupId = null;
        } else {
          // BUYER/SELLER: l2GroupId is optional, but if provided, L2 must belong to this L1
          if (l2GroupId) {
            const l2User = await prisma.user.findUnique({ where: { id: l2GroupId } });
            if (!l2User || l2User.role !== "L2_GROUP" || l2User.l1ReferrerId !== currentUserId) {
              res.status(400).json({ success: false, error: "L2 group does not belong to this L1 referrer" });
              return;
            }
            resolvedL2GroupId = l2GroupId;
          }
        }

        const invite = await createInvite({
          role: targetRole,
          expiresAt,
          createdById: currentUserId,
          l1ReferrerId: currentUserId, // auto-set
          l2GroupId: resolvedL2GroupId,
        });

        const shareableLink = `${env.FRONTEND_URL}/register?code=${invite.code}`;
        res.status(201).json({ success: true, data: { ...invite, shareableLink } });
        return;
      }

      if (currentRole === "L2_GROUP") {
        // L2_GROUP can invite: BUYER, SELLER only
        if (targetRole !== "BUYER" && targetRole !== "SELLER") {
          res.status(403).json({ success: false, error: "L2 groups can only invite buyers or sellers" });
          return;
        }

        // Get the L2 user to inherit their l1ReferrerId
        const l2User = await prisma.user.findUnique({ where: { id: currentUserId } });

        const invite = await createInvite({
          role: targetRole,
          expiresAt,
          createdById: currentUserId,
          l1ReferrerId: l2User?.l1ReferrerId || null, // inherit from L2
          l2GroupId: currentUserId, // auto-set
        });

        const shareableLink = `${env.FRONTEND_URL}/register?code=${invite.code}`;
        res.status(201).json({ success: true, data: { ...invite, shareableLink } });
        return;
      }

      res.status(403).json({ success: false, error: "Insufficient permissions" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create invite";
      res.status(400).json({ success: false, error: message });
    }
  }
);

router.get(
  "/",
  authMiddleware,
  requireRole("ADMIN", "L1_REFERRER", "L2_GROUP"),
  async (req: Request, res: Response) => {
    try {
      const currentRole = req.user!.role;
      const currentUserId = req.user!.userId;

      let filter: { createdById?: string } | undefined;
      if (currentRole === "L1_REFERRER" || currentRole === "L2_GROUP") {
        filter = { createdById: currentUserId };
      }
      // ADMIN: no filter, sees all

      const invites = await listInvites(filter);
      res.json({ success: true, data: invites });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to list invites";
      res.status(400).json({ success: false, error: message });
    }
  }
);

export default router;
