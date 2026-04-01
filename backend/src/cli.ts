import "dotenv/config";
import { Command } from "commander";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import crypto from "crypto";

const prisma = new PrismaClient();
const program = new Command();

program.name("yisi-cli").description("Yisi Trade admin CLI").version("1.0.0");

// admin:create
program
  .command("admin:create")
  .description("Create an admin user")
  .argument("<email>", "Admin email")
  .argument("<name>", "Admin name")
  .option("--password <password>", "Admin password", "admin123")
  .action(async (email: string, name: string, opts: { password: string }) => {
    try {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        console.error(`Error: User with email "${email}" already exists.`);
        process.exit(1);
      }

      const passwordHash = await bcrypt.hash(opts.password, 12);
      await prisma.user.create({
        data: {
          email,
          name,
          passwordHash,
          role: "ADMIN",
          emailVerified: true,
        },
      });

      console.log(`Admin created: ${email} / ${opts.password}`);
    } finally {
      await prisma.$disconnect();
    }
  });

// admin:list
program
  .command("admin:list")
  .description("List all admin users")
  .action(async () => {
    try {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
      });

      if (admins.length === 0) {
        console.log("No admin users found.");
        return;
      }

      console.table(
        admins.map((u) => ({
          id: u.id.substring(0, 8),
          email: u.email,
          name: u.name,
          created: u.createdAt.toISOString().split("T")[0],
        }))
      );
    } finally {
      await prisma.$disconnect();
    }
  });

// user:list
program
  .command("user:list")
  .description("List all users")
  .option("--role <role>", "Filter by role (BUYER, SELLER, ADMIN, L1_REFERRER, L2_GROUP)")
  .action(async (opts: { role?: string }) => {
    try {
      const where: Record<string, unknown> = {};
      if (opts.role) {
        const role = opts.role.toUpperCase();
        if (!["BUYER", "SELLER", "ADMIN", "L1_REFERRER", "L2_GROUP"].includes(role)) {
          console.error(`Error: Invalid role "${opts.role}". Use BUYER, SELLER, ADMIN, L1_REFERRER, or L2_GROUP.`);
          process.exit(1);
        }
        where.role = role;
      }

      const users = await prisma.user.findMany({
        where,
        include: { invitedBy: { select: { email: true } } },
        orderBy: { createdAt: "asc" },
      });

      if (users.length === 0) {
        console.log("No users found.");
        return;
      }

      console.table(
        users.map((u) => ({
          id: u.id.substring(0, 8),
          email: u.email,
          name: u.name,
          role: u.role,
          company: u.companyName || "-",
          status: u.status,
          "invited by": u.invitedBy?.email || "-",
          created: u.createdAt.toISOString().split("T")[0],
        }))
      );
    } finally {
      await prisma.$disconnect();
    }
  });

// user:reset-password
program
  .command("user:reset-password")
  .description("Reset a user's password")
  .argument("<email>", "User email")
  .argument("<newPassword>", "New password")
  .action(async (email: string, newPassword: string) => {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        console.error(`Error: User with email "${email}" not found.`);
        process.exit(1);
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await prisma.user.update({
        where: { email },
        data: { passwordHash },
      });

      console.log(`Password reset for: ${email}`);
    } finally {
      await prisma.$disconnect();
    }
  });

// user:disable
program
  .command("user:disable")
  .description("Disable a user")
  .argument("<email>", "User email")
  .action(async (email: string) => {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        console.error(`Error: User with email "${email}" not found.`);
        process.exit(1);
      }

      await prisma.user.update({
        where: { email },
        data: { status: "DISABLED" },
      });

      console.log(`User disabled: ${email}`);
    } finally {
      await prisma.$disconnect();
    }
  });

// user:enable
program
  .command("user:enable")
  .description("Enable a user")
  .argument("<email>", "User email")
  .action(async (email: string) => {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        console.error(`Error: User with email "${email}" not found.`);
        process.exit(1);
      }

      await prisma.user.update({
        where: { email },
        data: { status: "ACTIVE" },
      });

      console.log(`User enabled: ${email}`);
    } finally {
      await prisma.$disconnect();
    }
  });

// user:delete
program
  .command("user:delete")
  .description("Delete a user and all their data")
  .argument("<email>", "User email")
  .option("--force", "Force delete even with active orders")
  .action(async (email: string, opts: { force?: boolean }) => {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        console.error(`Error: User with email "${email}" not found.`);
        process.exit(1);
      }

      const orders = await prisma.order.findMany({
        where: { OR: [{ buyerId: user.id }, { sellerId: user.id }] },
        select: { status: true },
      });
      const activeOrders = orders.filter(
        (o) => o.status !== "COMPLETED" && o.status !== "CANCELLED"
      );

      const [buyIntentCount, sellIntentCount, tradeCreditCount] = await Promise.all([
        prisma.buyIntent.count({ where: { buyerId: user.id } }),
        prisma.sellIntent.count({ where: { sellerId: user.id } }),
        prisma.tradeCredit.count({ where: { userId: user.id } }),
      ]);
      const intents = buyIntentCount + sellIntentCount;

      console.log(
        `User: ${user.name} (${email}), Role: ${user.role}, Active orders: ${activeOrders.length}, Intents: ${intents}, Trade credits: ${tradeCreditCount}`
      );

      if (activeOrders.length > 0 && !opts.force) {
        console.log(
          `User has ${activeOrders.length} active orders. Use --force to delete anyway.`
        );
        process.exit(1);
      }

      // Interactive confirmation
      const answer = await new Promise<string>((resolve) => {
        process.stdout.write(`Are you sure you want to delete ${email}? This cannot be undone. (y/N) `);
        const { stdin } = process;
        stdin.setEncoding("utf8");
        stdin.resume();
        stdin.once("data", (data) => {
          stdin.pause();
          resolve(data.toString().trim());
        });
      });

      if (answer !== "y" && answer !== "Y") {
        console.log("Aborted.");
        process.exit(0);
      }

      const { deleteUserCascade } = await import("./services/user.service");
      await deleteUserCascade(user.id, { force: !!opts.force });

      console.log(`User deleted: ${email}`);
    } finally {
      await prisma.$disconnect();
    }
  });

