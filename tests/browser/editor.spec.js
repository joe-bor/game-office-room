import {test, expect} from '@playwright/test';
import {join} from 'node:path';
import {storageKey} from '../../src/configurations.js';

const field = (page,name) => page.locator('#pose [name='+name+']');
const captures = process.env.ROOM_CAPTURE_DIR;
async function capture(page, name) {
  if (!captures) return;
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.screenshot({path:join(captures,name+'.png')});
}

async function open(page) {
  await page.goto('./');
  await expect(page.locator('#viewport canvas')).toBeVisible();
  await page.locator('#edit').click();
}

async function plan(page) {
  await page.selectOption('#view','top');
  const box = await page.locator('canvas').boundingBox();
  const scale = Math.min(box.width/216,box.height/67)/1.14;
  return (x,z) => [box.x+box.width/2+(x-108)*scale,box.y+box.height/2+(z-33.5)*scale];
}

async function drag(page, from, to, beforeDrop) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to,{steps:5});
  await beforeDrop?.();
  await page.mouse.up();
}

test.beforeEach(async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
});

test('top-down selection, grouped drag, guides, handle rotation and keyboard history', async ({page}) => {
  await open(page);
  const at = await plan(page);
  await page.mouse.click(...at(22,49));
  await expect(page.locator('#selected')).toHaveText('Main gaming desk');
  await expect(page.locator('#inventory .selected summary')).toContainText('Main gaming desk');
  await capture(page,'gaming-desk');
  await page.mouse.click(...at(9,40));
  await expect(page.locator('#selected')).toContainText('KTC');
  await capture(page,'monitor');
  await page.mouse.click(...at(65,35));
  await expect(page.locator('#inspector')).toBeHidden();

  await page.locator('#align').check();
  await drag(page,at(22,49),at(66.5,42.5),async () => {
    await expect(page.locator('#guides')).toHaveAttribute('d',/M/);
    await capture(page,'guides');
  });
  await expect(field(page,'z')).toHaveValue('33.5');
  await expect(page.locator('#placement')).toContainText('Valid');
  await capture(page,'moved');
  await page.keyboard.press('Control+z');
  await expect(field(page,'x')).toHaveValue('14');
  await expect(page.locator('#undo')).toBeDisabled();
  await page.keyboard.press('Control+Shift+z');
  await page.selectOption('#angle','45');
  const handle = page.locator('#handle circle');
  await expect(field(page,'z')).toHaveValue('33.5');
  const [cx,cy] = at(Number(await field(page,'x').inputValue()),33.5);
  await expect.poll(async () => { const b = await handle.boundingBox(); return b.x + b.width/2; }).toBeCloseTo(cx,0);
  const box = await handle.boundingBox();
  await drag(page,[box.x+box.width/2,box.y+box.height/2],[cx+100,cy-100]);
  await expect(page.locator('#placement')).toContainText('Valid');
  await expect(field(page,'yaw')).toHaveValue('45');
  await capture(page,'rotated');
  await page.locator('#ccw').click();
  await expect(field(page,'yaw')).toHaveValue('90');
  await page.locator('#reset-item').click();
  await expect(field(page,'z')).toHaveValue('40');
  await page.locator('#undo').click();
  await expect(field(page,'z')).toHaveValue('33.5');
  await page.keyboard.press('Escape');
  await expect(page.locator('#badge')).toBeHidden();
});

test('rotated tabletop, rejected and cancelled drags, layout-specific undo and redo', async ({page}) => {
  await open(page);
  const at = await plan(page);
  await page.selectOption('#grid','3');
  await drag(page,at(9,40),at(16,46));
  await expect(field(page,'x')).toHaveValue('-6');
  await expect(field(page,'z')).toHaveValue('0');
  await capture(page,'device-moved');
  const stored = () => page.evaluate(key => localStorage.getItem(key), storageKey);
  const accepted = await stored();
  expect(JSON.parse(accepted).layouts[await page.inputValue('#layout')].poses.mainMonitor.x).toBe(-6);
  await drag(page,at(16,46),at(36,46),async () => {
    await expect(page.locator('#placement')).toContainText('Invalid');
    expect(await stored()).toEqual(accepted);
    await capture(page,'invalid');
  });
  await expect(page.locator('#placement')).toContainText('Rejected');
  await expect(field(page,'z')).toHaveValue('0');
  await drag(page,at(16,46),at(19,46),async () => {
    await page.keyboard.press('Escape');
    await expect(field(page,'z')).toHaveValue('0');
  });
  expect(await stored()).toEqual(accepted);
  const first = await page.inputValue('#layout');
  await page.selectOption('#layout','dual-workstation');
  await expect(page.locator('#undo')).toBeDisabled();
  await drag(page,at(198,47),at(169,47));
  await expect(page.locator('#selected')).toHaveText('Secondary desk');
  await expect(field(page,'x')).toHaveValue('174');
  const second = await page.inputValue('#layout');
  await page.selectOption('#layout',first);
  await page.locator('#inventory summary').filter({hasText:'Main monitor'}).click();
  await expect(field(page,'x')).toHaveValue('-6');
  await page.keyboard.press('Control+z');
  await expect(field(page,'x')).toHaveValue('0');
  await page.keyboard.press('Control+y');
  await expect(field(page,'x')).toHaveValue('-6');
  await page.selectOption('#layout',second);
  await page.locator('#inventory summary').filter({hasText:'Secondary desk'}).click();
  await expect(field(page,'x')).toHaveValue('174');
});

