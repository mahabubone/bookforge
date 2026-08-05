import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { BookConfig } from "./config.js";
import { listMarkdown } from "./config.js";

const SECTIONS = ["frontmatter", "parts", "chapters", "backmatter"] as const;

export function composeManuscript(bookDir: string, cfg: BookConfig, outDir: string): string {
  const files = SECTIONS.flatMap((section) =>
    listMarkdown(path.join(bookDir, section)).map((f) => path.join(bookDir, section, f)),
  );

  const meta: Record<string, string> = {
    title: cfg.title,
    author: cfg.author,
    lang: cfg.lang,
  };
  for (const key of ["subtitle", "date", "description", "isbn"] as const) {
    if (cfg[key]) meta[key] = cfg[key];
  }

  const yaml = "---\n" + Object.entries(meta).map(([k, v]) => `${k}: "${v}"`).join("\n") + "\n---\n\n";
  const body = files.map((f) => readFileSync(f, "utf8").trim()).join("\n\n\n");

  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "manuscript.md");
  writeFileSync(outPath, yaml + body + "\n");
  return outPath;
}

export function titlepageHtml(cfg: BookConfig): string {
  const kind = cfg.genreLabel ?? (cfg.division === "part" ? "A Novel" : "Technical Handbook");
  return [
    `<div class="titlepage">`,
    `  <div class="tp-kicker">${kind}</div>`,
    `  <h1 class="tp-title">${cfg.title}</h1>`,
    cfg.subtitle ? `  <div class="tp-subtitle">${cfg.subtitle}</div>` : "",
    `  <div class="tp-rule"></div>`,
    `  <div class="tp-author">${cfg.author}</div>`,
    cfg.date ? `  <div class="tp-imprint">${cfg.date}</div>` : "",
    `</div>`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}
