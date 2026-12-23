// The page around every page.
import { site } from '../content/site.mjs';
import { esc } from './html.mjs';

export const relative = (depth) => (p) => {
  if (p.startsWith('#')) return `${'../'.repeat(depth) || './'}${p}`;
  return `${'../'.repeat(depth)}${p}` || './';
};

const theme = `(function(){var s=null;try{s=localStorage.getItem('theme')}catch(e){}
var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
var r=document.documentElement;r.dataset.theme=d?'dark':'light';r.classList.add('js')})()`;

export function page({ path, title, description, body, depth, current, image, type = 'website', scripts = [], math = false, head = '', robots }) {
  // 404.html is served at any address, so its links start at the root.
  const u = depth === 'root' ? (p) => `/${p}` : relative(depth);
  const url = site.url + path;
  const og = image || 'assets/og/home.jpg';
  const nav = site.nav.map((n) => {
    const here = n.id === current;
    return `<li><a href="${u(n.href)}"${here ? ' aria-current="page"' : ''}>${n.label}</a></li>`;
  }).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${site.name}">${robots ? `\n<meta name="robots" content="${robots}">` : `\n<meta name="robots" content="max-image-preview:large">\n<link rel="canonical" href="${url}">`}
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`The title “${title.replace(/ \| .*$/, '')}” with a picture, formula or passage from the page`)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${u('favicon.ico')}" sizes="48x48">
<link rel="icon" type="image/png" sizes="96x96" href="${u('assets/img/favicon-96.png')}">
<link rel="icon" type="image/svg+xml" href="${u('assets/img/favicon.svg')}">
<link rel="apple-touch-icon" href="${u('apple-touch-icon.png')}">
<script>${theme}</script>
<link rel="preload" href="${u('assets/fonts/cmu-concrete.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${u('assets/fonts/cmu-serif.woff2')}" as="font" type="font/woff2" crossorigin>
${math ? `<link rel="stylesheet" href="${u('assets/vendor/katex/katex.css')}">\n` : ''}<link rel="stylesheet" href="${u('assets/css/site.css')}">
<script type="module" src="${u('assets/js/site.js')}"></script>
${scripts.map((s) => `<script type="module" src="${u(`assets/js/${s}`)}"></script>`).join('\n')}${head}
</head>
<body>
<a class="skip" href="#content">Skip to the content</a>
<header class="top">
  <p class="top__name"><a href="${u('')}"${current === 'home' ? ' aria-current="page"' : ''}>${site.name}</a>${current === 'home' ? '' : ` <span>${site.role}</span>`}</p>
  <nav aria-label="Main"><ul>${nav}<li><a href="${u('search/')}"${current === 'search' ? ' aria-current="page"' : ''}>Search</a></li></ul></nav>
  <button type="button" class="theme js-only" data-theme-toggle aria-pressed="false">Dark</button>
</header>
<main id="content" tabindex="-1">
${body}
</main>
<footer class="foot">
  <p><b>${site.name}</b> <span>${site.role}, ${site.place}</span></p>
  <ul>
    <li><a href="mailto:${site.email}">${site.email}</a></li>
    <li><a href="${site.linkedin}">LinkedIn</a></li>
    <li><a href="${site.github}">GitHub</a></li>
    ${site.resumes.map((r) => `<li><a href="${r.url}">${r.label} (PDF)</a></li>`).join('\n    ')}
    <li><a href="${u('projects/')}">All projects</a></li>
    <li><a href="${u('math/')}">All math proofs</a></li>
    <li><a href="${u('about/')}">About</a></li>
  </ul>
</footer>
</body>
</html>
`;
}
