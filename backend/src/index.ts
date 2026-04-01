import express from "express";
import cors from "cors";
import { env } from "./config/env";
import authRoutes from "./routes/auth.routes";
import inviteRoutes from "./routes/invite.routes";
import adminRoutes from "./routes/admin.routes";
import intentRoutes from "./routes/intent.routes";
import orderRoutes from "./routes/order.routes";
import messageRoutes from "./routes/message.routes";
import l1Routes from "./routes/l1.routes";
import l2Routes from "./routes/l2.routes";
import creditRoutes from "./routes/credit.routes";
import 'dotenv/config';

const app = express();

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/invites", inviteRoutes);
app.use("/api/admin/users", adminRoutes);
app.use("/api/intents", intentRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/l1", l1Routes);
app.use("/api/l2", l2Routes);
app.use("/api/credits", creditRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});

app.listen(env.PORT, () => {
  console.log(`Server running on port ${env.PORT}`);
});

export default app;
