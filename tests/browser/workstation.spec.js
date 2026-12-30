import {test, expect} from '@playwright/test';
import {join} from 'node:path';
import {storageKey} from '../../src/configurations.js';

const stored = page => page.evaluate(key => localStorage.getItem(key), storageKey);
const poses = async page => {
  const {selectedId,layouts} = JSON.parse(await stored(page));
  return layouts[selectedId].poses;
};
const field = (page,name) => page.locator('#pose [name='+name+']');
const choose = (page,id) => page.locator('[data-device='+id+']').click();
const scope = (page,id) => page.selectOption('#scope',id);
const frame = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function capture(page, name) {
  if (!process.env.ROOM_CAPTURE_DIR) return;
  await frame(page);
  await page.screenshot({path:join(process.env.ROOM_CAPTURE_DIR,'phase-4.1',name+'.png')});
}

async function overhead(page) {
  await page.selectOption('#view','top');
  await frame(page);
  const box = await page.locator('canvas').boundingBox();
  const scale = Math.min(box.width/54, box.height/28)/1.14;
  return (x,z) => [box.x+box.width/2+x*scale,box.y+box.height/2+z*scale];
}

async function drag(page, from, to, cancel = false) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to,{steps:5});
  if (cancel) await page.keyboard.press('Escape');
  await page.mouse.up();
}

test.use({viewport:{width:1440,height:900}});
test.beforeEach(async ({page}) => {
  await page.goto('./');
  await expect(page.locator('canvas')).toBeVisible();
});

test('both desks isolate their supported devices and restore a zoomed room camera without edits', async ({page}) => {
  await page.selectOption('#view','top');
  await page.uncheck('#walls');
  await page.check('#ceiling');
  await page.mouse.move(500,400);
  await page.mouse.wheel(0,-120);
  await frame(page);
  const canvas = page.locator('canvas');
  const room = await canvas.screenshot();
  for (let round = 0; round < 3; round++) {
    for (const [id,name,devices] of [
      ['I01','Main gaming desk',['tower','mainMonitor']],
      ['I03','Secondary desk',['laptop','secondaryMonitor']]
    ]) {
      await scope(page,id);
      await expect(page.locator('#desk-name')).toHaveText(name);
      await expect(page.locator('#view')).toHaveValue('perspective');
      await expect(page.locator('#walls')).toBeHidden();
      await expect(page.locator('#inventory details')).toHaveCount(0);
      expect(await page.locator('[data-device]').evaluateAll(buttons => buttons.map(b => b.dataset.device))).toEqual(devices);
    }
    if (!round) {
      await capture(page,'secondary-desk');
      const fitted = await canvas.screenshot();
      await drag(page,[500,400],[570,430]);
      await expect.poll(async () => (await canvas.screenshot()).equals(fitted)).toBe(false);
      await page.click('#reset');
      await expect.poll(async () => (await canvas.screenshot()).equals(fitted)).toBe(true);
    }
    await page.getByRole('button',{name:'Back to Room'}).click();
    await expect(page.locator('#view')).toHaveValue('top');
    await expect(page.locator('#ceiling')).toBeChecked();
    await expect(page.locator('#walls')).not.toBeChecked();
    await expect(page.locator('#inventory details')).toHaveCount(14);
    await frame(page);
    expect((await canvas.screenshot()).equals(room)).toBe(true);
  }
  expect(await stored(page)).toBeNull();
  await expect(page.locator('#undo')).toBeDisabled();
});

