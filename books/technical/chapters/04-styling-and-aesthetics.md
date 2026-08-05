## Styling and Aesthetics {#styling-and-aesthetics}

Each output format needs its own aesthetic strategy, because each format has different constraints. The shared pieces live in `assets/` and are committed to git.

### Typefaces

Three open-licensed families ship with the pipeline, downloaded at setup time and installed both for the browser (`@font-face` with relative `url()` paths) and for WeasyPrint via fontconfig:

| Role          | Family            | Used for                                     |
| ------------- | ----------------- | -------------------------------------------- |
| Body text     | Source Serif 4    | paragraphs, headings (novel)                 |
| UI / headings | Source Sans 3     | headings, callouts, tables (technical)       |
| Code          | JetBrains Mono    | code blocks, inline code                     |

The fonts are variable fonts, declared in CSS with a weight range:

```css
@font-face {
  font-family: "BookSerif";
  src: url(fonts/serif-var.ttf) format("truetype");
  font-weight: 100 900;
}
```

### CSS strategy

`assets/css/` holds three stylesheets:

- **`base.css`** — shared typography, colors, and components (callouts, epigraphs, title page, scene breaks, tables). Inlined into the HTML `<head>` by the build script.
- **`screen.css`** — browser extras: reading column width, generous line height, subtle background.
- **`print.css`** — CSS Paged Media: `@page` size and margins, running headers with the chapter title, page numbers in the footer, widows and orphans control.

The PDF is rendered by WeasyPrint from the same HTML the browser displays, so **print and screen share 90% of their CSS**. This is the core of the "custom aesthetic" story: one design, two media.

```css
@page {
  size: 6in 9in;
  margin: 0.9in 0.85in;
  @bottom-center {
    content: counter(page);
    font-family: "BookSans";
    font-size: 8pt;
    color: #8a6f4d;
  }
}
```

### EPUB

EPUB readers render with their own engines and ignore most of your CSS, so `epub.css` is intentionally conservative: generous line height, serif body, no fixed widths, no absolute positioning. Page breaks are controlled with `page-break-before` on headings — the one EPUB feature that matters for book feel.

```css
h1, h2 { page-break-before: always; }
```

### DOCX

Word processors ignore your CSS entirely. Instead, `assets/docx/reference.docx` defines named paragraph styles (e.g. `First Paragraph`, `Body Text`, `Callout Note`) that Word users can see and adjust in the Styles pane. The file is generated once with `pandoc --print-default-data-file reference.docx` and committed, so every DOCX you produce starts from the same style sheet.

### Covers

Cover art is generated, not drawn: each book has an HTML template in `assets/covers/` with a `@page` sized to the book's aspect ratio. WeasyPrint renders it to `cover.png`, which feeds the EPUB and can be dropped into any print workflow.

::: {.callout .tip}
**Iterate on aesthetics in the HTML.** Because PDF and HTML share CSS, edit `base.css`, rebuild, and refresh the browser. Only when the screen version is right should you check the PDF — the paged-media rules in `print.css` are the only part that differs.
:::
