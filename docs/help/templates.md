# Templates

A template is a ready-made document with sample text: headings, equations, tables, a diagram, citations and the statements a journal asks for. You replace the sample text with your own and keep the structure.

## Start from a template

1. Click **File → New** (Ctrl+N opens a blank document; the New page is one click further).
2. Pick a template. Type in **Search templates** to find one by name or topic, for example `confluence`, `LinkedIn` or `reviewers`.
3. Click it.

- A template without citations opens at once as a new document.
- A template with citations asks where to save the new document first. Markooj writes the document and its `references.bib` side by side, so every citation works straight away. If the folder already has a `references.bib`, you choose whether to add the template's references to it.

The templates come in groups:

| Group | Templates |
| --- | --- |
| Research papers | Original research article (IMRaD), review article, technical note, case study, conference paper, thesis chapter, research proposal, lab report |
| Blog posts | Explainer, how-to with Python code, list post, opinion, field notes, plain-language summary of a paper |
| LinkedIn posts | New paper, lesson learned, event recap, call for students or collaborators, milestone, carousel outline, question or poll |
| Letters, reports and teaching | Cover letter, response to reviewers, conference abstract, poster outline, academic CV, technical report, meeting minutes, lecture notes, exam paper with its solution key |
| Quick start | The short layouts from earlier versions: research paper, literature review, lab notebook and more |

The sample topics come from water engineering: river confluences, sediment transport, floods, dams and eco-hydraulics. Numbers in the sample tables are marked as sample data; the references are real, classic papers you can check.

## Make your own template

1. Open the document you want to reuse.
2. Click **File → Save As / Export → Save as template…**, or press Alt+Q and type *Save as template*.
3. Give it a name and, if you like, one line about it.

It appears in **File → New → My templates**, with its bibliography. To remove one of your templates, right-click it there and choose **Remove this template**.

Your templates are kept in your Markooj folder, in `templates` (**Help → Markooj folders** has an **Open** button for it). Each one is a plain Markdown file, so you can also copy templates there by hand or share them with colleagues.

## Write a template by hand

A template is a Markdown file with three extra lines in its front matter. Markooj shows them in the gallery and leaves them out of the new document:

```yaml
---
template-name: Field report
template-group: mine
template-description: One line that says what it is for.
title: Field report
---
```

Put a BibTeX file with the same name next to it (`field-report.bib`) and the template asks where to save, like the research papers.
