import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so load .env ourselves.
config({ path: ".env", quiet: true });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Direct (non-pooled) URL: migrations need a session-level connection.
    // biome-ignore lint/style/noNonNullAssertion: required env, set in .env
    url: process.env.DATABASE_URL!,
  },
  // Neon Auth owns the `neon_auth` schema; keep drizzle-kit out of it.
  schemaFilter: ["public"],
  strict: true,
  verbose: true,
});
