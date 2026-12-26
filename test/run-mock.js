// Chạy tool trên một vườn giả lập, không đụng tới game thật.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { Garden, VIEWPORT } from '../src/garden.js';
import { runRound } from '../src/round.js';

const executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: VIEWPORT });
  const url = new URL('./mock.html', import.meta.url).href;
  const garden = new Garden(page);
  const read = () => page.evaluate(() => ({ state, gold, forbidden }));
  const config = {
    maxSpendPerRound: 15000,
    crops: { T1: 'Thanh Trúc Măng', T2: 'Lôi Minh Đằng', T3: 'Tử Kim Hồ Lô Quả', T9: 'Lôi Minh Đằng' },
  };

  console.log('--- Chỉ xem ---');
  await page.goto(url);
  const before = await read();
  await runRound(garden, config, { dryRun: true });
  assert.deepEqual(await read(), before, 'chế độ chỉ xem không được đổi gì');

  console.log('--- Làm vườn ---');
  await page.goto(url);
  const total = await runRound(garden, config);
  const after = await read();
  for (const pots of Object.values(after.state)) assert.deepEqual(pots, ['g', 'g', 'g', 'g']);
  assert.equal(total.harvested, 4);
  assert.equal(total.pests, 2);
  assert.equal(total.spent, after.gold);
  assert.equal(total.problems, 0);
  assert.equal(after.forbidden, 0, 'không được bấm Chín ngay hoặc Nhổ bỏ');

  console.log('--- Mức chi tối đa ---');
  await page.goto(url);
  const capped = await runRound(garden, { maxSpendPerRound: 400, crops: { T1: 'Thanh Trúc Măng' } });
  assert.ok((await read()).gold <= 400);
  assert.equal(capped.harvested, 4);

  console.log('\nTẤT CẢ ĐỀU ĐẠT');
} finally {
  await browser.close();
}
