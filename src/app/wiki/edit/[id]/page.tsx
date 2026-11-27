import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import WikiEditor from "@/components/wiki-editor";
import { getCurrentUserId } from "@/lib/auth/session";
import { getArticleById } from "@/lib/data/articles";

// With Cache Components, params are runtime data (no generateStaticParams), so
// they're read inside <Suspense>; the rest of the page is a static shell.
export default function EditArticlePage({
  params,
}: PageProps<"/wiki/edit/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      {params.then(({ id }) => (
        <ArticleEditor id={id} />
      ))}
    </Suspense>
  );
}

async function ArticleEditor({ id }: { id: string }) {
  const articleId = Number(id);
  if (!Number.isSafeInteger(articleId) || articleId < 1) notFound();

  const [article, userId] = await Promise.all([
    getArticleById(articleId),
    getCurrentUserId(),
  ]);
  if (!article) notFound();
  // proxy.ts already sent signed-out users to sign-in; other users' articles
  // go back to the read-only view (updateArticle would reject the save anyway).
  if (userId !== article.authorId) redirect(`/wiki/${article.id}`);

  return (
    <WikiEditor
      initialTitle={article.title}
      initialContent={article.content}
      isEditing={true}
      articleId={String(article.id)}
    />
  );
}

function EditorSkeleton() {
  return (
    <div className="mx-auto px-4 py-8 max-w-4xl animate-pulse container">
      <div className="bg-muted mb-6 rounded w-56 h-8" />
      <div className="bg-muted mb-6 rounded h-10" />
      <div className="bg-muted rounded h-96" />
    </div>
  );
}
