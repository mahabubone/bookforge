---
name: bookforge
description: Book authoring and publishing pipeline — Markdown sources composed into HTML, PDF, EPUB, DOCX via a TypeScript/Node build around Pandoc, with custom CSS aesthetics (WeasyPrint PDF engine), generated covers, and non-Latin (Bangla/Bengali) script support. Use when writing, scaffolding, or building books, novels, technical guides, or manuscripts; when running or troubleshooting book builds (pandoc, weasyprint, epub, cover generation); when adding non-Latin script support to documents; when building new formats from markdown. Source repo: https://github.com/mahabubone/bookforge
---

# BookForge — markdown → book publishing pipeline

A git-friendly book project: plain Markdown source per book, composed and rendered by a small TypeScript pipeline that calls **pandoc** (HTML/EPUB/DOCX) and **WeasyPrint** (PDF via CSS Paged Media). Outputs: `<book>.html`, `<book>.pdf`, `<book>.epub`, `<book>.docx`, `cover.png`.

The full working reference implementation (with two English and two Bangla sample books) is at `https://github.com/mahabubone/bookforge` — clone it and copy `books/<id>/` + `assets/` + `src/` as the starting template.

## Requirements

| Tool | Why | Notes |
| --- | --- | --- |
| `pandoc` ≥ 3.10 | rendering engine | install binary to `~/.local/bin` |
| `weasyprint` CLI (v61+) | PDF engine | v69 CLI is **PDF-only** — PNG output was removed |
| `pdftoppm` (poppler-utils) | cover.png rendering | weasyprint → PDF → pdftoppm → PNG |
| Node ≥ 20 + npm | build script | deps: `yaml`, `tsx`, `typescript` |
| fonts in fontconfig | PDF/cover fonts | copy TTFs to `~/.fonts` + `fc-cache -f` |

Fonts: OFL-licensed, committed under `assets/fonts/` (Source Serif 4, Source Sans 3, JetBrains Mono, Noto Serif/Sans Bengali). Also declared via `@font-face` with `url(fonts/...)` for browser HTML.

## Repository layout

```
books/<book-id>/
  book.yaml            # metadata + build options (required — directory discovery key)
  frontmatter/         # dedication, copyright, preface  (## headings)
  parts/               # novel only: part openers        (# headings)
  chapters/            # one file per chapter, numbered  (# or ##)
  backmatter/          # appendix, glossary, acknowledgments
assets/
  css/base.css         # shared typography + components (inlined into HTML/PDF head)
  css/print.css        # CSS Paged Media: @page, running heads, page numbers
  css/screen.css       # browser-only layout
  css/epub.css         # reader-safe, self-contained
  css/books/<id>.css   # optional per-book overrides (loaded if present)
  covers/<id>.html     # cover template → cover.png
  docx/reference.docx  # DOCX style sheet (git-committed)
  fonts/               # embedded fonts
src/
  build.ts             # CLI: --book (repeatable), --format (repeatable), --all
  config.ts            # book.yaml schema + book discovery
  compose.ts           # manuscript composition + title page HTML
  run.ts               # per-format pandoc/weasyprint invocations
```

Build artifacts go to `dist/<book-id>/` (+ `dist/tmp/<book-id>/manuscript.md` debug artifact). `dist/` is gitignored; sources and assets are committed.

## Workflow

1. **Scaffold**: copy `books/novel/` (fiction: `division: part`, `#` = parts, `##` = chapters) or `books/technical/` (`division: chapter`, `#` = chapters). Any directory containing `book.yaml` is discovered automatically.
2. **Author**: write one Markdown file per chapter in `chapters/`, numeric prefixes (`01-…`, `02-…`). Front/back matter likewise.
3. **Build**: `npm run build` (all books, all formats) or `npx tsx src/build.ts --book <id> --format pdf --format epub`.
4. **Verify** (see checklist below) and iterate on aesthetics in `base.css` — HTML and PDF share it.

## book.yaml schema

```yaml
id: novel
title: The Cartographer's Shadow
subtitle: A Novel of Maps and Memory
author: A. N. Author
lang: bn                      # flows into HTML lang attr + EPUB metadata
date: 2026
description: ...
isbn: ...
genreLabel: একটি উপন্যাস       # title-page kicker override (non-English books)
division: part                # "part" (parts + chapters) | "chapter"
numberSections: false         # technical books: true
tocDepth: 2                   # 0 = no TOC in HTML/PDF; EPUB always gets TOC
highlightStyle: tango         # pandoc syntax palette (technical books)
epubChapterLevel: 1           # EPUB split level
fonts: [assets/fonts/bengali-serif.ttf, assets/fonts/bengali-sans.ttf]  # EPUB-embedded fonts
formats: [html, pdf, epub, docx]
```

## Markdown conventions

