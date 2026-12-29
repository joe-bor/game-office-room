import { test, expect } from '@playwright/test';
import { join } from 'node:path';

const canvas = page => page.locator('#viewport canvas');
const view = page => page.getByRole('combobox', { name: 'View', exact: true });
const layout = page => page.getByRole('combobox', { name: 'Layout', exact: true });

async function openViewer(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('./');
  await expect(canvas(page)).toBeVisible();
  await expect(page.locator('#error')).toBeEmpty();
  return errors;
}

async function drag(page, button) {
  const { x, y, width, height } = await canvas(page).boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down({ button });
  await page.mouse.move(x + width / 2 + 45, y + height / 2 - 25, { steps: 5 });
  await page.mouse.up({ button });
}

async function touch(page, start, end) {
  const session = await page.context().newCDPSession(page);
  const { x, y, width, height } = await canvas(page).boundingBox();
  const points = offsets => offsets.map(([dx, dy], id) => ({
    x: Math.round(x + width / 2 + dx),
    y: Math.round(y + height / 2 + dy),
    id,
  }));
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(start) });
  for (let step = 1; step <= 5; step++) {
    const offsets = start.map(([x, y], i) => [
      x + (end[i][0] - x) * step / 5,
      y + (end[i][1] - y) * step / 5,
    ]);
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(offsets) });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await session.detach();
}

async function snapshot(page) {
  // Let the scheduled WebGL draw reach the compositor before capturing it.
  await page.evaluate(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  return canvas(page).screenshot();
}

async function expectChanged(page, before) {
  await expect.poll(async () => (await snapshot(page)).equals(before)).toBe(false);
}

async function changedPixelRatio(page, first, second) {
  return page.evaluate(async images => {
    async function pixels(data) {
      const blob = await fetch('data:image/png;base64,' + data).then(response => response.blob());
      const bitmap = await createImageBitmap(blob);
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      context.drawImage(bitmap, 0, 0);
      const result = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      bitmap.close();
      return result;
    }
    const [before, after] = await Promise.all(images.map(pixels));
    if (before.length !== after.length) return 1;
    let changed = 0;
    for (let offset = 0; offset < before.length; offset += 4) {
      if (Math.max(
        Math.abs(before[offset] - after[offset]),
        Math.abs(before[offset + 1] - after[offset + 1]),
        Math.abs(before[offset + 2] - after[offset + 2]),
      ) > 12) changed++;
    }
    return changed / (before.length / 4);
  }, [first.toString('base64'), second.toString('base64')]);
}

test('desktop renders both plans and supports camera controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    window.roomDraws = 0;
    const prototype = WebGL2RenderingContext.prototype;
    const drawElements = prototype.drawElements;
    prototype.drawElements = function (...args) {
      window.roomDraws++;
      return drawElements.apply(this, args);
    };
  });
  const errors = await openViewer(page);
  await expect.poll(() => page.evaluate(() => window.roomDraws)).toBeGreaterThan(0);
  const previousDrawCount = await page.evaluate(() => window.roomDraws);
  const idleDrawCount = await page.evaluate(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.roomDraws)));
  }));
  expect(idleDrawCount).toBe(previousDrawCount);
  const initial = await snapshot(page);
  for (const button of ['left', 'right']) {
    await drag(page, button);
    await expectChanged(page, initial);
    await page.getByRole('button', { name: 'Reset camera' }).click();
    await expect.poll(async () => (await snapshot(page)).equals(initial)).toBe(true);
  }
  await canvas(page).hover();
  await page.mouse.wheel(0, -160);
  await expectChanged(page, initial);
  await page.getByRole('button', { name: 'Reset camera' }).click();
  await page.getByLabel('Walls').uncheck();
  await expectChanged(page, initial);
  await page.getByLabel('Walls').check();

  for (const mode of ['perspective', 'top']) {
    await view(page).selectOption(mode);
    await layout(page).selectOption('current');
    const current = await snapshot(page);
    if (process.env.ROOM_CAPTURE_DIR) {
      await page.screenshot({ path: join(process.env.ROOM_CAPTURE_DIR, `current-${mode}.png`) });
    }
    await layout(page).selectOption('dual-workstation');
    await expectChanged(page, current);
    if (process.env.ROOM_CAPTURE_DIR) {
      await page.screenshot({ path: join(process.env.ROOM_CAPTURE_DIR, `proposed-${mode}.png`) });
    }
  }
  expect(errors).toEqual([]);
});

