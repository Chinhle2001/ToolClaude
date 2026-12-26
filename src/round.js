// Một lượt làm vườn: đi từng tầng, từng chậu.

const NAMES = { ripe: 'đã chín', pest: 'có trùng', empty: 'trống', growing: 'đang lớn', unknown: 'không rõ' };

export async function runRound(garden, config, { dryRun = false, log = console.log } = {}) {
  const total = { harvested: 0, pests: 0, planted: 0, spent: 0, problems: 0 };
  const available = await garden.floors();

  for (const floor of Object.keys(config.crops)) {
    if (!available.includes(floor)) {
      log(`${floor}: chưa mở, bỏ qua`);
      continue;
    }
    await garden.goTo(floor);
    for (let pot = 0; pot < 4; pot++) {
      await handlePot(garden, config, floor, pot, total, { dryRun, log });
    }
  }
  return total;
}

async function handlePot(garden, config, floor, pot, total, { dryRun, log }) {
  const where = `${floor} chậu ${pot + 1}`;
  let last = null;

  // Nhiều nhất: bắt trùng, thu hoạch, gieo, rồi xác nhận lại.
  for (let step = 0; step < 5; step++) {
    let seen = await garden.inspect(floor, pot);
    if (seen.state === 'unknown') {
      await garden.goTo(floor);
      seen = await garden.inspect(floor, pot);
    }

    // Trạng thái đã đổi thì thao tác trước đó mới được tính là thành công.
    if (last && seen.state !== last && seen.state !== 'unknown') {
      if (last === 'ripe') total.harvested++;
      if (last === 'pest') total.pests++;
      if (last === 'empty') total.planted++;
    } else if (last) {
      total.problems++;
      log(`${where}: thao tác không có tác dụng, bỏ qua chậu này`);
      await garden.goTo(floor);
      return;
    }

    if (dryRun || seen.state === 'growing' || seen.state === 'unknown') {
      if (!last || seen.state === 'unknown') log(`${where}: ${NAMES[seen.state]}`);
      if (seen.state === 'unknown') {
        total.problems++;
        const labels = seen.all.map((b) => b.label).filter(Boolean).join(', ');
        log(`  các nút đang thấy: ${labels}`);
        await garden.goTo(floor);
      } else {
        await garden.closeMenu(floor);
      }
      return;
    }

    if (seen.state === 'empty') {
      const crop = config.crops[floor];
      if (!crop) {
        log(`${where}: trống, chưa chọn cây`);
        await garden.closeMenu(floor);
        return;
      }
      const seed = await garden.findSeed(crop);
      if (!seed || seed.disabled) {
        total.problems++;
        log(`${where}: không gieo được "${crop}" (sai tên, chưa mở hoặc thiếu tiền)`);
        await garden.goTo(floor);
        return;
      }
      // Một lần kéo có thể gieo 2 chậu, nên chừa đủ tiền cho cả hai.
      if (total.spent + seed.price * 2 > config.maxSpendPerRound) {
        log(`${where}: đã chạm mức chi tối đa ${config.maxSpendPerRound} Dược Tiền, không gieo`);
        await garden.goTo(floor);
        return;
      }
      await garden.drag(seed.button, floor, pot);
      const toast = await garden.toast();
      // Đường kéo có thể đi qua chậu bên cạnh và gieo 2 chậu một lần.
      const paid = /-([\d.]+) Dược Tiền/.exec(toast);
      total.spent += paid ? Number(paid[1].replaceAll('.', '')) : seed.price;
      log(`${where}: gieo ${crop}. ${toast}`);
    } else {
      await garden.drag(seen.tool, floor, pot);
      log(`${where}: ${seen.state === 'ripe' ? 'thu hoạch' : 'bắt trùng'}. ${await garden.toast()}`);
    }
    last = seen.state;
  }
  await garden.goTo(floor);
}
