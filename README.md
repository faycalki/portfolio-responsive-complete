# Portfolio Responsive Complete

Customized fork of the Portfolio Responsive Complete by bedimcode.name

## Pages

Plain HTML, CSS and JavaScript, served as is. Only the pages in `math/` are generated.

- `index.html`: homepage
- `work/`: case studies
- `evaluations/`: evaluations of public projects, with their scripts, data and results
- `projects/`: searchable list of projects. Add a row here to describe a new project. Until then the page shows its GitHub description.
- `math/`: proofs, generated from `site/`. [site/README.md](site/README.md) explains how to add or change one.
- `functions/docs/`: shows the resumes at `/docs/`, read from [faycalki/resume](https://github.com/faycalki/resume) at every visit, so the site always has the newest ones. Cloudflare Pages runs it
- `docs/`: older copies of the resumes. Only a local preview shows them
- `data/steam-stats.json`: Steam figures, updated every six hours by a GitHub Actions workflow

Browsers keep the CSS and JavaScript files for four hours. After changing one, raise the number after `?v=` where the pages load it (for `math/`, in `site/lib/layout.mjs`), so that visitors get the new file at once.

To preview it, run `python3 -m http.server` in this folder and open http://localhost:8000.
