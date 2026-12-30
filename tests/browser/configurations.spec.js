import {test, expect} from '@playwright/test';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';
import {storageKey} from '../../src/configurations.js';

const stored = page => page.evaluate(key => localStorage.getItem(key), storageKey);
const selected = page => page.locator('#layout option:checked');
const capture = async (page, name) => {
  if (process.env.ROOM_CAPTURE_DIR) {
    await page.screenshot({path:join(process.env.ROOM_CAPTURE_DIR,name+'.png')});
  }
};

test('only accepted edits persist, including undo, redo, reset and desk-local equipment', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('./');
  const desk = page.locator('[data-row=I01]');
  const monitor = page.locator('[data-row=I07]');
  const height = desk.getByLabel('Provisional height');
  const x = desk.getByLabel('X',{exact:true});
  const deviceX = monitor.locator('[name=x]');
  const apply = () => desk.locator('button').click();
  await desk.locator('summary').click();
  await x.fill('-5');
  await apply();
  await expect(page.locator('#placement')).toContainText('Rejected');
  expect(await stored(page)).toBeNull();
  await x.fill('54');
  await desk.getByLabel('Z',{exact:true}).fill('35');
  await desk.getByLabel('Yaw').fill('0');
  await height.fill('32');
  await apply();
  await expect(selected(page)).toHaveText('Current copy');
  await monitor.locator('summary').click();
  await deviceX.fill('-2.12345678');
  await monitor.locator('[name=yaw]').fill('3');
  await monitor.locator('form button').click();
  const saved = await stored(page);
  await deviceX.fill('50');
  await monitor.locator('form button').click();
  await expect(page.locator('#placement')).toContainText('Rejected');
  expect(await stored(page)).toEqual(saved);
  await page.locator('#undo').click();
  const poses = async () => Object.values(JSON.parse(await stored(page)).layouts)[0].poses;
  expect((await poses()).mainMonitor.x).toBe(0);
  await page.locator('#redo').click();
  expect((await poses()).mainMonitor.x).toBe(-2.12345678);
  await page.reload();
  await expect(selected(page)).toHaveText('Current copy');
  await expect(page.locator('#undo')).toBeDisabled();
  await desk.locator('summary').click();
  await expect(x).toHaveValue('54');
  await expect(height).toHaveValue('32');
  await expect(desk.getByLabel('Yaw')).toHaveValue('0');
  await monitor.locator('summary').click();
  await expect(deviceX).toHaveValue('-2.12345678');
  await expect(monitor.locator('[name=yaw]')).toHaveValue('3');
  await page.locator('#restore').click();
  await page.reload();
  await expect(selected(page)).toHaveText('Current copy');
  await desk.locator('summary').click();
  await expect(x).toHaveValue('14');
  await expect(height).toHaveValue('');
  await monitor.locator('summary').click();
  await expect(deviceX).toHaveValue('0');
});

test('transfer a named layout and reject malformed and incompatible imports atomically', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('./');
  const manage = () => page.locator('#manage').click();
  await manage();
  for (const id of ['rename','delete','export']) await expect(page.locator('#'+id)).toBeDisabled();
  await page.locator('#new-layout').click();
  await page.selectOption('#base','dual-workstation');
  await page.fill('#name','Window setup');
  await page.locator('#confirm-layout').click();
  await expect(selected(page)).toHaveText('Window setup');
  await page.locator('[data-row=I03] summary').click();
  await page.fill('#pose [name=x]','174');
  await page.locator('#pose button').click();
  await expect(page.locator('#save-status')).toContainText('Saved');
  await capture(page,'saved-layout');
  await manage();
  const download = page.waitForEvent('download');
  await page.locator('#export').click();
  const file = await download;
  const data = await readFile(await file.path(),'utf8');
  expect(JSON.parse(data).poses.I03.x).toBe(174);
  const upload = text => page.locator('#layout-file').setInputFiles({
    name:'layout.json', mimeType:'application/json', buffer:Buffer.from(text)
  });
  const before = await stored(page);
  await upload('broken');
  await expect(page.locator('#layout-error')).toContainText('parse JSON');
  await upload(data.replace('"tower"', '"missing"'));
  await expect(page.locator('#layout-error')).toContainText('unknown');
  expect(await stored(page)).toEqual(before);
  await upload(data);
  await expect(selected(page)).toHaveText('Window setup (2)');
  await page.selectOption('#layout','dual-workstation');
  await page.reload();
  await expect(selected(page)).toHaveText('Dual workstation (proposed)');
  await page.locator('[data-row=I03] summary').click();
  await expect(page.locator('#pose [name=x]')).not.toHaveValue('174');
});

test('touch management supports naming, duplication, cancellation and confirmed deletion', async ({browser}) => {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto('./');
  const tap = id => page.locator('#'+id).tap();
  const name = async value => {
    await page.fill('#name',value);
    await tap('confirm-layout');
  };
  await tap('manage');
  await tap('duplicate');
  await name('Reading corner');
  await tap('manage');
  await tap('rename');
  await name('Current');
  await expect(page.locator('#layout-error')).toContainText('already in use');
  await name('Weekend');
  await expect(selected(page)).toHaveText('Weekend');
  await tap('manage');
  await capture(page,'mobile-manager');
  await tap('delete');
  await tap('cancel-layout');
  await expect(page.locator('#layout-name')).toHaveText('Weekend');
  await page.setViewportSize({width:844,height:390});
  await tap('delete');
  await expect(page.locator('#delete-warning')).toContainText('Weekend');
  await capture(page,'landscape-confirm');
  await tap('confirm-layout');
  await page.reload();
  await expect(selected(page)).toHaveText('Current');
  await expect(page.locator('#layout option')).toHaveCount(2);
  await page.close();
});

test('unreadable storage keeps the viewer usable with a visible warning', async ({page}) => {
  await page.addInitScript(key => localStorage.setItem(key,'bad JSON'), storageKey);
  await page.goto('./');
  await expect(page.locator('#save-status')).toContainText('only last this session');
  await page.locator('[data-row=I03] summary').click();
  await page.fill('#pose [name=x]','118');
  await page.locator('#pose button').click();
  await expect(selected(page)).toHaveText('Current copy');
  expect(await stored(page)).toBe('bad JSON');
});

test('a browser restart restores the selected layout from the same profile', async ({playwright, baseURL}, info) => {
  const launch = () => playwright.chromium.launchPersistentContext(info.outputPath('profile'), {
    ...info.project.use.launchOptions, baseURL
  });
  const first = await launch();
  try {
    const page = await first.newPage();
    await page.goto('./');
    await page.selectOption('#layout','dual-workstation');
    await page.locator('[data-row=I03] summary').click();
    await page.fill('#pose [name=x]','174');
    await page.locator('#pose button').click();
    await expect(selected(page)).toHaveText('Dual workstation (proposed) copy');
  } finally { await first.close(); }
  const second = await launch();
  try {
    const page = await second.newPage();
    await page.goto('./');
    await expect(selected(page)).toHaveText('Dual workstation (proposed) copy');
    await page.locator('[data-row=I03] summary').click();
    await expect(page.locator('#pose [name=x]')).toHaveValue('174');
  } finally { await second.close(); }
});
