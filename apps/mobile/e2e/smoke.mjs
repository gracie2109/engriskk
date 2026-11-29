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

  // A short quiz from the reading list: answer, see the explanation, finish.
  await page.goto(`${base}/practice/reading`);
  await page.getByRole('button', { name: /Bài đọc 1/ }).click();
  await must(() => page.getByText('Câu 1/3').waitFor({ timeout: 8000 }), 'quiz opens with 3 questions');
  await page.getByRole('button', { name: /^A\./ }).click();
  await must(() => page.getByRole('button', { name: /, đúng$/ }).first().waitFor({ timeout: 3000 }), 'quiz marks the right answer');

  // Mock test (short): answer nothing, submit, see result and an estimate.
  await page.goto(`${base}/practice/mock`);
  await page.getByRole('button', { name: /Bản ngắn/ }).click();
  await must(() => page.getByText('Câu 1/20').waitFor({ timeout: 8000 }), 'mock has 20 questions');
  for (let i = 0; i < 19; i++) await page.getByRole('button', { name: 'Sau ›' }).click();
  await page.getByRole('button', { name: 'Nộp bài' }).click();
  await must(() => page.getByText(/Ước lượng điểm TOEIC/).waitFor({ timeout: 5000 }), 'mock shows an estimate');

  // The wrong answers from the mock are now due tomorrow; the review screen must open.
  await page.goto(`${base}/review`);
  await must(() => page.getByText('Ôn câu sai').first().waitFor({ timeout: 8000 }), 'review screen opens');

  // Path, progress, vocab and speaking screens.
  await page.goto(`${base}/path`);
  await must(() => page.getByText('Lộ trình 90 ngày').waitFor({ timeout: 8000 }), 'path screen opens');
  await page.goto(`${base}/progress`);
  await must(() => page.getByText('13 tuần gần nhất').waitFor({ timeout: 8000 }), 'progress screen has the heatmap');
  await page.goto(`${base}/practice/vocab`);
  await page.getByRole('button', { name: /^(Bắt đầu|Học|Ôn)/ }).first().click();
  await must(() => page.getByRole('button', { name: /Lật|Xem nghĩa/ }).first().waitFor({ timeout: 5000 }), 'vocab card shows');
  await page.goto(`${base}/practice/speaking`);
  await must(() => page.getByText('Nói').first().waitFor({ timeout: 8000 }), 'speaking list opens');

  await page.goto(`${base}/settings/about`);
  await must(() => page.getByText('Quyền riêng tư').first().waitFor({ timeout: 8000 }), 'privacy screen opens');
  await page.goto(`${base}/settings/delete-account`);
  await must(() => page.getByText(/chưa đăng nhập/).waitFor({ timeout: 8000 }), 'delete-account explains guest mode');

  // Phone and iPad layouts must not scroll sideways.
  for (const [w, h] of [[390, 844], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${base}/progress`);
    await page.getByText('13 tuần gần nhất').waitFor({ timeout: 8000 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    await must(async () => { if (over) throw new Error('horizontal overflow'); }, `no horizontal scroll at ${w}x${h}`);
  }

  const real = errors.filter((e) => !/favicon|speech|Failed to load resource/i.test(e));
  if (real.length) { console.error('Console errors:\n' + real.join('\n')); process.exitCode = 1; }
  else console.log('smoke: OK');
} finally {
  await browser.close();
  server.close();
}
