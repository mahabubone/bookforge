## Appendix — Command Reference {#command-reference}

The commands you will actually type, in one place.

### Setup (first time)

```bash
# install pandoc (any version >= 3.0)
curl -sL https://github.com/jgm/pandoc/releases/download/3.10.1/pandoc-3.10.1-linux-amd64.tar.gz \
  | tar -xz -C /tmp && cp /tmp/pandoc-3.10.1/bin/pandoc ~/.local/bin/

# project dependencies
npm install

# regenerate the DOCX reference document (commit the result)
pandoc -o assets/docx/reference.docx --print-default-data-file reference.docx
```

### Everyday

```bash
npm run build                       # all books, all formats
npm run technical                   # one book
npm run novel
npx tsx src/build.ts --book novel --format html --format epub
npm run clean                       # remove dist/
```

### Troubleshooting

| Symptom                                   | Likely fix                                              |
| ----------------------------------------- | ------------------------------------------------------- |
| `pandoc: command not found`               | Reinstall pandoc, or add `~/.local/bin` to `PATH`.      |
| PDF has no page numbers                    | Check `print.css`; WeasyPrint needs `@page` margin boxes |
| Fonts fall back to a default in the PDF   | Run `fc-cache -f`; fonts live in `~/.fonts`.            |
| EPUB ignores the styling                  | This is normal; `epub.css` is intentionally minimal.    |