test('rotated raised desk, independent local drag and turn, cross-view history and reload', async ({page}) => {
  const desk = page.locator('[data-row=I01]');
  await desk.locator('summary').click();
  for (const [key,value] of [['X','54'],['Z','34'],['Yaw','45'],['Provisional height','32']]) {
    await desk.getByLabel(key,{exact:true}).fill(value);
  }
  await desk.locator('button').click();
  await page.click('#open-desk');
  await expect(page.locator('#height')).toHaveValue('32');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#height')).toHaveValue('');
  await page.click('#redo');
  await expect(page.locator('#height')).toHaveValue('32');
  await page.click('#edit');
  await page.selectOption('#grid','1');
  const at = await overhead(page);
  await drag(page,at(0,-7),at(-4,-4));
  await expect(page.locator('#selected')).toContainText('KTC');
  await expect(field(page,'x')).toHaveValue('-4');
  await expect(field(page,'z')).toHaveValue('-4');
  await page.click('#ccw');
  await expect(field(page,'yaw')).toHaveValue('15');
  await choose(page,'tower');
  await field(page,'x').fill('19');
  await page.click('#pose button');
  await page.selectOption('#view','perspective');
  await choose(page,'mainMonitor');
  await capture(page,'main-desk');
  const before = await stored(page);
  await page.click('#back');
  expect(await stored(page)).toBe(before);
  await expect(field(page,'yaw')).toHaveValue('15');
  await page.click('#undo');
  expect((await poses(page)).tower.x).toBe(21);
  await page.click('#undo');
  await expect(field(page,'yaw')).toHaveValue('0');
  await page.click('#open-desk');
  await page.click('#redo');
  await page.click('#redo');
  expect(await stored(page)).toBe(before);
  await page.reload();
  await expect(page.locator('#scope')).toHaveValue('');
  await expect(page.locator('#undo')).toBeDisabled();
  await expect(page.locator('#layout option:checked')).toHaveText('Current copy');
  await desk.locator('summary').click();
  await expect(field(page,'yaw')).toHaveValue('45');
  await expect(desk.getByLabel('Provisional height')).toHaveValue('32');
  await scope(page,'I01');
  await choose(page,'tower');
  await expect(field(page,'x')).toHaveValue('19');
  await choose(page,'mainMonitor');
  await expect(field(page,'x')).toHaveValue('-4');
  await expect(field(page,'z')).toHaveValue('-4');
  await expect(field(page,'yaw')).toHaveValue('15');
  expect(await stored(page)).toBe(before);
});

test('cancel, rejection and warnings preserve the reference until the first accepted workstation edit', async ({page}) => {
  await scope(page,'I01');
  await page.click('#edit');
  const at = await overhead(page);
  await drag(page,at(0,-7),at(-5,0),true);
  await expect(field(page,'x')).toHaveValue('0');
  await drag(page,at(0,-7),at(0,16));
  await expect(page.locator('#placement')).toContainText('Rejected');
  await expect(field(page,'z')).toHaveValue('-7');
  await choose(page,'tower');
  await field(page,'x').fill('0');
  await page.click('#pose button');
  await expect(page.locator('#placement')).toContainText('collision');
  await page.fill('#height','21');
  await page.click('#height-form button');
  await expect(page.locator('#height-status')).toContainText('Furniture collision');
  await expect(page.locator('#undo')).toBeDisabled();
  expect(await stored(page)).toBeNull();
  await choose(page,'tower');
  await field(page,'x').fill('22.5');
  await page.click('#pose button');
  await expect(page.locator('#placement')).toContainText('near tabletop edge');
  await expect(page.locator('#layout option:checked')).toHaveText('Current copy');
  await page.click('#reset-item');
  await expect(field(page,'x')).toHaveValue('21');
  await page.click('#undo');
  await expect(field(page,'x')).toHaveValue('22.5');
  await page.selectOption('#layout','dual-workstation');
  await expect(page.locator('#scope')).toHaveValue('I01');
  await expect(page.locator('#inspector')).toBeHidden();
  await choose(page,'tower');
  await expect(field(page,'x')).toHaveValue('21');
  await page.selectOption('#layout','custom-1');
  await choose(page,'tower');
  await expect(field(page,'x')).toHaveValue('22.5');
  await expect(page.locator('#layout option')).toHaveCount(3);
  await page.click('#redo');
  await expect(field(page,'x')).toHaveValue('21');
});

