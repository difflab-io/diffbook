# Diffbook Components

MDX pages receive the retained Diffbook component map without individual imports. Use components only in `.mdx` files and keep plain documentation in `.md`.

Useful components include:

- `Notice` for callouts: `<Notice variant="info" title="Tip">Text</Notice>`.
- `QA` for a disclosure answer: `<QA question="What changed?">The answer.</QA>`.
- `Figure` for captioned media: `<Figure src="diagram.svg" alt="System diagram" caption="Request flow" />`.
- `Chart`, `Quiz`, `SingleChoiceQuestion`, `MultipleChoiceQuestion`, and `NumericQuestion` for interactive learning.
- `CodeBlockCopy`, `MultiFileCodeBlock`, and `LanguageTabsCodeBlock` for code examples.
- `Mermaid`, `Manim`, and `YouTube` for rich content.

Do not treat layout components such as `Card`, `Hero`, `Navbar`, `Sidebar`, or `OnThisPage` as arbitrary page-content components. There is no component override directory or generated application source workflow in the active product.

Components work in both `mode: docs` and `mode: book`, and render for root-routed `dev`, root-routed `preview`, and explicit-project static `export` as well as catalog pages.
