import express from "express";
import cors from "cors";
import { env } from "./config/env";
import authRoutes from "./routes/auth.routes";
import inviteRoutes from "./routes/invite.routes";
import adminRoutes from "./routes/admin.routes";
import intentRoutes from "./routes/intent.routes";
import orderRoutes from "./routes/order.routes";
import messageRoutes from "./routes/message.routes";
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

app.get("/api/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});

app.listen(env.PORT, () => {
  console.log(`Server running on port ${env.PORT}`);
});

export default app;
