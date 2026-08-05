## The Build Pipeline {#the-build-pipeline}

The pipeline has three stages: **compose**, **render**, and **package**. They run in a single command, but knowing where one ends and the next begins is the difference between debugging and despair.

### Stage 1 — Compose

`src/compose.ts` reads `book.yaml` and walks the book's directories in order:

```ts
const SECTIONS = ["frontmatter", "parts", "chapters", "backmatter"] as const;

export function composeManuscript(bookDir: string, cfg: BookConfig, outDir: string): string {
  const files = SECTIONS.flatMap((section) =>
    listMarkdown(path.join(bookDir, section)).map((f) => path.join(bookDir, section, f)),
  );
  // ...
}
```

The output is a single `manuscript.md` written to `dist/tmp/<book>/`. This file is the **debug artifact**: if anything in the rendered output looks wrong, read the manuscript first. It is plain, boring Markdown — every part of it traceable to a source file.

### Stage 2 — Render

`src/run.ts` invokes Pandoc once per format. The common arguments are assembled in `baseArgs`:

```ts
function baseArgs(cfg: BookConfig, manuscript: string): string[] {
  const args = [manuscript, "-f", "markdown", "-t", "html5", "-s"];
  if (cfg.division) args.push("--top-level-division", cfg.division);
  if (cfg.numberSections) args.push("--number-sections");
  if (cfg.highlightStyle) args.push("--highlight-style", cfg.highlightStyle);
  return args;
}
```

Each format then adds its own arguments:

| Format | Extra arguments                                                                   | Output           |
| ------ | --------------------------------------------------------------------------------- | ---------------- |
| HTML   | `--toc`, `--include-before-body` (title page), inline `<style>`                   | `dist/<id>.html` |
| PDF    | `--pdf-engine=weasyprint` + paged-media CSS (running heads, page numbers)         | `dist/<id>.pdf`  |
| EPUB   | `--epub-cover-image`, `--split-level`, `--css assets/css/epub.css`                | `dist/<id>.epub` |
| DOCX   | `--reference-doc assets/docx/reference.docx` (custom styles, committed to git)    | `dist/<id>.docx` |

::: {.callout .warning}
**PDF engine choice matters.** This pipeline uses WeasyPrint, which renders HTML to PDF with full CSS support — including CSS Paged Media like `@page` margin boxes. LaTeX (`--pdf-engine=xelatex`) is the classic alternative but requires a TeX distribution and abandons your CSS entirely.
:::

### Stage 3 — Package

Covers are rendered from an HTML template to `cover.png` with WeasyPrint, then handed to Pandoc for the EPUB. Fonts are copied next to each book's output so that the HTML and PDF embed the same typefaces. Everything lands in `dist/<book>/`:

```text
dist/technical/
├── technical.html
├── technical.pdf
├── technical.epub
├── technical.docx
├── cover.png
└── fonts/
```

`dist/` is gitignored: the outputs are disposable, the sources are sacred.

### Running the pipeline

```bash
npm run build            # every book, every format
npm run technical        # one book, every format
npm run novel            # the other book
npm run clean            # rm -rf dist
```

The `--format` flag narrows to a single format: `npx tsx src/build.ts --book technical --format pdf`.
