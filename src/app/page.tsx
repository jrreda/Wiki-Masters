import { WikiCard } from "@/components/ui/wiki-card";
import { getArticles } from "@/lib/data/articles";

// Plain-text preview of markdown content for the card.
function summarize(markdown: string, maxLength = 200) {
  const text = markdown
    .replace(/[`*_#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength
    ? `${text.slice(0, maxLength).trimEnd()}…`
    : text;
}

export default async function Home() {
  const articles = await getArticles();

  return (
    <div>
      <main className="flex flex-col gap-6 mx-auto mt-10 max-w-2xl">
        {articles.length === 0 ? (
          <p className="text-muted-foreground text-center">No articles yet.</p>
        ) : (
          articles.map((article) => (
            <WikiCard
              key={article.id}
              title={article.title}
              author={article.author ?? "Unknown author"}
              date={article.createdAt.toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}
              summary={summarize(article.content)}
              href={`/wiki/${article.id}`}
            />
          ))
        )}
      </main>
    </div>
  );
}
