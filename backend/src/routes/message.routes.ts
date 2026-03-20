import { Router, Request, Response } from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { sendMessage, listMessages, getUnreadCount } from "../services/message.service";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// --- Zod schema ---

const sendMessageSchema = z.object({
  recipientId: z.string().uuid("Invalid recipient ID").optional(),
  content: z.string().min(1, "Message content is required"),
  orderId: z.string().uuid("Invalid order ID").optional(),
});

// --- Routes ---

// GET /unread-count — must be defined before /:id patterns
router.get("/unread-count", async (req: Request, res: Response) => {
  try {
    const count = await getUnreadCount(req.user!.userId);
    res.json({ success: true, data: { unreadCount: count } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get unread count";
    res.status(400).json({ success: false, error: message });
  }
});

// POST / — send message
router.post("/", async (req: Request, res: Response) => {
  try {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const msg = await sendMessage(req.user!.userId, req.user!.role, parsed.data);
    res.status(201).json({ success: true, data: msg });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send message";
    res.status(400).json({ success: false, error: message });
  }
});

// GET / — list messages with optional ?orderId filter
router.get("/", async (req: Request, res: Response) => {
  try {
    const orderId = req.query.orderId as string | undefined;
    const conversations = await listMessages(req.user!.userId, orderId);
    res.json({ success: true, data: conversations });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list messages";
    res.status(400).json({ success: false, error: message });
  }
});

export default router;
