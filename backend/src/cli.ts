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
  .option("--role <role>", "Filter by role (BUYER, SELLER, ADMIN)")
  .action(async (opts: { role?: string }) => {
    try {
      const where: Record<string, unknown> = {};
      if (opts.role) {
        const role = opts.role.toUpperCase();
        if (!["BUYER", "SELLER", "ADMIN"].includes(role)) {
          console.error(`Error: Invalid role "${opts.role}". Use BUYER, SELLER, or ADMIN.`);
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

      const intents = await prisma.buyIntent.count({ where: { buyerId: user.id } })
        + await prisma.sellIntent.count({ where: { sellerId: user.id } });

      console.log(
        `User: ${user.name}, role: ${user.role}, ${activeOrders.length} active order(s), ${intents} intent(s)`
      );

      if (activeOrders.length > 0 && !opts.force) {
        console.error(
          `Warning: User has ${activeOrders.length} active order(s). Use --force to delete.`
        );
        process.exit(1);
      }

      // Import inline to avoid circular deps at top level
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
      if (!["BUYER", "SELLER"].includes(normalizedRole)) {
        console.error(`Error: Invalid role "${role}". Use BUYER or SELLER.`);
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
          role: normalizedRole as "BUYER" | "SELLER",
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

program.parse();
