// Thao tác trên vườn: chuyển tầng, chạm chậu, nhận biết trạng thái, kéo dụng cụ.
// Tọa độ chậu đo ở khung nhìn 867x657, nên trình duyệt luôn mở đúng cỡ này.

export const VIEWPORT = { width: 867, height: 657 };

const POT_X = [229, 330, 431, 532];
const potY = (floor) => (floor === 'T1' ? 466 : 380);
const blankSpot = (floor) => (floor === 'T1' ? [480, 610] : [480, 560]);

// Chỉ những nút khớp các mẫu này mới được kéo.
const HARVEST = /^Thu hoạch /;
const PEST = /(bắt|vợt).*trùng|linh trùng/i;
const GROWING = /^(Chiết Cành|Nhổ bỏ linh thảo)/;
const SEED = /^Gieo (.+?) \(([\d.]+) Dược Tiền/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Garden {
  constructor(page, { log = console.log } = {}) {
    this.page = page;
    this.log = log;
  }

  /** Các nút đang hiện trên màn hình: nhãn, chữ, vị trí. */
  async buttons() {
    return this.page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .map((b) => {
          const r = b.getBoundingClientRect();
          return {
            label: b.getAttribute('aria-label') || '',
            text: (b.textContent || '').trim(),
            disabled: b.disabled,
            x: r.x + r.width / 2,
            y: r.y + r.height / 2,
            w: r.width,
            h: r.height,
          };
        })
        .filter((b) => b.w > 0 && b.h > 0 && b.x > 0 && b.y > 0 && b.x < innerWidth && b.y < innerHeight),
    );
  }

  async floors() {
    return this.page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .map((b) => (b.textContent || '').trim())
        .filter((t) => /^T\d+$/.test(t))
        .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))),
    );
  }

  async pressFloor(name) {
    const ok = await this.page.evaluate((n) => {
      const b = [...document.querySelectorAll('button')].find((e) => (e.textContent || '').trim() === n);
      if (b) b.click();
      return Boolean(b);
    }, name);
    if (!ok) throw new Error(`Không thấy nút ${name}`);
  }

  /** Qua tầng kề rồi quay lại, để game căn tầng về đúng vị trí chuẩn. */
  async goTo(floor) {
    const n = Number(floor.slice(1));
    await this.pressFloor(n === 1 ? 'T2' : `T${n - 1}`);
    await sleep(1500);
    await this.pressFloor(floor);
    await sleep(2500);
  }

  /** Chạm một chậu rồi đọc xem nó đang ở trạng thái nào. */
  async inspect(floor, pot) {
    await this.page.mouse.click(POT_X[pot], potY(floor));
    await sleep(900);
    const all = await this.buttons();
    // Không có nút này nghĩa là chưa chạm trúng chậu, ví dụ đang mở bảng khác.
    if (!all.some((b) => b.label === 'Chi tiết đỉnh')) return { state: 'unknown', all };

    const find = (re) => all.find((b) => !b.disabled && re.test(b.label));
    const pest = find(PEST);
    if (pest) return { state: 'pest', tool: pest, all };
    const ripe = find(HARVEST);
    if (ripe) return { state: 'ripe', tool: ripe, all };
    if (find(SEED)) return { state: 'empty', all };
    if (find(GROWING)) return { state: 'growing', all };
    return { state: 'unknown', all };
  }

  async closeMenu(floor) {
    await this.page.mouse.click(...blankSpot(floor));
    await sleep(500);
  }

  async drag(from, floor, pot) {
    const { mouse } = this.page;
    await mouse.move(from.x, from.y);
    await mouse.down();
    await mouse.move(POT_X[pot], potY(floor) - 8, { steps: 15 });
    await mouse.up();
    await sleep(1500);
  }

  /** Tìm hạt giống theo tên, lật trang nếu cần. */
  async findSeed(name) {
    for (let i = 0; i < 3; i++) {
      const all = await this.buttons();
      for (const b of all) {
        const m = SEED.exec(b.label);
        if (m && m[1] === name) {
          return { button: b, price: Number(m[2].replaceAll('.', '')), disabled: b.disabled };
        }
      }
      const next = all.find((b) => b.label === 'Trang sau' && !b.disabled);
      if (!next) return null;
      await this.page.mouse.click(next.x, next.y);
      await sleep(500);
    }
    return null;
  }

  /** Đọc danh sách hạt giống trong bảng gieo đang mở (lật hết các trang). */
  async listSeeds() {
    const seen = new Map();
    for (let i = 0; i < 4; i++) {
      const all = await this.buttons();
      for (const b of all) {
        const m = SEED.exec(b.label);
        if (m) seen.set(m[1], { name: m[1], price: Number(m[2].replaceAll('.', '')), disabled: b.disabled });
      }
      const next = all.find((b) => b.label === 'Trang sau' && !b.disabled);
      if (!next) break;
      await this.page.mouse.click(next.x, next.y);
      await sleep(500);
    }
    return [...seen.values()];
  }

  async toast() {
    return this.page.evaluate(() =>
      [...document.querySelectorAll('[role=status]')]
        .map((e) => (e.textContent || '').trim())
        .filter(Boolean)
        .join(' | '),
    );
  }
}
