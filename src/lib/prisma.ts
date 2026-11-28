import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  // Prefer the pooled connection string for serverless application traffic
  // (the Prisma Postgres integration sets `DATABASE_URL_POOLED`). The direct
  // `DATABASE_URL` is kept as a fallback and remains the URL the Prisma CLI
  // uses for migrations.
  const connectionString =
    process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL (or DATABASE_URL_POOLED) is not set");
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

/**
 * Single PrismaClient instance reused across hot reloads (dev) and
 * serverless invocations, to avoid exhausting database connections.
 */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
