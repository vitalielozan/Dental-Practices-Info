import { readFile, readdir, stat } from 'node:fs/promises';
import setup from '../e2e/setup.mjs';
import { accounts, origin, password } from '../e2e/synthetic.mjs';

process.env.PLAYWRIGHT_BROWSERS_PATH = '0';
process.env.NODE_ENV = 'test';
process.env.MONGO_INTEGRATION_URI ??= 'mongodb://127.0.0.1:27017/';
const { chromium } = await import('@playwright/test');

const dist = new URL('../dist/', import.meta.url);
const html = await readFile(new URL('index.html', dist), 'utf8');
const files = await readdir(new URL('assets/', dist));
const initial = [...new Set(html.match(/\/assets\/[^"' ]+\.(?:js|css)\b/g) ?? [])];
const bytes = async (names) => Promise.all(names.map(async (name) =>
  (await stat(new URL(name.replace(/^\//, ''), dist))).size));
const sum = (values) => values.reduce((total, value) => total + value, 0);
const js = await bytes(files.filter((file) => file.endsWith('.js')).map((file) => `assets/${file}`));
const css = await bytes(files.filter((file) => file.endsWith('.css')).map((file) => `assets/${file}`));
console.log(JSON.stringify({ bundleBytes: {
  largestJs: Math.max(...js), totalJs: sum(js), totalCss: sum(css),
  initialJs: sum(await bytes(initial.filter((file) => file.endsWith('.js')))),
  initialCss: sum(await bytes(initial.filter((file) => file.endsWith('.css')))),
} }));

const teardown = await setup();
let browser;
try {
  browser = await chromium.launch();
  console.log(`Chromium ${browser.version()}, 1440 × 900, loopback, three cold contexts per route`);
  const samples = [
    ['home', '/', null],
    ['search', '/praxen?zip=54321', null],
    ['patient', '/patient-home', accounts.dashboardPatient],
    ['dentist', '/dentist-dashboard', accounts.dashboardDentist],
  ];
  for (const [label, path, account] of samples) {
    const runs = [];
    for (let run = 0; run < 3; run++) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      try {
        await context.route('**/*', (route) => new URL(route.request().url()).origin === origin
          ? route.continue() : route.abort());
        if (account) {
          const response = await context.request.post(`${origin}/api/auth/login`, {
            headers: { Origin: origin, 'X-Session-Request': '1' },
            data: { email: account.email, password },
          });
          if (!response.ok()) throw new Error(`Synthetic login failed with HTTP ${response.status()}`);
        }
        await context.addInitScript((debugShifts) => {
          // Keep the retired baseline notice out of the measured scenarios.
          localStorage.setItem('cookieConsent', 'necessary');
          const metrics = { lcp: 0, cls: 0, tasks: [], shifts: [] };
          window.labMetrics = metrics;
          let sessionStart = 0, previousShift = 0, sessionValue = 0;
          for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (type === 'largest-contentful-paint') metrics.lcp = entry.startTime;
                if (type === 'longtask') metrics.tasks.push([entry.startTime, entry.duration]);
                if (type === 'layout-shift' && !entry.hadRecentInput) {
                  if (entry.startTime - previousShift > 1000 || entry.startTime - sessionStart > 5000) {
                    sessionStart = entry.startTime;
                    sessionValue = 0;
                  }
                  previousShift = entry.startTime;
                  sessionValue += entry.value;
                  metrics.cls = Math.max(metrics.cls, sessionValue);
                  if (debugShifts) metrics.shifts.push({
                    value: entry.value,
                    sources: entry.sources.map(({ node, previousRect, currentRect }) => ({
                      tag: node?.nodeName, class: node?.getAttribute?.('class'), from: previousRect.y, to: currentRect.y,
                    })),
                  });
                }
              }
            }).observe({ type, buffered: true });
          }
        }, process.env.DENTAL_PERF_SHIFT_SOURCES === '1');
        const page = await context.newPage();
        await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
        await page.getByRole('heading', { level: 1 }).waitFor();
        if (new URL(page.url()).pathname !== path.split('?')[0]) throw new Error(`Unexpected navigation for ${label}`);
        runs.push(await page.evaluate(() => {
          const { lcp, cls, tasks } = window.labMetrics;
          const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
          const resources = performance.getEntriesByType('resource');
          const size = (type) => resources.filter((entry) => entry.initiatorType === type)
            .reduce((total, entry) => total + entry.transferSize, 0);
          const byExtension = (pattern) => resources.filter((entry) => pattern.test(new URL(entry.name).pathname))
            .reduce((total, entry) => total + entry.transferSize, 0);
          return {
            lcpMs: Math.round(lcp), fcpMs: Math.round(fcp), cls: Number(cls.toFixed(4)),
            blockingMs: Math.round(tasks.filter(([start]) => start >= fcp)
              .reduce((total, [, duration]) => total + Math.max(0, duration - 50), 0)),
            jsBytes: byExtension(/\.js$/), cssBytes: byExtension(/\.css$/),
            imageBytes: size('img') + resources.filter((entry) => entry.initiatorType !== 'img' &&
              /\.(webp|svg|jpe?g|png)$/.test(new URL(entry.name).pathname))
              .reduce((total, entry) => total + entry.transferSize, 0),
            requests: resources.length + 1,
          };
        }));
        if (run === 0 && process.env.DENTAL_PERF_SHIFT_SOURCES === '1') {
          console.log(JSON.stringify({ route: label, layoutShiftSources: await page.evaluate(() => window.labMetrics.shifts) }));
        }
      } finally {
        await context.close();
      }
    }
    const median = Object.fromEntries(Object.keys(runs[0]).map((key) =>
      [key, runs.map((run) => run[key]).sort((a, b) => a - b)[1]]));
    console.log(JSON.stringify({ route: label, median, runs }));
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await teardown();
  }
}
