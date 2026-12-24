# How the math section is built

The pages in `../math/` are generated from this folder. Do not edit them by hand: change the content here and build again. Every other page of the site is plain HTML and is edited directly.

You need Node 22 or later.

```sh
cd site
npm ci
npm run build      # writes ../math/, ../assets/data/proofs.json and the KaTeX files
npm run serve      # shows the site at http://localhost:8000
npm test           # checks links, search, the shot model and the importer
```

## What to edit

| To change | Edit |
| --- | --- |
| A proof | `content/math/<name>.tex` |
| Name, links, résumé address, linked code | `content/site.mjs` |
| The menu and the footer | `lib/layout.mjs`, and the same lines in the pages written by hand. A test compares them |
| A drawing on a proof page | `lib/figures.mjs`, listed in `figures` in `lib/pages.mjs` |
| A proof to play with, such as the sliding puzzle | `lib/play.mjs` for the page, `../assets/js/play-model.js` for the rules, `../assets/js/play.js` for the buttons |
| Look | `../assets/css/math.css`. Colours, header and footer come from `../assets/css/styles.css` |

The rink on the home page is written in `../index.html`. Its model is `../assets/js/shot-model.js`, which `tests/shot.test.mjs` compares with the original Python functions.

After a change to a question, an answer or a figure, run `npm run previews` to redraw the pictures shown when a page is shared. This needs Playwright with Chromium.

`../sitemap.xml` is not part of the build, because its dates come from the git history. After you add or remove a page, commit it, run `python3 ../scripts/update_sitemap.py` and commit again. On the default branch, `update-sitemap.yml` does this after every push that changes a page.

## Adding a proof

1. Prepare drafts from your notes:

   ```sh
   npm run import -- ~/notes/Real_Analysis.tex
   ```

   This follows `\input`, `\include` and `\import`, and writes one draft for each proof or solution to `drafts/`, which git ignores. `drafts/<file>/report.md` lists missing files and figures, broken references, repeated proofs, missing dates and passages that mention another author.

2. Pick a draft. Check that it is correct, that it is your own work, and that you may publish it. A question from a textbook has to be restated in new words. Course material may need permission.

3. Move the file to `content/math/`, remove the `% DRAFT` comments and fill in the lines that start with `%%`. The file name becomes the address, so keep it once the page is public.

4. Build, then compare with the original:

   ```sh
   npm run build
   node check-source.mjs ~/notes/Real_Analysis.tex
   ```

   This confirms that every published step is word for word what you wrote.

The original notes stay outside this repository.

### Lines in a proof file

| Line | Meaning |
| --- | --- |
| `%% title:`, `question:`, `answer:` | The result, the question used as heading, and one or two sentences that answer it |
| `%% kind:` | `proof`, `worked exercise`, `definition` or `worked example` |
| `%% claim:` | Whose work it is, for example `My proof of a known result` |
| `%% topics:`, `techniques:`, `keywords:` | Separated by commas. Topics and techniques become filters |
| `%% exercise:` | Chapter and number in the book, or the section of the notes |
| `%% source:` | Which notes it comes from, when they do not follow Liebeck's book |
| `%% year:` | Only when you are sure of it |
| `%% featured:` | A number puts the entry first. The first six are shown at the top |
| `%% project:` | A connected project, only when the connection is real |
| `%% statement` | What is proved |
| `%% step: Title` | Starts a step. Add `\| decisive` to exactly one |
| `%% note` | Margin note for the step above |
| `%% define: Term` | A definition beside the step |
| `%% cut` | Marks a passage you left out, shown as […] |
| `%% fix: old -> new` | Corrects a slip on the page. The LaTeX source keeps the original, and the page lists the correction |
| `%% ref: label \| text` | Text shown for `\Autoref{label}` |

## Checks

- `npm test` needs nothing else. Run it before every push.
- `npm run test:browser` uses the pages in Chromium: keyboard, phone, screen width, accessibility rules, the way back from a proof to the search. It needs Playwright.
- `npm run check:search` prints how often the right page comes first, next to a search in titles alone. Add new questions to `held_out` in `tests/search-queries.json` before changing the ranking. The questions and the page keywords come from the same author, so the score shows whether a change broke something. It does not predict how well real visitors will search.
- `python3 checks/verify_python.py` runs the original primality, sliding puzzle and word solver code, and records what the pages must agree with. It needs NumPy and git. With `--nhl <clone of IFT-6758>` it also checks the three shot models, which needs pandas.
- `python3 checks/verify_demos.py` does the same for the demo pages (regression, Bayesian network, room scanner, guessing game, fractals). It also needs PyTorch, Node and a Java compiler.

## Privacy

The pages set no cookies and load no outside scripts or fonts. When it serves them, Cloudflare adds its Web Analytics script, which counts visits without cookies. The browser keeps the colour theme, the annotation setting and, until the tab closes, the last search result opened.

## Licences

KaTeX is under the MIT licence (`../assets/vendor/katex/LICENSE`). The Computer Modern Unicode fonts are under the SIL Open Font License (`../assets/fonts/OFL.txt`) and are reduced to the characters used here.
