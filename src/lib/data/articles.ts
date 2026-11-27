import { desc, eq, sql } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/db";
import { authUsers } from "@/db/neon-auth";
import { articles } from "@/db/schema";

// Cache tags. Mutations must call `updateTag`/`revalidateTag` with these
// (from next/cache) or pages keep serving the cached rows.
export const ARTICLES_TAG = "articles";
export const articleTag = (id: number) => `article:${id}`;

// articles.author_id is text while neon_auth.user.id is uuid, and Postgres has
// no text = uuid operator, so compare on the text form.
const authorJoin = sql`${articles.authorId} = ${authUsers.id}::text`;

export async function getArticles() {
  "use cache";
  cacheTag(ARTICLES_TAG);

  return db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      content: articles.content,
      createdAt: articles.createdAt,
      author: authUsers.name,
    })
    .from(articles)
    .leftJoin(authUsers, authorJoin)
    .orderBy(desc(articles.createdAt));
}

export async function getArticleById(id: number) {
  "use cache";
  cacheTag(ARTICLES_TAG, articleTag(id));

  const [article] = await db
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      content: articles.content,
      imageUrl: articles.imageUrl,
      createdAt: articles.createdAt,
      authorId: articles.authorId,
      author: authUsers.name,
    })
    .from(articles)
    .leftJoin(authUsers, authorJoin)
    .where(eq(articles.id, id))
    .limit(1);
  return article ?? null;
}
