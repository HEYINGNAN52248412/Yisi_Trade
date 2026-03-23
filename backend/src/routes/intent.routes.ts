import { Router, Request, Response } from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import {
  createBuyIntent,
  listBuyIntents,
  getBuyIntent,
  deleteBuyIntent,
  createSellIntent,
  listSellIntents,
  getSellIntent,
  deleteSellIntent,
} from "../services/intent.service";

const router = Router();

// --- Zod schemas ---

const createBuyIntentSchema = z.object({
  product: z.string().min(1, "Product is required"),
  quantity: z.string().min(1, "Quantity is required"),
  budgetRange: z.string().min(1, "Budget range is required"),
  deliveryRequirements: z.string().optional(),
  notes: z.string().optional(),
});

const createSellIntentSchema = z.object({
  product: z.string().min(1, "Product is required"),
  capacity: z.string().min(1, "Capacity is required"),
  priceRange: z.string().min(1, "Price range is required"),
  shippingCapability: z.string().optional(),
  notes: z.string().optional(),
});

// --- Buy Intent routes ---

// POST /buy — buyer only
router.post(
  "/buy",
  authMiddleware,
  requireRole("BUYER"),
  async (req: Request, res: Response) => {
    try {
      const parsed = createBuyIntentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: parsed.error.errors.map((e) => e.message).join(", "),
        });
        return;
      }

      const intent = await createBuyIntent(req.user!.userId, parsed.data);
      res.status(201).json({ success: true, data: intent });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create buy intent";
      res.status(400).json({ success: false, error: message });
    }
  }
);

// GET /buy — buyer or admin
router.get("/buy", authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.user!.role;
    if (role !== "BUYER" && role !== "ADMIN") {
      res.status(403).json({ success: false, error: "Insufficient permissions" });
      return;
    }

    const intents = await listBuyIntents(req.user!.userId, role);
    res.json({ success: true, data: intents });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list buy intents";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /buy/:id — buyer or admin
router.get("/buy/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.user!.role;
    if (role !== "BUYER" && role !== "ADMIN") {
      res.status(403).json({ success: false, error: "Insufficient permissions" });
      return;
    }

    const intent = await getBuyIntent(req.params.id as string, req.user!.userId, role);
    res.json({ success: true, data: intent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get buy intent";
    const status = message === "Access denied" ? 403 : message === "Buy intent not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

// DELETE /buy/:id — buyer (own only) or admin
router.delete("/buy/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.user!.role;
    if (role !== "BUYER" && role !== "ADMIN") {
      res.status(403).json({ success: false, error: "Insufficient permissions" });
      return;
    }

    const result = await deleteBuyIntent(req.params.id as string, req.user!.userId, role);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete buy intent";
    const status = message === "Access denied" ? 403 : message === "Buy intent not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

// --- Sell Intent routes ---

// POST /sell — seller only
router.post(
  "/sell",
  authMiddleware,
  requireRole("SELLER"),
  async (req: Request, res: Response) => {
    try {
      const parsed = createSellIntentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: parsed.error.errors.map((e) => e.message).join(", "),
        });
        return;
      }

      const intent = await createSellIntent(req.user!.userId, parsed.data);
      res.status(201).json({ success: true, data: intent });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create sell intent";
      res.status(400).json({ success: false, error: message });
    }
  }
);

// GET /sell — seller or admin
router.get("/sell", authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.user!.role;
    if (role !== "SELLER" && role !== "ADMIN") {
      res.status(403).json({ success: false, error: "Insufficient permissions" });
      return;
    }

    const intents = await listSellIntents(req.user!.userId, role);
    res.json({ success: true, data: intents });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list sell intents";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /sell/:id — seller or admin
router.get("/sell/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.user!.role;
    if (role !== "SELLER" && role !== "ADMIN") {
      res.status(403).json({ success: false, error: "Insufficient permissions" });
      return;
    }

    const intent = await getSellIntent(req.params.id as string, req.user!.userId, role);
    res.json({ success: true, data: intent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get sell intent";
    const status = message === "Access denied" ? 403 : message === "Sell intent not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

// DELETE /sell/:id — seller (own only) or admin
router.delete("/sell/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const role = req.user!.role;
    if (role !== "SELLER" && role !== "ADMIN") {
      res.status(403).json({ success: false, error: "Insufficient permissions" });
      return;
    }

    const result = await deleteSellIntent(req.params.id as string, req.user!.userId, role);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete sell intent";
    const status = message === "Access denied" ? 403 : message === "Sell intent not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

export default router;
