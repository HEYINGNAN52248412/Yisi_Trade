import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("admin123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@yisitrade.com" },
    update: {},
    create: {
      email: "admin@yisitrade.com",
      passwordHash,
      name: "Admin",
      role: "ADMIN",
      companyName: "Yisi Trade",
      emailVerified: true,
    },
  });

  console.log("Seeded admin user:", admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
