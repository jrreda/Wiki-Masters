"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { auth } from "@/lib/auth/server";
import { ARTICLES_TAG, articleTag } from "@/lib/data/articles";

export type CreateArticleInput = {
  title: string;
  content: string;
  imageUrl?: string;
};

export type UpdateArticleInput = {
  title?: string;
  content?: string;
  imageUrl?: string;
};

// proxy.ts only redirects pages; every mutation must check the session itself.
async function requireUserId() {
  const { data: session } = await auth.getSession();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user.id;
}

function parseId(id: string | number) {
  const articleId = Number(id);
  if (!Number.isSafeInteger(articleId) || articleId < 1) {
    throw new Error("Invalid article id");
  }
  return articleId;
}

// Server actions are public endpoints: re-validate whatever the client sends.
function requireText(value: unknown, field: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function optionalText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

// URL-safe slug from the title, plus a short random suffix so two articles
// with the same title don't hit the unique constraint.
function makeSlug(title: string) {
  const base =
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "article";
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function invalidate(id: number) {
  updateTag(ARTICLES_TAG);
  updateTag(articleTag(id));
}

export async function createArticle(data: CreateArticleInput) {
  // The author is always the signed-in user, never a client-supplied id.
  const authorId = await requireUserId();
  const title = requireText(data.title, "Title");
  const content = requireText(data.content, "Content");

  const [article] = await db
    .insert(articles)
    .values({
      title,
      content,
      imageUrl: optionalText(data.imageUrl),
      slug: makeSlug(title),
      authorId,
    })
    .returning({ id: articles.id, slug: articles.slug });

  invalidate(article.id);
  return { success: true, id: article.id, slug: article.slug };
}

export async function updateArticle(id: string, data: UpdateArticleInput) {
  const authorId = await requireUserId();
  const articleId = parseId(id);

  // Only touch fields that were sent. The slug stays put so links keep working.
  const changes: Partial<typeof articles.$inferInsert> = {};
  if (data.title !== undefined)
    changes.title = requireText(data.title, "Title");
  if (data.content !== undefined) {
    changes.content = requireText(data.content, "Content");
  }
  if (data.imageUrl !== undefined) {
    changes.imageUrl = optionalText(data.imageUrl);
  }
  if (Object.keys(changes).length === 0) throw new Error("Nothing to update");

  // Scoping by author_id makes "not yours" look the same as "doesn't exist".
  const [article] = await db
    .update(articles)
    .set(changes)
    .where(and(eq(articles.id, articleId), eq(articles.authorId, authorId)))
    .returning({ id: articles.id });
  if (!article) throw new Error("Article not found");

  invalidate(article.id);
  return { success: true, id: article.id };
}

export async function deleteArticle(id: string) {
  const authorId = await requireUserId();
  const articleId = parseId(id);

  const [article] = await db
    .delete(articles)
    .where(and(eq(articles.id, articleId), eq(articles.authorId, authorId)))
    .returning({ id: articles.id });
  if (!article) throw new Error("Article not found");

  invalidate(article.id);
  return { success: true, id: article.id };
}