test('ceiling visibility can be changed independently of the walls', async ({ page }) => {
  const errors = await openViewer(page);
  const ceiling = page.getByLabel('Ceiling', { exact: true });
  await expect(ceiling).not.toBeChecked();
  await view(page).selectOption('top');
  await page.getByLabel('Walls').uncheck();
  const open = await snapshot(page);
  await ceiling.check();
  await expectChanged(page, open);
  await ceiling.uncheck();
  await expect.poll(async () => (await snapshot(page)).equals(open)).toBe(true);
  expect(errors).toEqual([]);
});

test('mobile portrait and landscape support touch and fit the viewport', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const errors = await openViewer(page);
  async function checkViewport() {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width);
    expect((await view(page).boundingBox()).width).toBeGreaterThan(100);
    const box = await canvas(page).boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    await expect.poll(() => canvas(page).evaluate(el => el.width)).toBe(Math.floor(box.width * 2));
  }

  await checkViewport();
  if (process.env.ROOM_CAPTURE_DIR) {
    await page.screenshot({ path: join(process.env.ROOM_CAPTURE_DIR, 'mobile-portrait.png') });
  }
  const portrait = await snapshot(page);
  await touch(page, [[0, 0]], [[35, 20]]);
  await expectChanged(page, portrait);
  await page.getByRole('button', { name: 'Reset camera' }).tap();
  await page.setViewportSize({ width: 320, height: 650 });
  await checkViewport();
  await page.setViewportSize({ width: 844, height: 390 });
  await checkViewport();
  if (process.env.ROOM_CAPTURE_DIR) {
    await page.screenshot({ path: join(process.env.ROOM_CAPTURE_DIR, 'mobile-landscape.png') });
  }
  const perspective = await snapshot(page);
  await touch(page, [[0, 0]], [[45, 20]]);
  await expectChanged(page, perspective);
  const orbited = await snapshot(page);
  await view(page).selectOption('top');
  await expect(page.locator('#orientation')).toBeVisible();
  await expectChanged(page, orbited);
  const resetCamera = page.getByRole('button', { name: 'Reset camera' });
  await resetCamera.tap();
  const top = await snapshot(page);
  await touch(page, [[0, 0]], [[45, 20]]);
  // Allow small rasterization differences while requiring a visible pan and a return to the original framing.
  await expect.poll(async () => changedPixelRatio(page, top, await snapshot(page))).toBeGreaterThan(0.02);
  await resetCamera.tap();
  await expect.poll(async () => changedPixelRatio(page, top, await snapshot(page))).toBeLessThan(0.01);
  const reset = await snapshot(page);
  await touch(page, [[-25, 0], [25, 0]], [[-65, 0], [65, 0]]);
  await expectChanged(page, reset);
  const zoomed = await snapshot(page);
  await touch(page, [[-45, 0], [45, 0]], [[-5, 18], [85, 18]]);
  await expectChanged(page, zoomed);
  expect(await page.evaluate(() => ({ scroll: window.scrollY, scale: visualViewport.scale })))
    .toEqual({ scroll: 0, scale: 1 });
  for (const mode of ['perspective', 'top']) {
    await view(page).selectOption(mode);
    await layout(page).selectOption('current');
    const current = await snapshot(page);
    await layout(page).selectOption('dual-workstation');
    await expectChanged(page, current);
  }
  expect(errors).toEqual([]);
  await page.close();
});

