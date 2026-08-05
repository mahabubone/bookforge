import path from "node:path";
import { loadBookConfig, findBooks } from "./config.js";
import { buildBook } from "./run.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const BOOKS_DIR = path.join(ROOT, "books");

function parseArgs(argv: string[]): { books?: string[]; formats?: string[] } {
  const result: { books?: string[]; formats?: string[] } = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--book") {
      result.books = result.books ?? [];
      result.books.push(argv[++i]);
    } else if (arg === "--format") {
      result.formats = result.formats ?? [];
      result.formats.push(argv[++i]);
    } else if (arg === "--all") result.books = undefined;
  }
  return result;
}

async function main(): Promise<void> {
  const { books, formats } = parseArgs(process.argv.slice(2));
  const targets = books ?? findBooks(BOOKS_DIR);

  for (const id of targets) {
    const cfg = loadBookConfig(path.join(BOOKS_DIR, id));
    if (formats) cfg.formats = formats;
    console.log(`\n== ${cfg.title} (${id}) ==`);
    await buildBook(cfg);
  }
  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
