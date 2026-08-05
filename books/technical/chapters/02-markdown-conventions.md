## Markdown Conventions {#markdown-conventions}

Consistency is what separates a manuscript from a pile of files. The conventions below are used throughout this book and enforced by nothing except discipline — which is to say, by you.

### Headings and structure

Book structure lives in **files**, not in a single giant document. Front matter, chapters, and back matter are separate directories; files within a directory are ordered by name with numeric prefixes.

| Directory      | Content                        | Heading level |
| -------------- | ------------------------------ | ------------- |
| `frontmatter/` | preface, dedication, copyright | `##`          |
| `chapters/`    | one file per chapter           | `#`           |
| `backmatter/`  | appendix, glossary             | `#`           |

Heading levels are chosen by the book's `division` setting in `book.yaml`: `chapter` (this book) or `part` (the novel template, where parts are `#` and chapters are `##`).

### Callouts

Callouts are the technical book's footnote. Use them sparingly, and use them for the same things: a note that would otherwise interrupt the text, a warning the reader must not miss, or a tip that speeds up the work.

::: {.callout .note}
**Note.** This is a note callout. It carries supplementary information.
:::

::: {.callout .warning}
**Warning.** This is a warning callout. The build can overwrite files in `dist/` without asking. Keep anything you care about out of that directory.
:::

::: {.callout .tip}
**Tip.** This is a tip callout. Tips make the reader's life easier.
:::

The markdown for a callout is a fenced div with a class and a bolded title line:

```markdown
::: {.callout .warning}
**Warning.** The build overwrites files in `dist/`.
:::
```

### Code blocks

Fenced code blocks with a language get syntax highlighting. Pandoc's `--highlight-style` option in `book.yaml` selects the palette; `tango` is used for this book, and `pygments`, `kate`, `monochrome`, and `espresso` are other built-ins.

```ts
export interface BookConfig {
  id: string;
  title: string;
  division: "part" | "chapter";
  numberSections: boolean;
  tocDepth: number;
  formats: string[];
}
```

Long code blocks may need a caption and a reference. Use an inline attribute list with an `id`, then link to it:

```text
[marginally improved](#listing-pipeline)
```

### Cross-references and footnotes

Pandoc resolves two kinds of references for you:

- **Cross-references** to headings, via the heading's id: see [Markdown Conventions](#markdown-conventions).
- **Footnotes**, which are collected and renumbered automatically at the end of the chapter or document.[^fn-demo]

[^fn-demo]: This footnote demonstrates the mechanism. Notice how the marker in the text is just a label — the rendered number is Pandoc's business, not yours.

### Scene breaks and thematic material

Novels use `***` on its own line for a scene break. Technical books rarely need one, but the tooling supports both, since the same Markdown pipeline is shared across book types.
