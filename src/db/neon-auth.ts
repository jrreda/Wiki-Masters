import { pgSchema, text, uuid } from "drizzle-orm/pg-core";

// Read-only view of the user table Neon Auth manages in the `neon_auth` schema.
// Kept out of `schema.ts` on purpose: drizzle.config.ts only reads that file,
// so drizzle-kit never generates migrations for (or tries to create) this table.
// Never insert/update here: create users through Neon Auth sign-up.
const neonAuth = pgSchema("neon_auth");

export const authUsers = neonAuth.table("user", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  image: text("image"),
});
