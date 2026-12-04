import { readFile } from 'node:fs/promises';
import { greenWebp, OWNER } from '../support/api';
import { expect, test } from '../support/app';

test('Studio creates a private portfolio, saves its key, previews, publishes and makes private', async ({ app, page, context, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/create');
  const create = page.getByRole('button', { name: 'Create private portfolio' });
  await expect(create).toBeEnabled();
  await page.getByRole('textbox', { name: 'Display name' }).fill('Lina Fictional');
  const role = page.getByRole('combobox', { name: 'Professional role' });
  await expect(role).toHaveAttribute('list', 'fv-create-roles');
  await expect(page.locator('#fv-create-roles option[value="Data Analyst"]')).toHaveCount(1);
  await role.fill('Editorial technologist');
  await expect(role).toHaveValue('Editorial technologist');
  await page.getByRole('textbox', { name: 'Portfolio URL' }).fill('lina-study');
  await create.click();

  const keyField = page.getByRole('textbox', { name: 'Recovery key' });
  await expect.poll(() => keyField.isVisible()).toBe(true);
  const key = await keyField.inputValue();
  expect(key.length >= 43).toBe(true);
  const next = page.getByRole('button', { name: 'Continue to Studio' });
  await expect(next).toBeDisabled();

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy key' }).click();
  await expect(page.getByText('Recovery key copied.')).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied === key).toBe(true);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download key' }).click();
  const download = await downloadEvent;
  const downloaded = await readFile(await download.path(), 'utf8');
  expect(downloaded.includes(key)).toBe(true);
  await download.delete();

  await page.getByRole('checkbox', { name: 'I saved this key somewhere private.' }).check();
  await next.click();
  await expect(page).toHaveURL(/\/studio\/?$/);
  const positioning = page.getByRole('textbox', { name: 'Positioning statement' });
  await expect(positioning).toBeVisible();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(positioning).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });

  const anonymous = await browser.newContext({ baseURL: app.origin });
  try {
    const visitor = await anonymous.newPage();
    const url = '/u/lina-study';
    expect((await visitor.goto(url))?.status()).toBe(404);
    const draft = 'A place for careful digital work.';
    let rejectedSave = false;
    await page.route(`**${OWNER}/draft`, async (route) => {
      rejectedSave = true;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'The editor is temporarily unavailable.' }) });
    });
    await positioning.fill(draft);
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await expect.poll(() => rejectedSave).toBe(true);
    await expect(page.getByText(/temporarily unavailable/i)).toBeVisible();
    await expect(positioning).toHaveValue(draft);
    expect((await visitor.reload())?.status()).toBe(404);
    await page.unroute(`**${OWNER}/draft`);
    await page.getByRole('button', { name: 'Retry save', exact: true }).click();
    const publish = page.getByRole('button', { name: 'Review & publish' });
    await expect(publish).toBeEnabled();

    await page.getByRole('button', { name: 'Projects', exact: true }).click();
    await page.getByRole('button', { name: 'Add project' }).click();
    await page.getByRole('textbox', { name: 'Project title' }).fill('Material Index');
    await page.getByRole('textbox', { name: 'Case study URL slug' }).fill('material-index');
    await page.getByRole('textbox', { name: 'Problem and constraints' }).fill('The archive needed a clearer way to show colour samples.');
    await page.locator('.fv-image-picker[data-image-scope="project"]').first().getByLabel('Upload an image', { exact: true }).setInputFiles({ name: 'sample.webp', mimeType: 'image/webp', buffer: greenWebp });
    await page.getByRole('textbox', { name: 'Image description' }).fill('A tiny green test swatch.');
    await expect(page.getByText('Image uploaded.')).toBeVisible();
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await expect(publish).toBeEnabled();

    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(page.getByText(draft, { exact: true }).first()).toBeVisible();

    const savedPreview = await page.context().newPage();
    const projectPreview = '/studio/preview/projects/material-index';
    for (const path of ['/studio/preview', projectPreview, '/studio/preview/resume']) {
      const denied = await anonymous.request.get(path);
      expect(denied.status()).toBe(404);
      expect(denied.headers()['cache-control']).toBe('private, no-store');
      expect(await denied.text()).not.toContain('Material Index');
    }
    await savedPreview.goto('/studio/preview');
    await savedPreview.getByRole('link', { name: 'Read the Material Index case study' }).click();
    await expect(savedPreview).toHaveURL(app.origin + projectPreview);
    await expect(savedPreview.getByRole('heading', { name: 'Material Index', level: 1 })).toBeVisible();
    const privateImage = savedPreview.getByRole('img', { name: 'A tiny green test swatch.' }).first();
    await expect.poll(() => privateImage.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(4);
    const privateImageUrl = await privateImage.getAttribute('src');
    expect(privateImageUrl?.startsWith('/media/')).toBe(true);
    expect((await anonymous.request.get(app.origin + privateImageUrl)).status()).toBe(404);
    await savedPreview.getByRole('link', { name: 'Back to portfolio' }).click();
    await savedPreview.getByRole('link', { name: 'View portfolio resume' }).click();
    await expect(savedPreview.getByRole('heading', { name: 'Material Index' })).toBeVisible();
    await savedPreview.close();

    await publish.click();
  await page.getByRole('button', { name: 'Confirm publish', exact: true }).click();
    await expect.poll(async () => (await anonymous.request.get(url)).status()).toBe(200);
    expect((await visitor.reload())?.status()).toBe(200);
    await expect(visitor.getByText(draft, { exact: true }).first()).toBeVisible();
    expect(await anonymous.cookies()).toEqual([]);
    await visitor.getByRole('link', { name: 'Read the Material Index case study' }).click();
    await expect(visitor.getByRole('heading', { name: 'Material Index', level: 1 })).toBeVisible();
    const image = visitor.getByRole('img', { name: 'A tiny green test swatch.' }).first();
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(4);
    await visitor.goto(`${url}/resume`);
    await visitor.evaluate(() => { window.print = () => { document.body.dataset.printEvent = 'yes'; }; });
    await visitor.getByRole('button', { name: 'Print / Save as PDF' }).click();
    await expect(visitor.locator('body')).toHaveAttribute('data-print-event', 'yes');

    await page.getByRole('button', { name: 'Make private' }).click();
    await expect.poll(async () => (await anonymous.request.get(url)).status()).toBe(404);
    expect((await visitor.reload())?.status()).toBe(404);

    await visitor.goto('/recover');
    const recover = visitor.getByRole('button', { name: 'Recover portfolio' });
    await expect(recover).toBeEnabled();
    await visitor.getByLabel('Recovery key').evaluate((input: HTMLInputElement, value) => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setValue?.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, key);
    await recover.click();
    await expect(visitor).toHaveURL(/\/studio\/?$/);
    await expect(visitor.getByRole('textbox', { name: 'Positioning statement' })).toHaveValue(draft);
  } finally {
    await anonymous.close();
  }
});
