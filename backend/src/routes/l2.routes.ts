import { Router, Request, Response } from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import {
  getMembers,
  getMemberDetail,
  updateMember,
  deleteMember,
  getStats,
  getRecentActivity,
  listBuyIntents,
  createBuyIntent,
  updateBuyIntent,
  deleteBuyIntent,
  listSellIntents,
  createSellIntent,
  updateSellIntent,
  deleteSellIntent,
  listOrders,
  getOrderDetail,
} from "../services/l2.service";
import { getCreditSummaryForUser } from "../services/tradeCredit.service";

const router = Router();

router.use(authMiddleware, requireRole("L2_GROUP"));

// ─── Stats ────────────────────────────────────────────────────────────────────

router.get("/stats", async (req: Request, res: Response) => {
  try {
    const stats = await getStats(req.user!.userId);
    res.json({ success: true, data: stats });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load stats";
    res.status(400).json({ success: false, error: message });
  }
});

router.get("/recent-activity", async (req: Request, res: Response) => {
  try {
    const activity = await getRecentActivity(req.user!.userId);
    res.json({ success: true, data: activity });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load activity";
    res.status(400).json({ success: false, error: message });
  }
});

// ─── Members ──────────────────────────────────────────────────────────────────

const updateMemberSchema = z.object({
  name: z.string().min(1).optional(),
  companyName: z.string().optional(),
  operationLocation: z.string().optional(),
  businessSector: z.string().optional(),
  companyWebsite: z.string().optional(),
  status: z.enum(["ACTIVE", "DISABLED"]).optional(),
});

router.get("/members", async (req: Request, res: Response) => {
  try {
    const members = await getMembers(req.user!.userId);
    res.json({ success: true, data: members });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load members";
    res.status(400).json({ success: false, error: message });
  }
});

router.get("/members/:id", async (req: Request, res: Response) => {
  try {
    const member = await getMemberDetail(req.user!.userId, req.params.id as string);
    res.json({ success: true, data: member });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Member not found";
    res.status(404).json({ success: false, error: message });
  }
});

router.get("/members/:id/credits", async (req: Request, res: Response) => {
  try {
    // Verify the member belongs to this L2 group
    await getMemberDetail(req.user!.userId, req.params.id as string);
    const summary = await getCreditSummaryForUser(req.params.id as string);
    res.json({ success: true, data: summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get credits";
    res.status(400).json({ success: false, error: message });
  }
});

router.patch("/members/:id", async (req: Request, res: Response) => {
  try {
    const parsed = updateMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const member = await updateMember(req.user!.userId, req.params.id as string, parsed.data);
    res.json({ success: true, data: member });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update member";
    res.status(400).json({ success: false, error: message });
  }
});

router.delete("/members/:id", async (req: Request, res: Response) => {
  try {
    const result = await deleteMember(req.user!.userId, req.params.id as string);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete member";
    res.status(400).json({ success: false, error: message });
  }
});

// ─── Buy Intents ──────────────────────────────────────────────────────────────

const createBuyIntentSchema = z.object({
  buyerId: z.string().uuid(),
  product: z.string().min(1),
  quantity: z.string().min(1),
  budgetRange: z.string().min(1),
  deliveryRequirements: z.string().optional(),
  notes: z.string().optional(),
});

const updateBuyIntentSchema = z.object({
  product: z.string().min(1).optional(),
  quantity: z.string().min(1).optional(),
  budgetRange: z.string().min(1).optional(),
  deliveryRequirements: z.string().optional(),
  notes: z.string().optional(),
});

router.get("/intents/buy", async (req: Request, res: Response) => {
  try {
    const intents = await listBuyIntents(req.user!.userId);
    res.json({ success: true, data: intents });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load buy intents";
    res.status(400).json({ success: false, error: message });
  }
});

router.post("/intents/buy", async (req: Request, res: Response) => {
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
});

router.patch("/intents/buy/:id", async (req: Request, res: Response) => {
  try {
    const parsed = updateBuyIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }
    const intent = await updateBuyIntent(req.user!.userId, req.params.id as string, parsed.data);
    res.json({ success: true, data: intent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update buy intent";
    res.status(400).json({ success: false, error: message });
  }
});

router.delete("/intents/buy/:id", async (req: Request, res: Response) => {
  try {
    const result = await deleteBuyIntent(req.user!.userId, req.params.id as string);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete buy intent";
    res.status(400).json({ success: false, error: message });
  }
});

// ─── Sell Intents ─────────────────────────────────────────────────────────────

const createSellIntentSchema = z.object({
  sellerId: z.string().uuid(),
  product: z.string().min(1),
  capacity: z.string().min(1),
  priceRange: z.string().min(1),
  shippingCapability: z.string().optional(),
  notes: z.string().optional(),
});

const updateSellIntentSchema = z.object({
  product: z.string().min(1).optional(),
  capacity: z.string().min(1).optional(),
  priceRange: z.string().min(1).optional(),
  shippingCapability: z.string().optional(),
  notes: z.string().optional(),
});

router.get("/intents/sell", async (req: Request, res: Response) => {
  try {
    const intents = await listSellIntents(req.user!.userId);
    res.json({ success: true, data: intents });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load sell intents";
    res.status(400).json({ success: false, error: message });
  }
});

router.post("/intents/sell", async (req: Request, res: Response) => {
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
});

router.patch("/intents/sell/:id", async (req: Request, res: Response) => {
  try {
    const parsed = updateSellIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }
    const intent = await updateSellIntent(req.user!.userId, req.params.id as string, parsed.data);
    res.json({ success: true, data: intent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update sell intent";
    res.status(400).json({ success: false, error: message });
  }
});

router.delete("/intents/sell/:id", async (req: Request, res: Response) => {
  try {
    const result = await deleteSellIntent(req.user!.userId, req.params.id as string);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete sell intent";
    res.status(400).json({ success: false, error: message });
  }
});

// ─── Orders (read-only) ──────────────────────────────────────────────────────

router.get("/orders", async (req: Request, res: Response) => {
  try {
    const view = (req.query.view as string) || "all";
    const validViews = ["all", "orders", "intents"];
    const data = await listOrders(req.user!.userId, validViews.includes(view) ? view as "all" | "orders" | "intents" : "all");
    res.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load orders";
    res.status(400).json({ success: false, error: message });
  }
});

router.get("/orders/:id", async (req: Request, res: Response) => {
  try {
    const order = await getOrderDetail(req.user!.userId, req.params.id as string);
    res.json({ success: true, data: order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load order";
    const status = (err instanceof Error && err.message === "Access denied") ? 403 : 404;
    res.status(status).json({ success: false, error: message });
  }
});

export default router;
