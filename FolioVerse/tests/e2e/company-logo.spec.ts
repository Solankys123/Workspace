import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { create, expectNoStore, session, state, update, publish } from '../support/api';
import { expect, test } from '../support/app';

test('company logos upload privately and fit the experience heading across themes', async ({ page, request, browser, app }) => {
  const slug = 'experience-logo-sample';
  await create(page.request, app.origin, slug);
  const { csrfToken } = await session(page.request);
  const initial = await state(page.request);
  const company = 'Northstar Research and Community Design Cooperative';
  const records = [
    {
      id: 'northstar', organisation: company, role: 'Lead Designer for Research and Accessible Digital Services',
      dates: 'September 2022 – Present', contributions: ['Designed documentation for a fictional research programme.'],
    },
    { id: 'plain', organisation: 'Field Office', role: 'Research assistant', dates: '2021–2022', contributions: [] },
  ];
  expect((await update(page.request, app.origin, csrfToken, { ...initial.content, experiences: records }, initial.draftRevision)).status()).toBe(200);

  const brand = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#254d41';
    ctx.beginPath();
    ctx.roundRect(8, 8, 624, 176, 26);
    ctx.fill();
    ctx.fillStyle = '#e1f391';
    ctx.font = 'bold 106px sans-serif';
    ctx.fillText('✦', 30, 132);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 74px sans-serif';
    ctx.fillText('Northstar', 158, 123);
    return canvas.toDataURL('image/png').split(',')[1];
  });

  await page.goto('/studio');
  await page.getByRole('button', { name: 'Experience', exact: true }).click();
  const entry = page.locator('.fv-editor-card').filter({ hasText: company });
  await entry.getByLabel('Upload company logo').setInputFiles({
    name: 'northstar.png', mimeType: 'image/png', buffer: Buffer.from(brand, 'base64'),
  });
  await expect(page.getByText('Company logo uploaded.')).toBeVisible();
  await expect.poll(async () => (await state(page.request)).content.experiences[0].logoAssetId).toBeTruthy();
  const saved = await state(page.request);
  const id = saved.content.experiences[0].logoAssetId!;
  const mediaPath = '/media/' + id;
  expect(saved.assets.find((asset) => asset.id === id)).toMatchObject({ kind: 'logo', width: 256, height: 77 });
  await page.reload();
  await page.getByRole('button', { name: 'Experience', exact: true }).click();
  await expect(entry.locator('.fv-image-picker[data-image-scope="logo"] .fv-image-selection img')).toHaveAttribute('src', mediaPath);

  const privateFile = await request.get(mediaPath);
  expect(privateFile.status()).toBe(404);
  expectNoStore(privateFile);
  expect((await page.request.get(mediaPath)).status()).toBe(200);
  const preview = await page.request.get('/studio/preview');
  expect(await preview.text()).toContain(mediaPath);
  await page.getByRole('button', { name: 'Review & publish' }).click();
  await page.getByRole('button', { name: 'Confirm publish', exact: true }).click();
  await expect(page.getByText('Your portfolio is published.')).toBeVisible();
  expect((await request.get(mediaPath)).status()).toBe(200);

  const visitorContext = await browser.newContext({ baseURL: app.origin, reducedMotion: 'reduce' });
  try {
    const visitor = await visitorContext.newPage();
    for (const mode of ['classic', 'immersive', 'recruiter'] as const) {
      if (mode === 'immersive') {
        const current = await state(page.request);
        const content = {
          ...current.content,
          presentation: { theme: 'immersive', defaultMode: 'theme', palette: 'ion', motion: 'off', projects: 'exhibition' } as const,
        };
        expect((await update(page.request, app.origin, csrfToken, content, current.draftRevision)).status()).toBe(200);
        expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
      }
      const suffix = mode === 'recruiter' ? '?view=recruiter' : '';
      for (const width of [320, 390, 768, 1440]) {
        await visitor.setViewportSize({ width, height: 900 });
        expect((await visitor.goto('/u/' + slug + suffix))?.status()).toBe(200);
        await expect(visitor.locator({ classic: '.pf-site', immersive: '.im-shell', recruiter: '.im-recruiter' }[mode])).toBeVisible();
        const heading = visitor.locator('.pf-experience-heading').filter({ hasText: company });
        const logo = heading.locator('.pf-experience-logo');
        await logo.scrollIntoViewIfNeeded();
        await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(256);
        await expect(logo).toHaveCSS('object-fit', 'contain');
        await expect(heading.getByRole('heading', { name: records[0].role })).toBeVisible();
        await expect(heading.getByText(company)).toBeVisible();
        await expect(heading.getByText(records[0].dates)).toBeVisible();
        await expect(visitor.locator('.pf-experience-heading').filter({ hasText: 'Field Office' }).locator('img')).toHaveCount(0);
        expect(await visitor.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const directory = process.env.FOLIOVERSE_VISUAL_DIR;
        if (directory && (width === 390 || width === 1440)) {
          await mkdir(directory, { recursive: true });
          await visitor.evaluate(() => document.fonts.ready);
          await heading.screenshot({ path: join(directory, `experience-logo-${mode}-${width}.png`), animations: 'disabled' });
        }
      }
    }
  } finally {
    await visitorContext.close();
  }

  const current = await state(page.request);
  const hidden = {
    ...current.content,
    sections: current.content.sections.map((section) => section.key === 'experience' ? { ...section, visible: false } : section),
  };
  expect((await update(page.request, app.origin, csrfToken, hidden, current.draftRevision)).status()).toBe(200);
  expect((await request.get(mediaPath)).status()).toBe(200);
  expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
  expect((await request.get(mediaPath)).status()).toBe(404);
  expect((await page.request.get(mediaPath)).status()).toBe(200);

  await create(request, app.origin, 'other-logo-owner');
  const other = await state(request);
  const otherToken = (await session(request)).csrfToken;
  const foreign = { ...other.content, experiences: [{ ...records[0], logoAssetId: id }] };
  expect((await update(request, app.origin, otherToken, foreign, other.draftRevision)).status()).toBe(422);
});
