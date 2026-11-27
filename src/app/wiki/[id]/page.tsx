import { notFound } from "next/navigation";
import { Suspense } from "react";
import WikiArticleViewer from "@/components/wiki-article-viewer";
import { getCurrentUserId } from "@/lib/auth/session";
import { getArticleById } from "@/lib/data/articles";

// With Cache Components, params are runtime data (no generateStaticParams), so
// they're read inside <Suspense>; the rest of the page is a static shell.
export default function ViewArticlePage({ params }: PageProps<"/wiki/[id]">) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      {params.then(({ id }) => (
        <Article id={id} />
      ))}
    </Suspense>
  );
}

async function Article({ id }: { id: string }) {
  const articleId = Number(id);
  if (!Number.isSafeInteger(articleId) || articleId < 1) notFound();

  const [article, userId] = await Promise.all([
    getArticleById(articleId),
    getCurrentUserId(),
  ]);
  if (!article) notFound();

  // Only the author sees Edit/Delete. This only hides the buttons: the edit
  // page and the server actions enforce the same rule on their own.
  const { authorId, ...rest } = article;
  const canEdit = userId !== null && userId === authorId;

  return (
    <WikiArticleViewer
      article={{ ...rest, createdAt: rest.createdAt.toISOString() }}
      canEdit={canEdit}
    />
  );
}

function ArticleSkeleton() {
  return (
    <div className="mx-auto px-4 py-8 max-w-4xl animate-pulse container">
      <div className="bg-muted mb-6 rounded w-48 h-4" />
      <div className="bg-muted mb-4 rounded w-2/3 h-10" />
      <div className="bg-muted mb-8 rounded w-40 h-4" />
      <div className="space-y-3">
        <div className="bg-muted rounded h-4" />
        <div className="bg-muted rounded w-5/6 h-4" />
        <div className="bg-muted rounded w-4/6 h-4" />
      </div>
    </div>
  );
}
