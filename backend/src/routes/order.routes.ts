import { Router, Request, Response } from "express";
import { authMiddleware } from "../middleware/auth";
import { listOrders, getOrder, getChecklist } from "../services/order.service";

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET / — list orders with role-based filtering
router.get("/", async (req: Request, res: Response) => {
  try {
    const orders = await listOrders(req.user!.userId, req.user!.role);
    res.json({ success: true, data: orders });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list orders";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /:id — get single order with role-based filtering
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const order = await getOrder(req.params.id as string, req.user!.userId, req.user!.role);
    res.json({ success: true, data: order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get order";
    const status = message === "Access denied" ? 403 : message === "Order not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

// GET /:id/checklist — get checklist with role-based filtering
router.get("/:id/checklist", async (req: Request, res: Response) => {
  try {
    const checklist = await getChecklist(req.params.id as string, req.user!.userId, req.user!.role);
    res.json({ success: true, data: checklist });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get checklist";
    const status =
      message === "Access denied" ? 403 :
      message === "Order not found" || message === "Checklist not found" ? 404 : 400;
    res.status(status).json({ success: false, error: message });
  }
});

export default router;
