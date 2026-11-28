// Prisma 7 config. Loads environment variables exactly the way Next.js does
// (respecting `.env`, `.env.local`, `.env.development`, `.env.production`) so
// Prisma and `next dev` agree on which database they're using.
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

// Mirror Next.js's environment selection: development unless NODE_ENV is
// explicitly "production" (or "test", handled by `loadEnvConfig` itself).
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
