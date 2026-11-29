// Smoke test on the exported web build: onboarding, tick a task, reload keeps it.
// Run: npx expo export -p web && node e2e/smoke.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';

const port = 4173;
const server = await serve(join(import.meta.dirname, '../dist'), port);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const base = `http://localhost:${port}`;
const must = async (fn, msg) => { try { await fn(); } catch (e) { console.error(`FAIL: ${msg}\n${e.message}`); await page.screenshot({ path: 'e2e-fail.png' }); process.exitCode = 1; throw e; } };

try {
  await page.goto(base);
  await must(() => page.getByText('Chào mừng đến Lộ Trình 90').waitFor({ timeout: 15000 }), 'onboarding shows on first open');
  await page.getByLabel('Tên của bạn').fill('Linh');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await must(() => page.getByText('Chào Linh').waitFor({ timeout: 10000 }), 'today screen greets by name');
  await must(() => page.getByText('Việc hôm nay').waitFor(), 'task list visible');

  const box = page.getByRole('checkbox', { name: /Đánh dấu xong: Từ vựng/ });
  await box.click();
  await must(() => page.waitForFunction(() => document.querySelector('[role=checkbox][aria-label*="Từ vựng"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 5000 }), 'task ticks');
  await page.waitForTimeout(600); // autosave debounce is 300 ms

  await page.reload();
  await must(() => page.getByText('Chào Linh').waitFor({ timeout: 10000 }), 'profile survives reload');
  const box2 = page.getByRole('checkbox', { name: /Đánh dấu xong: Từ vựng/ });
  await must(() => page.waitForFunction(() => document.querySelector('[role=checkbox][aria-label*="Từ vựng"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 5000 }), 'tick survives reload');
void box2;

  await page.goto(`${base}/practice/dictation`);
  await must(() => page.getByText('Nghe chép chính tả').first().waitFor({ timeout: 10000 }), 'dictation list opens on a deep link');
  await page.getByRole('button', { name: 'Câu 1', exact: true }).click();
  await page.getByLabel('Gõ lại câu bạn nghe').fill('my name is linh and i am a developer');
  await page.getByRole('button', { name: 'Kiểm tra' }).click();
  await must(() => page.getByText('100%').first().waitFor({ timeout: 5000 }), 'dictation scores 100% for the right text');

  // Import a v1 backup (dry run, then apply) and check the account screen without Supabase.
  await page.goto(`${base}/settings/import`);
  const backup = readFileSync(join(import.meta.dirname, '../../../packages/data-access/test/fixtures/v1-backup.json'), 'utf8');
  await page.getByLabel('Nội dung sao lưu').fill(backup);
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await must(() => page.getByText('Sẽ nhập').waitFor({ timeout: 5000 }), 'import preview lists what will be added');
  await page.getByRole('button', { name: 'Nhập vào app' }).click();
  await must(() => page.getByText('Đã nhập xong').waitFor({ timeout: 5000 }), 'import applies');
  await page.goto(`${base}/settings/account`);
  await must(() => page.getByText('chưa nối với máy chủ').waitFor({ timeout: 5000 }), 'account screen explains guest-only mode');

  const real = errors.filter((e) => !/favicon|speech|Failed to load resource/i.test(e));
  if (real.length) { console.error('Console errors:\n' + real.join('\n')); process.exitCode = 1; }
  else console.log('smoke: OK');
} finally {
  await browser.close();
  server.close();
}
