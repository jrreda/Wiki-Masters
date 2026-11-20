import { notFound } from "next/navigation";
import { Suspense } from "react";
import WikiEditor from "@/components/wiki-editor";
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

  const article = await getArticleById(articleId);
  if (!article) notFound();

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