test('custom edits validate, survive layout switches and reset independently', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await openViewer(page);
  const inventory = page.locator('#inventory');
  await expect(inventory.locator('details')).toHaveCount(14);
  await expect(inventory.getByText(/unplaced$/)).toHaveCount(8);
  const desk = inventory.locator('details').filter({ hasText: 'Main gaming desk' });
  const openDesk = () => desk.locator('summary').click();
  await openDesk();
  const photoHeight = desk.getByText(/54 × 28 × 25\.75 in.*Provisional tabletop height from photo/);
  await expect(photoHeight).toBeVisible();
  const x = desk.getByLabel('X', { exact: true });
  const height = desk.getByLabel('Provisional height');
  const apply = () => desk.getByRole('button', { name: 'Apply edit' }).click();
  await x.fill('-20');
  await apply();
  await expect(desk.getByRole('status')).toHaveText('Invalid dimensions or outside room bounds.');
  await x.fill('18');
  await height.fill('30');
  await apply();
  await expect(x).toHaveValue('18');
  await expect(desk.getByText('54 × 28 × 30 in.', { exact: false })).toBeVisible();
  const copy = await layout(page).inputValue();
  await layout(page).selectOption('dual-workstation');
  await openDesk();
  await expect(x).toHaveValue('14');
  await expect(height).toHaveValue('');
  await expect(photoHeight).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore layout defaults' })).toBeDisabled();
  await layout(page).selectOption(copy);
  await openDesk();
  await expect(x).toHaveValue('18');
  await expect(height).toHaveValue('30');
  await height.fill('');
  await apply();
  await expect(x).toHaveValue('18');
  await expect(photoHeight).toBeVisible();
  await page.getByRole('button', { name: 'Restore layout defaults' }).click();
  await openDesk();
  await expect(x).toHaveValue('14');
  await expect(height).toHaveValue('');
  await expect(photoHeight).toBeVisible();
  expect(errors).toEqual([]);
});

test('estimated equipment previews stay in the inventory', async ({page}) => {
  const errors = await openViewer(page);
  const entries = page.locator('#inventory details').filter({has: page.locator('img')});
  await expect(entries).toHaveCount(3);
  for (const entry of await entries.all()) {
    await expect(entry.locator('summary')).toContainText('estimated');
    await entry.locator('summary').click();
    for (const image of await entry.locator('img').all()) {
      await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      if (process.env.ROOM_CAPTURE_DIR) {
        const name = (await image.getAttribute('alt')).split(' ')[0];
        await image.screenshot({path: join(process.env.ROOM_CAPTURE_DIR, name + '.png')});
      }
    }
  }
  expect(errors).toEqual([]);
});

test('mobile device edits validate and reset per layout', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const errors = await openViewer(page);
  const form = page.getByRole('form',{name:/PowerSpec/});
  const open = () => page.locator('details').filter({has:page.locator('img[alt^="PowerSpec"]')}).locator('summary').click();
  const x = form.getByLabel('X',{exact:true});
  await open();
  await x.fill('0');
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toContainText('collision');
  await x.fill('20');
  await form.getByLabel(/Yaw/).fill('3');
  await form.getByRole('button').click();
  await expect(form).toContainText('Custom placement');
  const copy = await layout(page).inputValue();
  await layout(page).selectOption('dual-workstation');
  await open();
  await expect(x).toHaveValue('21');
  await layout(page).selectOption(copy);
  await open();
  await expect(x).toHaveValue('20');
  await expect(form.getByLabel(/Yaw/)).toHaveValue('3');
  await page.locator('#restore').click();
  await open();
  await expect(x).toHaveValue('21');
  expect(errors).toEqual([]);
});

test('secondary desk height carries the workstation and enforces ceiling clearance', async ({page}) => {
  const errors = await openViewer(page);
  const desk = page.locator('#inventory details').filter({hasText:'Secondary desk'});
  await desk.locator('summary').click();
  const input = desk.getByLabel('Provisional height');
  await input.fill('85');
  await desk.getByRole('button').click();
  await expect(desk.getByRole('status')).toContainText('outside room');
  await input.fill('32');
  await desk.getByRole('button').click();
  await expect(desk).toContainText('42 × 27 × 32 in.');
  expect(errors).toEqual([]);
});
