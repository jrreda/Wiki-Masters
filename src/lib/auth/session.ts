import "server-only";
import { connection } from "next/server";
import { auth } from "@/lib/auth/server";

// The signed-in user's id, or null. Reads request cookies, so callers must
// render under <Suspense>; connection() keeps the SDK from logging Next's
// prerender bail-out as an error (same as AuthControls in nav-bar.tsx).
export async function getCurrentUserId() {
  await connection();
  const { data: session } = await auth.getSession();
  return session?.user?.id ?? null;
}
