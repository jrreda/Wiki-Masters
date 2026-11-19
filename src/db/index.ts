import "server-only";

import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Neon serverless driver over HTTP: one round trip per query, no pool to manage.
// biome-ignore lint/style/noNonNullAssertion: required env, set in .env
export const db = drizzle(process.env.DATABASE_URL!, { schema });
