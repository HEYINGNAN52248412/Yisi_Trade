import { Router, Request, Response } from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { createInvite, listInvites } from "../services/invite.service";
import { env } from "../config/env";

const router = Router();

const createInviteSchema = z.object({
  role: z.enum(["BUYER", "SELLER"]),
  expiresAt: z.coerce.date().optional(),
});

router.post(
  "/",
  authMiddleware,
  requireRole("ADMIN"),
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

      const invite = await createInvite({
        role: parsed.data.role,
        expiresAt: parsed.data.expiresAt,
        createdById: req.user!.userId,
      });

      const shareableLink = `${env.FRONTEND_URL}/register?code=${invite.code}`;

      res.status(201).json({
        success: true,
        data: { ...invite, shareableLink },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create invite";
      res.status(400).json({ success: false, error: message });
    }
  }
);

router.get(
  "/",
  authMiddleware,
  requireRole("ADMIN"),
  async (_req: Request, res: Response) => {
    try {
      const invites = await listInvites();
      res.json({ success: true, data: invites });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to list invites";
      res.status(400).json({ success: false, error: message });
    }
  }
);

export default router;
