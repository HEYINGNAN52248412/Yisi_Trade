import { Router, Request, Response } from "express";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { getStats, getDownstream, listOrders, getOrderDetail } from "../services/l1.service";

const router = Router();

router.use(authMiddleware, requireRole("L1_REFERRER"));

// GET /stats
router.get("/stats", async (req: Request, res: Response) => {
  try {
    const stats = await getStats(req.user!.userId);
    res.json({ success: true, data: stats });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load stats";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /downstream
router.get("/downstream", async (req: Request, res: Response) => {
  try {
    const data = await getDownstream(req.user!.userId);
    res.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load downstream data";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /orders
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

// GET /orders/:id
router.get("/orders/:id", async (req: Request, res: Response) => {
  try {
    const order = await getOrderDetail(req.user!.userId, req.params.id as string);
    res.json({ success: true, data: order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load order";
    const status =
      err instanceof Error && err.message === "Access denied" ? 403 :
      err instanceof Error && err.message === "Order not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

export default router;