- **Fenced divs MUST use attribute syntax** — `::: {.callout .note}` — because pandoc 3.10.1 has a regression where short form `::: callout note` parses as literal text. This is the single most common bug in this pipeline.
- Components: `::: {.callout .note|.warning|.tip}`, `::: {.epigraph}`, `::: {.dedication}`, `::: {.copyright}`. Callout title: `**Title.** text`.
- Scene break (novel): `***` on its own line → centered ✦ ornament (CSS `hr::after`).
- Footnotes: `[^1]` / `[^1]: ...` — renumbered automatically.
- Cross-references: `[text](#heading-id)`; explicit ids via `{#id}` on headings.
- Glossary: pandoc definition lists (`term` / `: definition`).
- Code: fenced blocks with a language tag get syntax highlighting via `--syntax-highlighting`.

## Pipeline details (per format)

- **HTML**: `-t html5 -s`, inline `<style>` (base + screen + per-book css), custom title page via `--include-before-body`, `--metadata=title:` to suppress pandoc's default title block (it would duplicate the custom one).
- **PDF**: same HTML → `--pdf-engine=weasyprint --pdf-engine-opt=--base-url=<outDir>` (so relative `url(fonts/...)` resolves). Paged media: `@page` margin boxes for page numbers and running headers (`string-set`/`string()`); named `@page chapter-page` gives headers only on chapter pages (part openers and front matter stay clean).
- **EPUB**: `-t epub3 --split-level --epub-cover-image --css`. See gotchas for highlighting CSS.
- **DOCX**: `--reference-doc assets/docx/reference.docx` (generate once via `pandoc --print-default-data-file reference.docx`, commit it).
- **Covers**: `assets/covers/<id>.html` with `@page { size: 1000px 1500px }` → weasyprint to PDF → `pdftoppm -png -r 150` → `cover.png` (1563×2344). The PNG feeds the EPUB.

## Known gotchas (all verified)

1. **pandoc ≥ 3.10 renames**: `--highlight-style` → `--syntax-highlighting`; `--print-highlight-css` removed (use `--print-highlight-style` = JSON, not CSS). Highlight CSS section marker text changed to `/* CSS for syntax highlighting */` (old: `/* Highlighting */`).
2. **EPUB syntax highlighting is class-only**: pandoc's EPUB writer emits `<span class="kw">` without inline colors and its EPUB template adds no highlight CSS. Fix: render a throwaway standalone HTML containing a real highlighted block (`bash`, not `text` — unhighlightable languages emit no highlight CSS at all), extract the `<style>` content from the `/* CSS for syntax highlighting */` marker, prepend it to `epub.css` in the stylesheet passed to `--css`.
3. **EPUB writer drops absolute-path `--css` files** silently — pass CSS paths relative to the working directory (e.g. `dist/tmp/<id>-epub-style.css` as `dist/tmp/…`, not `/abs/path/…`).
4. **EPUB embedded fonts**: `--epub-embed-font` only copies the files; you must declare `@font-face` yourself in `epub.css` with pandoc's documented `src:url("../fonts/<basename>.ttf")` (relative to `EPUB/styles/`).
5. **WeasyPrint**: no PNG output in CLI (v61+); no `overflow-x`; no `@media` queries (keep those in `screen.css`); `@font-face { font-weight: 100 900 }` ranges rejected — declare per-weight faces (400/700) with the same file.
6. **Bengali/non-Latin scripts**: `letter-spacing` and `text-transform` break conjunct shaping — neutralize them in the per-book CSS for headings, title page, callout titles, table headers, and running headers. `pdftotext` scrambles Bengali glyph order in extraction — that's an extraction artifact, not a rendering error (WeasyPrint shapes via Pango/HarfBuzz).
7. **PDF fonts**: embed + subset automatically (verify with `pdffonts`); fonts must be in fontconfig for WeasyPrint, and in `@font-face` with `fonts/` relative urls for browser HTML (copy `assets/fonts` next to HTML output).

## Verification checklist

```bash
npx tsc --noEmit                    # TS clean
file dist/<id>/cover.png            # must say "PNG image data", not "PDF document"
unzip -t dist/<id>/<id>.epub        # zip integrity
pdffonts dist/<id>/<id>.pdf         # custom fonts embedded (BookSerif/BookSans/BookMono/Bengali*)
pdfinfo dist/<id>/<id>.pdf          # page count / size
unzip -p dist/<id>/<id>.epub EPUB/styles/stylesheet1.css | grep -c "span.kw"   # highlight CSS present when highlightStyle set
```

## Customization paths

- New format: add a `buildX` in `src/run.ts` + `--format` entry.
- Per-book look: `assets/css/books/<id>.css` (auto-included if present).
- Math/citations/pandoc Lua filters: slot into `inputArgs` in `src/run.ts`.
- PDF engine alternatives: `xelatex` (needs TeX, ignores CSS) or `typst`.
