import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { BookConfig } from "./config.js";
import { composeManuscript, titlepageHtml } from "./compose.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const TMP = path.join(DIST, "tmp");

function run(cmd: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"] });
    child.on("error", (err) => reject(new Error(`failed to spawn ${cmd}: ${err.message}`)));
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exited with code ${code}`)),
    );
  });
}

function runCapture(cmd: string, args: string[], cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.on("error", (err) => reject(new Error(`failed to spawn ${cmd}: ${err.message}`)));
    child.on("exit", (code) =>
      code === 0 ? resolve(out) : reject(new Error(`${cmd} exited with code ${code}`)),
    );
  });
}

function highlightCss(style: string): Promise<string> {
  const sample = writeTemp("highlight-sample.md", "```bash\nsample\n```\n");
  return runCapture("pandoc", [sample, "-t", "html5", "-s", "--syntax-highlighting", style], ROOT).then(
    (html) => {
      const m = html.match(/<style[^>]*>([\s\S]*?)<\/style>/);
      if (!m) throw new Error(`no style block in pandoc output for highlight style '${style}'`);
      const css = m[1];
      const i = css.search(/\/\* (?:CSS for syntax highlighting|Highlighting)/);
      if (i < 0) throw new Error(`no highlighting css in pandoc output for style '${style}'`);
      return css.slice(i).trim();
    },
  );
}

function styleHeader(cfg: BookConfig, ...cssFiles: string[]): string {
  const bookCss = path.join(ROOT, "assets", "css", "books", `${cfg.id}.css`);
  const css = [...cssFiles, bookCss]
    .filter((f) => f && existsSync(f))
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
  return `<style>\n${css}\n</style>`;
}

function writeTemp(name: string, content: string): string {
  mkdirSync(TMP, { recursive: true });
  const p = path.join(TMP, name);
  writeFileSync(p, content);
  return p;
}

function tempRel(name: string): string {
  return path.relative(ROOT, path.join(TMP, name));
}

function inputArgs(cfg: BookConfig, manuscript: string): string[] {
  const args = [manuscript, "-f", "markdown"];
  if (cfg.division) args.push("--top-level-division", cfg.division);
  if (cfg.numberSections) args.push("--number-sections");
  if (cfg.highlightStyle) args.push("--syntax-highlighting", cfg.highlightStyle);
  return args;
}

function htmlArgs(cfg: BookConfig, manuscript: string): string[] {
  return [...inputArgs(cfg, manuscript), "-t", "html5", "-s"];
}

async function buildHtml(cfg: BookConfig, manuscript: string, outDir: string): Promise<void> {
  const header = writeTemp(`${cfg.id}-html-style.html`, styleHeader(cfg, "assets/css/base.css", "assets/css/screen.css"));
  const title = writeTemp(`${cfg.id}-titlepage.html`, titlepageHtml(cfg));
  const args = [
    ...htmlArgs(cfg, manuscript),
    "--metadata=title:",
    "--metadata=pagetitle:" + cfg.title,
    ...(cfg.tocDepth > 0 ? ["--toc", "--toc-depth", String(cfg.tocDepth)] : []),
    "--include-in-header", header,
    "--include-before-body", title,
    "-o", path.join(outDir, `${cfg.id}.html`),
  ];
  await run("pandoc", args, ROOT);
}

async function buildPdf(cfg: BookConfig, manuscript: string, outDir: string): Promise<void> {
  const header = writeTemp(`${cfg.id}-pdf-style.html`, styleHeader(cfg, "assets/css/base.css", "assets/css/print.css"));
  const title = writeTemp(`${cfg.id}-pdf-titlepage.html`, titlepageHtml(cfg));
  const args = [
    ...htmlArgs(cfg, manuscript),
    "--metadata=title:",
    ...(cfg.tocDepth > 0 ? ["--toc", "--toc-depth", String(cfg.tocDepth)] : []),
    "--include-in-header", header,
    "--include-before-body", title,
    "--pdf-engine=weasyprint",
    "--pdf-engine-opt=--base-url=" + outDir,
    "-o", path.join(outDir, `${cfg.id}.pdf`),
  ];
  await run("pandoc", args, ROOT);
}

async function buildEpub(cfg: BookConfig, manuscript: string, outDir: string): Promise<void> {
  let cssArg = "assets/css/epub.css";
  if (cfg.highlightStyle) {
    const highlight = await highlightCss(cfg.highlightStyle);
    const name = `${cfg.id}-epub-style.css`;
    writeTemp(name, highlight + "\n" + readFileSync(path.join(ROOT, "assets", "css", "epub.css"), "utf8"));
    cssArg = tempRel(name);
  }
  const args = [
    ...inputArgs(cfg, manuscript),
    "-t", "epub3",
    "--toc", "--toc-depth", String(cfg.tocDepth || 2),
    "--split-level=" + cfg.epubChapterLevel,
    "--css", cssArg,
  ];
  for (const font of cfg.fonts) args.push("--epub-embed-font", font);
  if (existsSync(path.join(outDir, "cover.png"))) {
    args.push("--epub-cover-image", path.join(outDir, "cover.png"));
  }  args.push("-o", path.join(outDir, `${cfg.id}.epub`));
  await run("pandoc", args, ROOT);
}

async function buildDocx(cfg: BookConfig, manuscript: string, outDir: string): Promise<void> {
  const args = [
    manuscript,
    "-f", "markdown",
    "--reference-doc", "assets/docx/reference.docx",
    ...(cfg.tocDepth > 0 ? ["--toc", "--toc-depth", String(cfg.tocDepth)] : []),
    "-o", path.join(outDir, `${cfg.id}.docx`),
  ];
  await run("pandoc", args, ROOT);
}

async function renderCover(cfg: BookConfig, outDir: string): Promise<void> {
  const coverHtml = path.join(ROOT, "assets", "covers", `${cfg.id}.html`);
  if (!existsSync(coverHtml)) return;
  const coverPdf = path.join(outDir, "cover.tmp.pdf");
  const coverPng = path.join(outDir, "cover.png");
  await run("weasyprint", [coverHtml, coverPdf], ROOT);
  await run("pdftoppm", ["-png", "-r", "150", coverPdf, path.join(outDir, "cover.tmp")], ROOT);
  renameSync(path.join(outDir, "cover.tmp-1.png"), coverPng);
  rmSync(coverPdf, { force: true });
}

export async function buildBook(cfg: BookConfig): Promise<void> {
  const bookDir = path.join(ROOT, "books", cfg.id);
  const outDir = path.join(DIST, cfg.id);
  mkdirSync(outDir, { recursive: true });
  cpSync(path.join(ROOT, "assets", "fonts"), path.join(outDir, "fonts"), { recursive: true });

  const manuscriptFile = composeManuscript(bookDir, cfg, path.join(TMP, cfg.id));

  const formats = cfg.formats;
  await renderCover(cfg, outDir);
  if (formats.includes("html")) {
    await buildHtml(cfg, manuscriptFile, outDir);
    console.log(`  html  -> dist/${cfg.id}/${cfg.id}.html`);
  }
  if (formats.includes("pdf")) {
    await buildPdf(cfg, manuscriptFile, outDir);
    console.log(`  pdf   -> dist/${cfg.id}/${cfg.id}.pdf`);
  }
  if (formats.includes("epub")) {
    await buildEpub(cfg, manuscriptFile, outDir);
    console.log(`  epub  -> dist/${cfg.id}/${cfg.id}.epub`);
  }
  if (formats.includes("docx")) {
    await buildDocx(cfg, manuscriptFile, outDir);
    console.log(`  docx  -> dist/${cfg.id}/${cfg.id}.docx`);
  }
}