test('monitor cannot intersect a hidden secondary desktop', async ({page}) => {
  const desk = page.locator('[data-row=I03]');
  await desk.locator('summary').click();
  for (const [key,value] of [['X','42'],['Z','40'],['Provisional height','32']]) {
    await desk.getByLabel(key,{exact:true}).fill(value);
  }
  await desk.locator('button').click();
  const before = await stored(page);
  await scope(page,'I01');
  await choose(page,'mainMonitor');
  await field(page,'z').fill('9');
  await page.click('#pose button');
  await expect(page.locator('#placement')).toContainText('Equipment collision');
  await expect(field(page,'z')).toHaveValue('-7');
  expect(await stored(page)).toBe(before);
  await page.click('#undo');
  await expect(page.locator('#undo')).toBeDisabled();
  await field(page,'z').fill('9');
  await page.click('#pose button');
  await expect(page.locator('#placement')).toContainText('near tabletop edge');
  expect((await poses(page)).mainMonitor.z).toBe(9);
});

test.describe('phone', () => {
  test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  test('portrait and landscape touch drags stay on the desk and return to the room', async ({page}) => {
    await page.setViewportSize({width:320,height:650});
    await scope(page,'I01');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.tap('#edit');
    await page.selectOption('#grid','1');
    const session = await page.context().newCDPSession(page);
    const send = (type,...points) => session.send('Input.dispatchTouchEvent',{
      type,touchPoints:points.map(([x,y],id) => ({x,y,id}))
    });
    for (const [width,height,start,end,name] of [
      [390,844,0,-5,'mobile-portrait'], [844,390,-5,-9,'mobile-landscape']
    ]) {
      await page.setViewportSize({width,height});
      const at = await overhead(page);
      const canvas = await page.locator('canvas').boundingBox();
      expect(canvas.y+canvas.height).toBeLessThanOrEqual(height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await send('touchStart',at(start,-7));
      for (let i = 1; i <= 6; i++) await send('touchMove',at(start+(end-start)*i/6,-7));
      await send('touchEnd');
      await expect(field(page,'x')).toHaveValue(String(end));
      await expect(page.locator('#placement')).toContainText('Valid');
      expect((await poses(page)).mainMonitor.x).toBe(end);
      if (width === 390) {
        await page.tap('#ccw');
        await expect(field(page,'yaw')).toHaveValue('15');
        await page.selectOption('#view','perspective');
      }
      await capture(page,name);
    }
    await page.tap('#back');
    await expect(field(page,'x')).toHaveValue('-9');
    await page.tap('#undo');
    await expect(field(page,'x')).toHaveValue('-5');
    await expect(field(page,'yaw')).toHaveValue('15');
  });
});

test('secondary desk height and laptop edits survive a layout switch and respect a storage conflict', async ({page}) => {
  await scope(page,'I03');
  await expect(page.locator('#height-status')).toContainText('door');
  await page.fill('#height','35');
  await page.click('#height-form button');
  await expect(page.locator('#desk-size')).toContainText('35 in high');
  await choose(page,'laptop');
  await page.click('#ccw');
  await expect(field(page,'yaw')).toHaveValue('195');
  const copy = await page.inputValue('#layout');
  await page.selectOption('#layout','dual-workstation');
  await expect(page.locator('#desk-name')).toHaveText('Secondary desk');
  await choose(page,'laptop');
  await expect(field(page,'yaw')).toHaveValue('0');
  await page.selectOption('#layout',copy);
  await expect(page.locator('#height')).toHaveValue('35');
  await choose(page,'laptop');
  await expect(field(page,'yaw')).toHaveValue('195');
  const external = JSON.stringify({...JSON.parse(await stored(page)),selectedId:'current'});
  await page.evaluate(([key,value]) => localStorage.setItem(key,value), [storageKey,external]);
  await page.click('#undo');
  await expect(page.locator('#save-status')).toContainText('another tab');
  await page.click('#back');
  await expect(field(page,'yaw')).toHaveValue('180');
  await expect(page.locator('#save-status')).toContainText('another tab');
  expect(await stored(page)).toBe(external);
});
