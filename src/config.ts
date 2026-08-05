import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";

export interface BookConfig {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  lang: string;
  date?: string;
  description?: string;
  isbn?: string;
  cover?: string;
  genreLabel?: string;
  division: "part" | "chapter";
  numberSections: boolean;
  tocDepth: number;
  highlightStyle?: string;
  epubChapterLevel: number;
  fonts: string[];
  formats: string[];
}

const DEFAULTS = {
  division: "chapter",
  numberSections: false,
  tocDepth: 0,
  epubChapterLevel: 1,
  fonts: [],
  formats: ["html", "pdf", "epub", "docx"],
  lang: "en",
} as const;

export function loadBookConfig(bookDir: string): BookConfig {
  const raw = parse(readFileSync(path.join(bookDir, "book.yaml"), "utf8")) ?? {};
  return { ...DEFAULTS, ...raw } as BookConfig;
}

export function naturalSort(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function listMarkdown(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md")).sort(naturalSort);
}

export function findBooks(root: string): string[] {
  return readdirSync(root)
    .filter((name) => existsSync(path.join(root, name, "book.yaml")))
    .sort();
}
