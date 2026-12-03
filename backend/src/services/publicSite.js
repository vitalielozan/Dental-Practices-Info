import express from 'express';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Praxis from '../models/Praxis.js';
import { activePractice } from './practiceLifecycle.js';
import { indexablePaths, pageMetadata } from '../../../frontend/src/services/pageMetadata.js';

const noIndex = 'noindex, nofollow';
const hero = '/editorial/clinic-hero.webp';
const assets = /^\/[\w.-]+-[\w-]{8}\.(js|css|webp|svg|png|jpe?g|ico|woff2?)$/;
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeMarkup = (value) => String(value).replace(/[&<>"']/g, (char) => entities[char]);
const escapeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const shortText = (value) => typeof value === 'string'
  ? [...value.slice(0, 1024).replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()].slice(0, 100).join('') : '';

export function publicOrigin(env) {
  const raw = env.APP_PUBLIC_URL || env.SESSION_ORIGIN || env.CLIENT_URL;
  try {
    const url = new URL(raw);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    const secure = url.protocol === 'https:' || (env.NODE_ENV === 'test' && loopback && url.protocol === 'http:');
    return secure && url.origin === raw.replace(/\/$/, '') ? url.origin : null;
  } catch {
    return null;
  }
}

const sitePolicy = [
  "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
  "form-action 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' blob: data:",
].join('; ');

export function createPublicSite(distPath, publicDemo, env = process.env) {
  const router = express.Router();
  const origin = publicOrigin(env);
  const bundle = readFileSync(join(distPath, 'index.html'), 'utf8');
  const template = publicDemo ? bundle.replace('<html ', '<html data-public-demo="true" ') : bundle;
  const metadataMarker = /<!--page-metadata-->[\s\S]*?<!--\/page-metadata-->/;
  if (!metadataMarker.test(template)) throw new Error('Production bundle is missing the page metadata markers');
  const assetPath = join(distPath, 'assets');
  const files = new Set(readdirSync(assetPath));
  const sitemap = origin && '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    indexablePaths.map((path) => `  <url><loc>${escapeMarkup(origin + path)}</loc></url>`).join('\n') + '\n</urlset>\n';

  router.use((_req, res, next) => {
    res.set('Content-Security-Policy', sitePolicy);
    next();
  });

  router.get('/robots.txt', (_req, res) => {
    res.type('text/plain').set('Cache-Control', 'public, max-age=300')
      .send(`User-agent: *\nDisallow:\n${origin ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
  });

  router.get('/sitemap.xml', (_req, res) => {
    if (!sitemap) return res.status(503).set('Cache-Control', 'no-store').end();
    return res.type('application/xml').set('Cache-Control', 'public, max-age=300').send(sitemap);
  });

  router.use('/assets', (req, res, next) => {
    const match = assets.exec(req.path);
    const name = req.path.slice(1);
    if (!match || !files.has(name)) return res.status(404).set('Cache-Control', 'no-store').end();
    const variants = [['br', '.br'], ['gzip', '.gz'], ['identity', '']]
      .filter(([, suffix]) => files.has(name + suffix));
    res.vary('Accept-Encoding');
    const encoding = req.acceptsEncodings(...variants.map(([value]) => value));
    if (!encoding) return res.status(406).set('Cache-Control', 'no-store').end();
    if (encoding === 'identity') return next();
    const suffix = variants.find(([value]) => value === encoding)[1];
    return res.type(match[1]).set('Content-Encoding', encoding).sendFile(join(assetPath, name + suffix), {
      acceptRanges: false, immutable: true, maxAge: '1y',
    });
  }, express.static(assetPath, { acceptRanges: false, index: false, immutable: true, maxAge: '1y' }));
  for (const directory of ['brand', 'editorial', 'i18n']) {
    router.use(`/${directory}`, express.static(join(distPath, directory), { index: false, redirect: false }));
  }
  if (existsSync(join(distPath, 'favicon.ico'))) {
    router.get('/favicon.ico', (_req, res) => res.sendFile(join(distPath, 'favicon.ico')));
  }

  router.get('/{*page}', async (req, res) => {
    const metadata = pageMetadata(req.path);
    if (req.path.includes('.')) return res.status(404).set('Cache-Control', 'no-store').end();
    let status = metadata.known ? 200 : 404;
    let practiceName;
    if (metadata.practiceId) {
      try {
        const practice = await Praxis.findOne({ ...activePractice, _id: metadata.practiceId })
          .select('title').maxTimeMS(2000).lean();
        if (practice) practiceName = shortText(practice.title);
        else status = 404;
      } catch {
        status = 503;
      }
    }

    const canonical = origin && status === 200 && (metadata.indexable || practiceName) ? origin + metadata.key : null;
    const filteredSearch = metadata.key === '/praxen' && req.originalUrl.includes('?');
    const indexable = canonical && metadata.indexable && !filteredSearch;
    const directives = indexable ? 'index, follow' : canonical ? 'noindex, follow' : noIndex;
    const title = practiceName ? `${practiceName} | DentaFinder` : metadata.title;
    const description = practiceName
      ? `Synthetisches Praxisprofil für ${practiceName} im DentaFinder-Portfolioprojekt.` : metadata.description;
    const attr = escapeMarkup;
    const head = [
      `<title>${attr(title)}</title>`,
      `<meta name="description" content="${attr(description)}">`,
      `<meta name="robots" content="${directives}">`,
    ];
    if (metadata.key === '/') {
      head.push(`<link rel="preload" as="image" href="${hero}" imagesrcset="/editorial/clinic-hero-720.webp 720w, ${hero} 1440w" imagesizes="(max-width: 47.99rem) 92vw, (max-width: 87rem) 48vw, 610px">`);
    }
    if (canonical) {
      head.push(
        `<link rel="canonical" href="${attr(canonical)}">`,
        `<meta property="og:url" content="${attr(canonical)}">`,
        '<meta property="og:site_name" content="DentaFinder">',
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="de_DE">',
        `<meta property="og:title" content="${attr(title)}">`,
        `<meta property="og:description" content="${attr(description)}">`,
        `<meta property="og:image" content="${attr(origin + hero)}">`,
        '<meta property="og:image:alt" content="Illustration eines zahnärztlichen Behandlungsraums">',
        '<meta name="twitter:card" content="summary_large_image">',
        `<meta name="twitter:title" content="${attr(title)}">`,
        `<meta name="twitter:description" content="${attr(description)}">`,
        `<meta name="twitter:image" content="${attr(origin + hero)}">`,
      );
      const schema = metadata.key === '/' ? {
        '@context': 'https://schema.org', '@type': 'WebSite', name: 'DentaFinder', url: canonical, inLanguage: ['de', 'en'],
      } : practiceName ? {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'DentaFinder', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Zahnarztpraxen finden', item: `${origin}/praxen` },
          { '@type': 'ListItem', position: 3, name: practiceName, item: canonical },
        ],
      } : null;
      if (schema) head.push(`<script type="application/ld+json">${escapeJson(schema)}</script>`);
    }
    return res.status(status).set({
      'Cache-Control': indexable ? 'no-cache' : 'no-store', 'X-Robots-Tag': directives,
    }).type('html').send(template.replace(metadataMarker, () => head.join('\n    ')));
  });
  return router;
}