test('perspective picking and dragging preserve grab offset while camera gestures resume', async ({page}) => {
  await open(page);
  await page.locator('#walls').uncheck();
  await page.mouse.click(350,380);
  await expect(page.locator('#selected')).toContainText('KTC');
  await capture(page,'perspective-monitor');
  await page.mouse.click(352,430);
  await expect(page.locator('#selected')).toHaveText('Main gaming desk');
  await capture(page,'perspective-desk');
  await drag(page,[352,430],[461,449]);
  await expect(page.locator('#placement')).toContainText('Valid');
  expect(Number(await field(page,'x').inputValue())).toBeGreaterThan(35);
  await capture(page,'workstation');
  const outline = page.locator('#outline');
  const projected = () => outline.evaluate(el => Array.from(el.points,p => [Math.round(p.x), Math.round(p.y)]));
  await expect.poll(async () => (await outline.boundingBox()).x).toBeGreaterThan(380);
  const moved = await projected();
  await page.locator('#reset').click();
  await expect.poll(projected).toEqual(moved);
  await drag(page,[820,380],[890,390]);
  await expect.poll(projected).not.toEqual(moved);
  // Wait for damping to settle, then pick a point inside the exposed
  // front edge of the rotated camera's projected desktop.
  await expect.poll(async () => {
    const first = await outline.boundingBox();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const next = await outline.boundingBox();
    return Math.hypot(first.x-next.x,first.y-next.y);
  }, {timeout:15000}).toBeLessThan(1);
  const box = await page.locator('canvas').boundingBox();
  const corners = await projected();
  const lower = corners.sort((a,b) => b[1]-a[1])[0];
  const x = box.x + lower[0]*.78 + corners.reduce((sum,p) => sum+p[0],0)*.055;
  const y = box.y + lower[1]*.78 + corners.reduce((sum,p) => sum+p[1],0)*.055;
  const previous = await field(page,'x').inputValue();
  await drag(page,[x,y],[x-15,y]);
  await expect(page.locator('#selected')).toHaveText('Main gaming desk');
  await expect(field(page,'x')).not.toHaveValue(previous);
});

test('touch drag, rotation, cancellation and pinch starting on furniture', async ({browser}) => {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await open(page);
  const at = await plan(page);
  const session = await page.context().newCDPSession(page);
  const send = (type,...points) => session.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id}))
  });
  await page.touchscreen.tap(...at(22,48));
  await expect(page.locator('#selected')).toHaveText('Main gaming desk');
  await page.selectOption('#grid','6');
  await send('touchStart',at(22,48));
  // Exercise a continuous gesture and wait for both commit and presentation
  // before starting a separate tap. A single synthetic jump can act as a fling.
  for (let i = 1; i <= 6; i++) {
    await send('touchMove',at(22+7*i,48-4*i/6));
  }
  await send('touchEnd');
  await expect(field(page,'x')).toHaveValue('54');
  await expect(field(page,'z')).toHaveValue('36');
  await expect(page.locator('#undo')).toBeEnabled();
  await expect.poll(async () => {
    const handle = await page.locator('#handle circle').boundingBox();
    return handle.x + handle.width/2;
  }).toBeCloseTo(at(54,36)[0],0);
  const clockwise = page.locator('#cw');
  await clockwise.tap();
  await expect(field(page,'yaw')).toHaveValue('75');
  await capture(page,'mobile-edit');
  await send('touchStart',at(61,44));
  await send('touchMove',at(100,36));
  await send('touchCancel');
  await expect(field(page,'x')).toHaveValue('54');
  const before = await page.locator('#outline').getAttribute('points');
  await send('touchStart',at(61,44),at(150,44));
  await send('touchMove',at(45,44),at(165,44));
  await send('touchEnd');
  await expect(page.locator('#outline')).not.toHaveAttribute('points',before);
  await expect(field(page,'x')).toHaveValue('54');
  expect(await page.evaluate(()=>scrollY)).toBe(0);
  await page.setViewportSize({width:844,height:390});
  await page.locator('#reset').tap();
  const landscape = await plan(page);
  await page.touchscreen.tap(...landscape(110,62));
  await expect(page.locator('#selected')).toHaveText('Secondary desk');
  await capture(page,'landscape-edit');
  expect(errors).toEqual([]);
  await page.close();
});

test('inventory can pick both devices in one entry and precise yaw preserves untouched fields', async ({page}) => {
  await open(page);
  await page.locator('[data-row=I08] summary').click();
  await expect(page.locator('#selected')).toContainText('Dell');
  await page.locator('[data-device=secondaryMonitor]').click();
  await expect(page.locator('#selected')).toContainText('Acer');
  await expect(page.locator('[data-device=secondaryMonitor]')).toHaveAttribute('aria-pressed','true');
  await field(page,'x').fill('-11.5123456');
  await page.locator('#pose button').click();
  await expect(field(page,'x')).toHaveValue('-11.512');
  await field(page,'yaw').fill('147.125');
  await page.locator('#pose button').click();
  await expect(page.locator('form[aria-label^=Acer] [name=x]')).toHaveValue('-11.5123456');
  await expect(field(page,'yaw')).toHaveValue('147.125');
  await page.locator('#reset-item').click();
  await expect(field(page,'yaw')).toHaveValue('146.98');
});

test('cabinet stays independent and a captured drag outside the canvas rolls back', async ({page}) => {
  await open(page);
  const at = await plan(page);
  await drag(page,at(6,5),at(58,5));
  await expect(page.locator('#selected')).toHaveText('Drawer cabinet');
  const x = await field(page,'x').inputValue();
  expect(Number(x)).toBeCloseTo(59.875,1);
  await drag(page,at(58,5),[1200,80]);
  await expect(page.locator('#placement')).toContainText('Rejected');
  await expect(field(page,'x')).toHaveValue(x);
  await page.mouse.click(...at(22,49));
  await expect(field(page,'x')).toHaveValue('14');
});
