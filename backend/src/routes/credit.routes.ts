import { Router, Request, Response } from "express";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { getCreditsForUser, getCreditSummaryForUser } from "../services/tradeCredit.service";

const router = Router();

router.use(authMiddleware);

// GET / — get credits for current user
router.get("/", async (req: Request, res: Response) => {
  try {
    const result = await getCreditsForUser(req.user!.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get credits";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /summary — get credit summary for current user
router.get("/summary", async (req: Request, res: Response) => {
  try {
    const result = await getCreditSummaryForUser(req.user!.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get credit summary";
    res.status(400).json({ success: false, error: message });
  }
});

// GET /user/:userId — admin only: get credits for any user
router.get("/user/:userId", requireRole("ADMIN"), async (req: Request, res: Response) => {
  try {
    const result = await getCreditsForUser(req.params.userId as string);
    res.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get user credits";
    res.status(400).json({ success: false, error: message });
  }
});

export default router;
