import { PrismaClient } from "@prisma/client";

// Single shared Prisma client instance across the app (avoids exhausting DB connections in dev's hot-reload).
declare global {
  // eslint-disable-next-line no-var
  var __influsetuPrisma: PrismaClient | undefined;
}

export const prisma = globalThis.__influsetuPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__influsetuPrisma = prisma;
}

export * from "@prisma/client";
