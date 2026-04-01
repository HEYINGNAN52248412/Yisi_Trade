import { Router, Request, Response } from "express";
import { z } from "zod";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { createUser, listUsers, updateUser, adminDeleteUser } from "../services/user.service";
import { matchOrder, updateOrderStatus, updateChecklist, unmatchOrder, deleteOrder } from "../services/order.service";
import { getPairingBoardData, adminCreateBuyIntent, adminCreateSellIntent, getHierarchy, batchUpdateHierarchy } from "../services/admin.service";

const router = Router();

// All routes require ADMIN
router.use(authMiddleware, requireRole("ADMIN"));

// --- Zod schemas ---

const createUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
  role: z.enum(["L1_REFERRER", "L2_GROUP", "BUYER", "SELLER"]),
  companyName: z.string().optional(),
  operationLocation: z.string().optional(),
  businessSector: z.string().optional(),
  companyWebsite: z.string().optional(),
  l1ReferrerId: z.string().uuid().optional().nullable(),
  l2GroupId: z.string().uuid().optional().nullable(),
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  companyName: z.string().optional(),
  operationLocation: z.string().optional(),
  businessSector: z.string().optional(),
  companyWebsite: z.string().optional(),
  status: z.enum(["ACTIVE", "DISABLED"]).optional(),
});

const matchOrderSchema = z.object({
  buyIntentId: z.string().uuid("Invalid buy intent ID"),
  sellIntentId: z.string().uuid("Invalid sell intent ID"),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(["MATCHED", "IN_PROGRESS", "MEETING_SCHEDULED", "COMPLETED", "CANCELLED"]),
});

const updateChecklistSchema = z.object({
  paymentMethod: z.string().optional(),
  paymentStatus: z.enum(["PENDING", "AGREED", "DISPUTED"]).optional(),
  shippingPayment: z.string().optional(),
  shippingStatus: z.enum(["PENDING", "AGREED", "DISPUTED"]).optional(),
  companyInfoBuyer: z.string().optional(),
  companyInfoSeller: z.string().optional(),
  risksChallenges: z.string().optional(),
  adminNotes: z.string().optional(),
});

// --- Routes ---

// POST / — create user
router.post("/", async (req: Request, res: Response) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const user = await createUser({
      ...parsed.data,
      invitedById: req.user!.userId,
      l1ReferrerId: parsed.data.l1ReferrerId || null,
      l2GroupId: parsed.data.l2GroupId || null,
    });

    res.status(201).json({ success: true, data: user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create user";
    res.status(400).json({ success: false, error: message });
  }
});

// GET / — list users with optional ?role filter
router.get("/", async (req: Request, res: Response) => {
  try {
    const roleFilter = req.query.role as string | undefined;
    const users = await listUsers(roleFilter);
    res.json({ success: true, data: users });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list users";
    res.status(400).json({ success: false, error: message });
  }
});

