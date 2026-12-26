/**
 * Regenerates evidence/ from real runs. Needs a production build (npm run build).
 *   tests.png, e2e.png  rendered from the actual output of the test commands
 *   logs.txt            server log lines for curl requests with a known correlation id
 *   health.txt          /api/health with the API up, then stopped
 *   screenshots/        the main pages
 */
import { chromium } from '@playwright/test';
import { execFile, spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { promisify, stripVTControlCharacters } from 'node:util';

const WEB_PORT = 3200;
const API_PORT = 4200;
const WEB = `http://localhost:${WEB_PORT}`;
const API = `http://localhost:${API_PORT}`;
const CORRELATION_ID = 'exam-FA23-BCS-052';

const run = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function start(args, env) {
  const child = spawn(process.execPath, args, { env: { ...process.env, ...env } });
  const lines = [];
  const collect = (chunk) => lines.push(...chunk.toString().split('\n').filter(Boolean));
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  return { lines, stop: () => child.kill() };
}

async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return;
    await sleep(200);
  }
  throw new Error(`${url} did not start`);
}

/** Throws when the command fails, so a red run never becomes evidence. */
async function capture(command, args) {
  const { stdout, stderr } = await run(command, args, { env: { ...process.env, FORCE_COLOR: '0' }, timeout: 90_000 });
  return `$ ${[command, ...args].join(' ')}\n${stripVTControlCharacters(stdout + stderr).trim()}`;
}

async function saveTerminalImage(browser, text, path) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 200 }, deviceScaleFactor: 2 });
  await page.setContent('<pre style="margin:0;padding:24px;background:#10202f;color:#e6edf3;font:14px/1.5 Menlo,monospace;white-space:pre-wrap"></pre>');
  await page.locator('pre').evaluate((pre, value) => { pre.textContent = value; }, text);
  await page.locator('pre').screenshot({ path });
  await page.close();
}

async function saveScreenshots(browser) {
  const shot = (page, name) => page.screenshot({ path: `evidence/screenshots/${name}.png`, fullPage: true });
  const login = async (page, username) => {
    await page.goto(`${WEB}/login`);
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password').fill('pass1234');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('button', { name: 'Sign out' }).waitFor();
  };
  const newPage = (width = 1280) => browser.newPage({ viewport: { width, height: 800 } });

  const publicPages = async () => {
    const page = await newPage();
    for (const [path, name] of [['/', '01-home'], ['/resources', '02-resources'], ['/resources/room-101', '03-resource-detail'], ['/resources/unknown', '04-custom-404'], ['/login', '05-login']]) {
      await page.goto(WEB + path);
      await page.getByRole('link', { name: 'Sign in' }).waitFor();
      await shot(page, name);
    }
  };
  const student = async () => {
    const page = await newPage();
    await login(page, 'student1');
    const tomorrow = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(Date.now() + 86_400_000);
    await page.getByLabel('Study room').selectOption('room-101');
    await page.getByLabel('Date').fill(tomorrow);
    await page.getByLabel('Start time').fill('11:00');
    await page.getByLabel('End time').fill('12:00');
    await page.getByLabel('Purpose').fill('Overlapping request');
    await page.getByRole('button', { name: 'Book room' }).click();
    await page.getByText('Your booking was not made').waitFor();
    await shot(page, '07-dashboard-409');
    await page.getByLabel('Start time').fill('11:30');
    await page.getByLabel('End time').fill('12:30');
    await page.getByRole('button', { name: 'Book room' }).click();
    await page.getByText('Booking saved').waitFor();
    await page.getByText('Saving…').waitFor({ state: 'detached' });
    await shot(page, '06-dashboard');
    await page.goto(`${WEB}/staff`);
    await page.getByRole('button', { name: 'Sign out' }).waitFor();
    await shot(page, '09-staff-refused');
  };
  const staff = async () => {
    const page = await newPage();
    await login(page, 'staff1');
    await page.getByRole('table').waitFor();
    await shot(page, '08-staff');
  };
  const phone = async () => {
    const page = await newPage(375);
    await login(page, 'student1');
    await page.getByRole('list', { name: 'My bookings' }).waitFor();
    await shot(page, '10-dashboard-phone');
  };
  // Separate browser contexts, so sessions do not mix.
  await Promise.all([publicPages(), student(), staff(), phone()]);
}

const curl = async (path) => (await run('curl', ['-si', '-H', `x-correlation-id: ${CORRELATION_ID}`, WEB + path])).stdout;

await mkdir('evidence/screenshots', { recursive: true });
const api = start(['booking-api/server.js'], { PORT: API_PORT });
const web = start(['node_modules/next/dist/bin/next', 'start', '-p', WEB_PORT], {
  API_BASE_URL: API, NEXTAUTH_URL: WEB, NEXTAUTH_SECRET: 'evidence-only-secret', LOG_LEVEL: 'info',
});

async function withBrowser(task) {
  const browser = await chromium.launch({ channel: 'chrome', timeout: 30_000 });
  try {
    await task(browser);
  } finally {
    await browser.close();
  }
}

try {
  const [unit] = await Promise.all([capture('npm', ['test']), waitFor(`${WEB}/api/health`)]);

  const up = await curl('/api/health');
  await curl('/resources?q=library');
  await sleep(300);
  const mine = (lines) => lines.filter((line) => line.includes(`"correlationId":"${CORRELATION_ID}"`));
  await writeFile('evidence/logs.txt', [
    `$ curl -i -H "x-correlation-id: ${CORRELATION_ID}" ${WEB}/api/health`, up.trim(), '',
    `$ curl -H "x-correlation-id: ${CORRELATION_ID}" "${WEB}/resources?q=library"`, '',
    '# Next.js server log lines for both requests', ...mine(web.lines), '',
    '# Booking API log lines: the same id was forwarded', ...mine(api.lines), '',
  ].join('\n'));

  // One Chrome at a time: simultaneous launches can hang.
  await withBrowser(saveScreenshots);
  const e2e = await capture('npx', ['playwright', 'test']);
  await withBrowser(async (browser) => {
    await saveTerminalImage(browser, unit, 'evidence/tests.png');
    await saveTerminalImage(browser, e2e, 'evidence/e2e.png');
  });

  api.stop();
  await sleep(300);
  await writeFile('evidence/health.txt', `# API running\n${up.trim()}\n\n# API stopped\n${(await curl('/api/health')).trim()}\n`);
  console.log('Evidence saved in evidence/');
} finally {
  api.stop();
  web.stop();
}