// invite:create
program
  .command("invite:create")
  .description("Create an invite code")
  .argument("<role>", "Role for the invite (BUYER or SELLER)")
  .option("--expires-in-days <days>", "Days until expiry", "7")
  .action(async (role: string, opts: { expiresInDays: string }) => {
    try {
      const normalizedRole = role.toUpperCase();
      if (!["BUYER", "SELLER", "L1_REFERRER", "L2_GROUP"].includes(normalizedRole)) {
        console.error(`Error: Invalid role "${role}". Use BUYER, SELLER, L1_REFERRER, or L2_GROUP.`);
        process.exit(1);
      }

      const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
      if (!admin) {
        console.error("Error: No admin user found. Create an admin first.");
        process.exit(1);
      }

      const code = crypto.randomBytes(6).toString("hex").toUpperCase();
      const days = parseInt(opts.expiresInDays, 10);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + days);

      await prisma.invite.create({
        data: {
          code,
          role: normalizedRole as "BUYER" | "SELLER" | "L1_REFERRER" | "L2_GROUP",
          createdById: admin.id,
          expiresAt,
        },
      });

      console.log(
        `Invite created: ${code} (role: ${normalizedRole}, expires: ${expiresAt.toISOString().split("T")[0]})`
      );
      console.log(`Register link: http://localhost:5173/register?code=${code}`);
    } finally {
      await prisma.$disconnect();
    }
  });

// user:create
program
  .command("user:create")
  .description("Create a user with a specific role")
  .argument("<email>", "User email")
  .argument("<name>", "User name")
  .option("--password <password>", "User password", "user123")
  .option("--role <role>", "User role (BUYER, SELLER, L1_REFERRER, L2_GROUP)", "BUYER")
  .option("--company <company>", "Company name")
  .action(async (email: string, name: string, opts: { password: string; role: string; company?: string }) => {
    try {
      const role = opts.role.toUpperCase();
      if (!["BUYER", "SELLER", "L1_REFERRER", "L2_GROUP"].includes(role)) {
        console.error(`Error: Invalid role "${opts.role}". Use BUYER, SELLER, L1_REFERRER, or L2_GROUP.`);
        process.exit(1);
      }

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        console.error(`Error: User with email "${email}" already exists.`);
        process.exit(1);
      }

      const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
      if (!admin) {
        console.error("Error: No admin user found. Create an admin first.");
        process.exit(1);
      }

      const passwordHash = await bcrypt.hash(opts.password, 12);
      await prisma.user.create({
        data: {
          email,
          name,
          passwordHash,
          role: role as "BUYER" | "SELLER" | "L1_REFERRER" | "L2_GROUP",
          companyName: opts.company,
          invitedById: admin.id,
          emailVerified: true,
        },
      });

      console.log(`User created: ${email} (role: ${role}, password: ${opts.password})`);
    } finally {
      await prisma.$disconnect();
    }
  });

// user:assign-l1
program
  .command("user:assign-l1")
  .description("Assign an L1 referrer to a user")
  .argument("<userEmail>", "Target user email")
  .argument("<l1Email>", "L1 referrer email")
  .action(async (userEmail: string, l1Email: string) => {
    try {
      const user = await prisma.user.findUnique({ where: { email: userEmail } });
      if (!user) {
        console.error(`Error: User "${userEmail}" not found.`);
        process.exit(1);
      }

      const l1User = await prisma.user.findUnique({ where: { email: l1Email } });
      if (!l1User || l1User.role !== "L1_REFERRER") {
        console.error(`Error: "${l1Email}" is not an L1_REFERRER.`);
        process.exit(1);
      }

      await prisma.user.update({
        where: { email: userEmail },
        data: { l1ReferrerId: l1User.id },
      });

      console.log(`Assigned L1 referrer "${l1Email}" to user "${userEmail}".`);
    } finally {
      await prisma.$disconnect();
    }
  });

// user:assign-l2
program
  .command("user:assign-l2")
  .description("Assign an L2 group to a user")
  .argument("<userEmail>", "Target user email")
  .argument("<l2Email>", "L2 group email")
  .action(async (userEmail: string, l2Email: string) => {
    try {
      const user = await prisma.user.findUnique({ where: { email: userEmail } });
      if (!user) {
        console.error(`Error: User "${userEmail}" not found.`);
        process.exit(1);
      }

      const l2User = await prisma.user.findUnique({ where: { email: l2Email } });
      if (!l2User || l2User.role !== "L2_GROUP") {
        console.error(`Error: "${l2Email}" is not an L2_GROUP.`);
        process.exit(1);
      }

      await prisma.user.update({
        where: { email: userEmail },
        data: { l2GroupId: l2User.id },
      });

      console.log(`Assigned L2 group "${l2Email}" to user "${userEmail}".`);
    } finally {
      await prisma.$disconnect();
    }
  });

program.parse();