// PATCH /:id — update user
router.patch("/:id", async (req: Request, res: Response) => {
  try {
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const user = await updateUser(req.params.id as string, parsed.data);
    res.json({ success: true, data: user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update user";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /orders/match — match buy and sell intents
router.post("/orders/match", async (req: Request, res: Response) => {
  try {
    const parsed = matchOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const order = await matchOrder(parsed.data.buyIntentId, parsed.data.sellIntentId);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to match order";
    res.status(400).json({ success: false, error: message });
  }
});

// PATCH /orders/:id — update order status
router.patch("/orders/:id", async (req: Request, res: Response) => {
  try {
    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const order = await updateOrderStatus(req.params.id as string, parsed.data.status);
    res.json({ success: true, data: order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update order status";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /orders/:id/unmatch — unmatch order and revert intents to pending
router.post("/orders/:id/unmatch", async (req: Request, res: Response) => {
  try {
    const result = await unmatchOrder(req.params.id as string);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to unmatch order";
    res.status(400).json({ success: false, error: message });
  }
});

// DELETE /orders/:id — delete order
const deleteOrderSchema = z.object({
  confirm: z.literal(true, { errorMap: () => ({ message: "Confirmation required" }) }),
  force: z.boolean().optional(),
});

router.delete("/orders/:id", async (req: Request, res: Response) => {
  try {
    const parsed = deleteOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const result = await deleteOrder(req.params.id as string, {
      force: parsed.data.force,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete order";
    res.status(400).json({ success: false, error: message });
  }
});

// PATCH /orders/:id/checklist — update checklist
router.patch("/orders/:id/checklist", async (req: Request, res: Response) => {
  try {
    const parsed = updateChecklistSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const checklist = await updateChecklist(
      req.params.id as string,
      parsed.data,
      req.user!.userId
    );
    res.json({ success: true, data: checklist });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update checklist";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /:id/delete — delete user with cascade
const deleteUserSchema = z.object({
  confirm: z.literal(true, { errorMap: () => ({ message: "Confirmation required" }) }),
  force: z.boolean().optional(),
});

router.post("/:id/delete", async (req: Request, res: Response) => {
  try {
    const parsed = deleteUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const result = await adminDeleteUser(req.params.id as string, {
      force: parsed.data.force,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete user";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /intents/buy — create buy intent on behalf of a buyer
const createBuyIntentSchema = z.object({
  buyerId: z.string().uuid("Invalid buyer ID"),
  product: z.string().min(1, "Product is required"),
  quantity: z.string().min(1, "Quantity is required"),
  budgetRange: z.string().min(1, "Budget range is required"),
  deliveryRequirements: z.string().optional(),
  notes: z.string().optional(),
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

    const intent = await adminCreateBuyIntent(parsed.data);
    res.status(201).json({ success: true, data: intent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create buy intent";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /intents/sell — create sell intent on behalf of a seller
const createSellIntentSchema = z.object({
  sellerId: z.string().uuid("Invalid seller ID"),
  product: z.string().min(1, "Product is required"),
  capacity: z.string().min(1, "Capacity is required"),
  priceRange: z.string().min(1, "Price range is required"),
  shippingCapability: z.string().optional(),
  notes: z.string().optional(),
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

    const intent = await adminCreateSellIntent(parsed.data);
    res.status(201).json({ success: true, data: intent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create sell intent";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /hierarchy — return user hierarchy for tree visualization
router.get("/hierarchy", async (_req: Request, res: Response) => {
  try {
    const data = await getHierarchy();
    res.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load hierarchy";
    res.status(400).json({ success: false, error: message });
  }
});

// POST /hierarchy/batch — batch update hierarchy
const batchChangeSchema = z.array(
  z.discriminatedUnion("type", [
    z.object({
      type: z.literal("UPDATE_USER"),
      userId: z.string().uuid(),
      fields: z.object({
        name: z.string().min(1).optional(),
        companyName: z.string().optional(),
        operationLocation: z.string().optional(),
        businessSector: z.string().optional(),
        companyWebsite: z.string().optional(),
        status: z.enum(["ACTIVE", "DISABLED"]).optional(),
      }),
    }),
    z.object({
      type: z.literal("DELETE_USER"),
      userId: z.string().uuid(),
    }),
    z.object({
      type: z.literal("REASSIGN_L1"),
      userId: z.string().uuid(),
      newL1Id: z.string().uuid().nullable(),
    }),
    z.object({
      type: z.literal("REASSIGN_L2"),
      userId: z.string().uuid(),
      newL2Id: z.string().uuid().nullable(),
    }),
  ])
);

router.post("/hierarchy/batch", async (req: Request, res: Response) => {
  try {
    const parsed = batchChangeSchema.safeParse(req.body.changes);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: parsed.error.errors.map((e) => e.message).join(", "),
      });
      return;
    }

    const result = await batchUpdateHierarchy(parsed.data);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to apply batch changes";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /pairing-board — return pairing board data
router.get("/pairing-board", async (_req: Request, res: Response) => {
  try {
    const data = await getPairingBoardData();
    res.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load pairing board";
    res.status(400).json({ success: false, error: message });
  }
});

export default router;
