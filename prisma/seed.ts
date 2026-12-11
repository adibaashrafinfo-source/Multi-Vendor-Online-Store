import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPass = await bcrypt.hash("ChangeMe123!", 10);
  await prisma.user.upsert({
    where: { email: "admin@yourdomain.com" },
    update: {},
    create: { name: "Admin", email: "admin@yourdomain.com", passwordHash: adminPass, role: "ADMIN" },
  });

  const category = await prisma.category.upsert({
    where: { slug: "general" },
    update: {},
    create: { name: "General", slug: "general" },
  });

  console.log("Seeded admin user (admin@yourdomain.com / ChangeMe123! — change this immediately) and 1 category.");
}

main().finally(() => prisma.$disconnect());
