import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { connectChrome } from './connect.js';
import { Garden, VIEWPORT } from './garden.js';
import { runRound } from './round.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const loop = args.has('--loop');

const log = (msg) => console.log(`[${new Date().toLocaleTimeString('vi-VN')}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const config = JSON.parse(await readFile(`${root}/config.json`, 'utf8'));
const interval = Math.max(5, Number(config.intervalMinutes) || 10);

const { page, close } = await connectChrome(config, log);

let stopping = false;
process.on('SIGINT', async () => {
  stopping = true;
  log('Đang dừng...');
  await close();
  process.exit(0);
});

try {
  const garden = new Garden(page, { log });

  for (let round = 1; ; round++) {
    // Tải lại trang mỗi lượt để dữ liệu mới và không còn bảng nào đang mở.
    if (page.url().includes('tutienhoi.com/duoc-vien')) await page.reload({ waitUntil: 'domcontentloaded' });
    else await page.goto(config.url, { waitUntil: 'domcontentloaded' });
    await waitForGarden(garden);
    log(`Lượt ${round}${dryRun ? ' (chỉ xem, không thao tác)' : ''}`);

    const t = await runRound(garden, config, { dryRun, log });
    log(`Xong: thu ${t.harvested}, bắt trùng ${t.pests}, gieo ${t.planted} lần, chi ${t.spent} Dược Tiền, lỗi ${t.problems}`);

    if (!loop || dryRun) break;
    if (t.problems >= 4) {
      log('Quá nhiều chậu lỗi, có thể giao diện game đã đổi. Dừng để bạn kiểm tra.');
      break;
    }
    log(`Nghỉ ${interval} phút. Nhấn Ctrl+C để dừng.`);
    await sleep(interval * 60_000);
  }
} catch (err) {
  if (!stopping) {
    log(`Lỗi: ${err.message}`);
    process.exitCode = 1;
  }
} finally {
  await close();
}

async function waitForGarden(garden) {
  const deadline = Date.now() + config.loginWaitMinutes * 60_000;
  let told = false;
  while (Date.now() < deadline) {
    const floors = await garden.floors().catch(() => []);
    if (floors.length) {
      await sleep(4000); // chờ canvas vẽ xong
      return;
    }
    if (!told && Date.now() > deadline - config.loginWaitMinutes * 60_000 + 8000) {
      log('Chưa thấy vườn. Hãy đăng nhập trong tab game của bạn.');
      told = true;
    }
    await sleep(1000);
  }
  throw new Error('Hết thời gian chờ đăng nhập.');
}
