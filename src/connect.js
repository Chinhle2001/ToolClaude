// Nối vào Chrome ĐANG MỞ của bạn (hồ sơ thường, đã đăng nhập). Không bao giờ mở cửa sổ mới.
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { VIEWPORT } from './garden.js';

const PROFILE_DIRS = [
  `${homedir()}/Library/Application Support/Google/Chrome`,
  `${homedir()}/.config/google-chrome`,
  `${process.env.LOCALAPPDATA ?? ''}/Google/Chrome/User Data`,
];

const HELP = `Không nối được vào Chrome đang mở.
Làm một lần duy nhất:
  1. Trong Chrome của bạn, mở  chrome://inspect/#remote-debugging
  2. Bật "Allow remote debugging for this browser instance"
  3. Mở sẵn một tab trang Dược Viên (đã đăng nhập), rồi chạy lại lệnh.
Chrome có thể hỏi xác nhận cho phép kết nối: bấm Cho phép. (Cần Chrome 144 trở lên.)`;

async function endpoints(config) {
  const list = [];
  if (config.cdpUrl) list.push(config.cdpUrl);
  for (const dir of PROFILE_DIRS) {
    try {
      const [port, path] = (await readFile(`${dir}/DevToolsActivePort`, 'utf8')).trim().split('\n');
      if (port && path) list.push(`ws://127.0.0.1:${port}${path}`);
    } catch {}
  }
  list.push('http://127.0.0.1:9222');
  return list;
}

export async function connectChrome(config, log = console.log) {
  let browser = null;
  for (const url of await endpoints(config)) {
    try { browser = await chromium.connectOverCDP(url, { timeout: 15000 }); break; } catch {}
  }
  if (!browser) throw new Error(HELP);

  const pages = browser.contexts().flatMap((c) => c.pages());
  const page = pages.find((p) => p.url().includes('tutienhoi.com'));
  if (!page) throw new Error('Đã nối vào Chrome nhưng không thấy tab nào của tutienhoi.com. Hãy mở trang Dược Viên rồi chạy lại.');
  log(`Dùng tab đang mở: ${page.url()}`);

  // Tọa độ chậu đo ở khung 867x657, nên tạm ép tab này về cỡ đó; trả lại khi xong.
  await page.setViewportSize(VIEWPORT);
  const close = async () => {
    try {
      const s = await page.context().newCDPSession(page);
      await s.send('Emulation.clearDeviceMetricsOverride');
    } catch {}
    await browser.close().catch(() => {}); // chỉ ngắt kết nối, không đóng Chrome của bạn
  };
  return { browser, page, close };
}
