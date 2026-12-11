import { PrismaClient } from "@prisma/client";

// Singleton pattern — avoids exhausting MySQL connections in Next.js dev
// hot-reload and in a long-lived cPanel Node process.
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
