// The page around every math page. The header and footer are the ones of the other pages, which
// are written by hand, so a change there has to be made here too. tests/pages.test.mjs compares them.
import { site } from '../content/site.mjs';
import { esc } from './html.mjs';

export const relative = (depth) => (p) => `${'../'.repeat(depth)}${p}` || './';

const mail = `<!--email_off--><a href="mailto:${site.email}">${site.email}</a><!--/email_off-->`;

export function page({ path, title, description, body, depth, current, image, type = 'website', scripts = [], robots }) {
  const u = relative(depth);
  const url = site.url + path;
  return `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
${robots ? `    <meta name="robots" content="${robots}">` : `    <link rel="canonical" href="${url}">
    <meta name="robots" content="max-image-preview:large">
    <meta property="og:type" content="${type}">
    <meta property="og:site_name" content="${site.name}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${site.url}${image}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(`The title “${title.replace(/ \| .*$/, '')}” with a picture, formula or passage from the page`)}">
    <meta name="twitter:card" content="summary_large_image">`}
    <link rel="icon" href="${u('favicon.ico')}" sizes="48x48">
    <link rel="icon" type="image/png" sizes="96x96" href="${u('assets/img/favicon-96.png')}">
    <link rel="icon" type="image/svg+xml" href="${u('assets/img/favicon.svg')}">
    <link rel="apple-touch-icon" href="${u('apple-touch-icon.png')}">
    <script>
        document.documentElement.classList.add('js');
        try { if (localStorage.theme) document.documentElement.dataset.theme = localStorage.theme } catch (err) { /* storage is blocked */ }
    </script>
    <link rel="preload" href="${u('assets/fonts/schibsted-grotesk-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${u('assets/vendor/katex/katex.css')}">
    <link rel="stylesheet" href="${u('assets/css/styles.css?v=4')}">
    <link rel="stylesheet" href="${u('assets/css/math.css?v=4')}">
    <script src="${u('assets/js/main.js?v=4')}" defer></script>
${['math.js', ...scripts].map((s) => `    <script type="module" src="${u(`assets/js/${s}?v=4`)}"></script>`).join('\n')}
</head>

<body>
    <a class="skip" href="#main">Skip to content</a>
    <header class="header">
        <p class="header__who"><a class="header__name" href="${u('')}">${site.name}</a> <span>${site.role}</span></p>
        <nav class="nav" aria-label="Main">
            <a href="${u('')}#work">Work</a>
            <a href="${u('')}#experience">Experience</a>
            <a href="${u('projects/')}">All projects</a>
            <a href="${u('demos/')}">Demos</a>
            <a href="${u('math/')}"${current ? ' aria-current="page"' : ''}>Math</a>
            <details class="menu">
                <summary>Résumés</summary>
                <ul>
                    <li><a href="${site.resume}">AI/ML résumé (PDF)</a></li>
                    <li><a href="${site.softwareResume}">Software résumé (PDF)</a></li>
                </ul>
            </details>
            <a href="${u('')}#contact">Contact</a>
            <button class="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="false" hidden>
                <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor"/></svg>
            </button>
        </nav>
    </header>

    <main id="main" class="math">
${body.trim()}
    </main>

    <footer class="footer">
        <p>© ${site.name}, All Rights Reserved.<br>${site.role}</p>
        <ul class="links">
            <li>${mail}</li>
            <li><a href="${site.linkedin}">LinkedIn</a></li>
            <li><a href="${site.github}">GitHub</a></li>
            <li><a href="${site.resume}">AI/ML résumé (PDF)</a></li>
            <li><a href="${site.softwareResume}">Software résumé (PDF)</a></li>
        </ul>
    </footer>
</body>

</html>
`;
}
