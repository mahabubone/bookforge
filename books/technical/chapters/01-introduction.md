## Introduction {#introduction}

Writing a book is a software problem with a literary soul. The content needs to be authored, reviewed, versioned, and merged; the output needs to look like a book — on paper, on screens, and on e-readers.

This pipeline treats a book as a **project** rather than a document. The repository layout looks like this:

```text
books/technical/
├── book.yaml          # metadata + build options for this book
├── frontmatter/       # preface, dedication, copyright page
├── chapters/          # one file per chapter, numbered
└── backmatter/        # appendices, glossary
```

### Why Markdown

Markdown is the lowest-friction format that still carries structure. It is readable in a terminal, diffable line by line, and editable by any tool that can open a text file. Footnotes, definition lists, and fenced code blocks give it enough structure for real books without requiring you to learn a typesetting language.[^1]

[^1]: If you later need finer control, Pandoc's Markdown is a superset: it adds math, citations, raw blocks, and custom attributes while remaining compatible with plain Markdown readers.

### Why Pandoc

Pandoc is the oldest and most battle-tested document converter in existence. It reads Markdown and writes HTML, EPUB, DOCX, ODT, PDF, and dozens of other formats. Because it is a command-line tool, it composes beautifully with a build script — which is exactly what this pipeline does.

### Why a build script

A small TypeScript script orchestrates the pieces: it composes the manuscript from its parts, renders a cover, and calls Pandoc once per output format with the right arguments. The script is short enough to read in one sitting and is committed to git alongside your book.

::: {.callout .tip}
**Start a new book by copying a template.** Duplicate `books/novel/` or `books/technical/`, edit `book.yaml`, and start writing chapter files. The build script discovers any directory that contains a `book.yaml`.
:::
