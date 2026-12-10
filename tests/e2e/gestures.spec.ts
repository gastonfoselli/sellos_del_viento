import { test, expect, chromium } from '@playwright/test';
test('laboratorio sin cámara: seis teclas, foco de formulario y vista angosta', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('./?screen=gestures');
  await expect(page.getByRole('heading', { name: '1. Cámara y reconocimiento' })).toBeVisible();
  for (const [key, name] of [['1','Tigre'],['2','Buey'],['3','Perro'],['4','Pájaro'],['5','Carnero'],['6','Serpiente']]) {
    await page.keyboard.press(key!);
    await expect(page.locator('#accepted')).toHaveText(`${name} confirmado · teclado`);
  }
  await page.locator('#subject').fill('persona-1');
  await expect(page.locator('#accepted')).toHaveText('Serpiente confirmado · teclado');
  await expect(page.locator('#camera-status')).toHaveText('Cámara apagada');
  await page.setViewportSize({ width: 375, height: 667 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('inicializa el worker con una cámara sintética y libera el stream', async ({ baseURL }) => {
  test.setTimeout(90000);
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    const page = await browser.newPage();
    await page.goto(`${baseURL}?screen=gestures`);
    await page.locator('#start-camera').click();
    await expect(page.locator('#camera-status')).toContainText('Cámara activa', { timeout: 60000 });
    await expect(page.locator('#processing')).toContainText('ms', { timeout: 15000 });
    await page.locator('#stop-camera').click();
    expect(await page.locator('video').evaluate(video => (video as HTMLVideoElement).srcObject)).toBeNull();
  } finally { await browser.close(); }
});

test('entrena e importa puntos sintéticos y persiste un modelo local', async ({ page }) => {
  test.setTimeout(90000);
  const labels = ['tigre', 'buey', 'perro', 'pajaro', 'carnero', 'serpiente', 'none'];
  const samples = ['entrenamiento', 'evaluacion'].flatMap(subjectId => labels.flatMap((label, index) => Array.from({ length: 10 }, (_, n) => ({
    schema: 'separated-v2', id: `${subjectId}-${label}-${n}`, subjectId, label, recordedAt: '2026-12-10',
    features: [...Array.from({ length: 126 }, (_, i) => i === index ? 1 : 0), 1, ['buey', 'carnero', 'serpiente'].includes(label) ? 1 : 0],
  }))));
  await page.goto('./?screen=gestures');
  await page.locator('#import').setInputFiles({ name: 'sintetico.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(samples)) });
  await expect(page.locator('#counts')).toContainText('140 muestras');
  await page.locator('#holdout').selectOption('evaluacion');
  await page.locator('#train').click();
  await expect(page.locator('#training-status')).toContainText('Modelo guardado localmente', { timeout: 60000 });
  await expect(page.locator('#report')).toContainText('tigre:');
  expect(await page.evaluate(async () => (await indexedDB.databases()).some(db => db.name === 'tensorflowjs'))).toBe(true);
});

test('explica posturas v2 y rechaza archivos anteriores sin mezclarlos', async ({ page }) => {
  await page.goto('./?screen=gestures');
  await expect(page.locator('#pose-guide')).toContainText('1 mano(s)');
  await page.locator('#label').selectOption('buey');
  await expect(page.locator('#pose-guide')).toContainText('2 mano(s)');
  await expect(page.locator('#pose-guide')).toContainText('formando una L');
  await page.locator('#import').setInputFiles({ name: 'antiguo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify([{ id: 'old', features: Array(129).fill(0) }])) });
  await expect(page.locator('#record-status')).toContainText('catálogo anterior');
  await expect(page.locator('#counts')).toContainText('0 muestras');
});
