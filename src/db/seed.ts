import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { seed } from "drizzle-seed";
import { articles } from "./schema";

// Runs under tsx, outside Next.js: load .env ourselves. Builds its own client
// because `@/db` imports "server-only", which throws outside a React Server bundle.
config({ path: ".env", quiet: true });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set");
const db = drizzle(databaseUrl);

const SEED_COUNT = 25;
const SEED = 1337;

const CONTENT = [
  "*Sometimes I think the best way to debug JavaScript is to pretend the bug is shy.*\nI whisper `console.log` into its ear and if it doesn't blush I add more `console.log`.\nIf it still won't blush, I rename the file and call it \"ancient wisdom.md\" and hope for the best.",
  "**If a website loads slowly in the forest and no one's there to notice, is it still a performance problem?**\nI like to leave a `TODO: optimize` comment so future me has something to feel guilty about.\nOne day we'll invent a framework that fixes itself, and then we'll all feel obsolete and oddly relieved.",
  "Sometimes I imagine AI as a polite librarian that keeps rearranging your code into mysterious haikus.\nIt writes tests, then writes more tests for the tests, then asks me where it left my keys.\nI rewarded it with a coffee emoji and it returned my `null` reference with a sonnet.",
  'I like to think of CSS as a quiet conspiracy between `div`s and `float`.\nWhen they get together they whisper, "let\'s be unpredictable today," and the layout obliges.\nIf you catch them plotting, throw a `grid` at them and walk away slowly.',
  "There is nothing more spiritual than finally getting `npm install` to finish without errors.\nFor a moment you stand at the terminal and gaze into the dependency graph like it's a small, compliant cosmos.\nThen some transitive package updates and the quiet cosmos becomes chaos again.",
  '*A good commit message is like a fortune cookie: concise, mysterious, and slightly optimistic.*\nI once wrote "fix stuff" and the repo forgave me because the tests passed.\nAt the release party we all toasted with empty energy drink cans and the CI kept humming like a lullaby.',
  'When AI suggests a refactor, I nod like a Jedi and say "use the Force."\nThen I open the PR and watch the humans argue about semicolons.\nIf the argument ends in a 2–1 vote and a bike-shedding session, progress has been made.',
  'The best time to deploy is always after you\'ve gone home, fed your plants, and forgotten that you deployed.\nIf something goes wrong, call it a "surprise feature" and add it to the changelog under `enhancement`.\nEventually your users will love it, or you\'ll rename it to "beta until further notice."',
  "I entered a room once and the whiteboard asked for my opinion on the architecture.\nI drew a smiley face and wrote `microservices` under it because the smiley was clearly decoupled.\nThe next sprint we replaced the smiley with a service and everything worked *but* the coffee machine stopped responding.",
  "If code is poetry, then React is free verse and TypeScript is the editor who insists on footnotes.\nI like writing components that are tiny, honest, and slightly apologetic.\nWhen they render, they clap politely and the browser pretends it wasn't moved to tears.",
];

async function main() {
  console.log(`🌱 Starting DB seed with seed ${SEED}...`);

  // Neon Auth owns neon_auth."user"; we only read from it. Sign up in the app
  // first if it's empty, so seeded articles point at a real author.
  console.log("🔎 Querying existing users...");
  const { rows: users } = await db.execute<{ id: string }>(
    sql`select id from neon_auth."user" order by "createdAt"`,
  );
  if (users.length === 0) {
    throw new Error("No users in neon_auth.user — sign up in the app first.");
  }
  const authorIds = users.map((user) => String(user.id));
  console.log(`👥 Using ${authorIds.length} user(s) as authors`);

  console.log("🧹 Truncating articles table...");
  await db.execute(sql`truncate table ${articles} restart identity cascade`);

  console.log("🍩 Seeding with drizzle-seed...");
  await seed(db, { articles }, { seed: SEED }).refine((funcs) => ({
    articles: {
      count: SEED_COUNT,
      columns: {
        title: funcs.loremIpsum({ sentencesCount: 1 }),
        slug: funcs.valuesFromArray({
          values: Array.from(
            { length: SEED_COUNT },
            (_, i) => `seed-article-${i + 1}`,
          ),
          isUnique: true,
        }),
        content: funcs.valuesFromArray({ values: CONTENT }),
        imageUrl: funcs.default({ defaultValue: null }),
        published: funcs.default({ defaultValue: true }),
        authorId: funcs.valuesFromArray({ values: authorIds }),
        createdAt: funcs.timestamp(),
        updatedAt: funcs.timestamp(),
      },
    },
  }));
  console.log(`✅ Inserted ${SEED_COUNT} article(s)`);

  // drizzle-seed writes explicit ids, so the serial sequence never advanced.
  // Point it past MAX(id) so the app's next insert doesn't collide.
  await db.execute(
    sql`select setval(pg_get_serial_sequence('articles', 'id'), coalesce(max(id), 0) + 1, false) from ${articles}`,
  );
  console.log("✅ Sequence synced");
}

main().catch((err) => {
  console.error("💥 Seed failed:", err);
  process.exit(1);
});
