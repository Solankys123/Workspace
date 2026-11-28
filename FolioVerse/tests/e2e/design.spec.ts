import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { API, create, originHeaders, project, publish, session, state, update, upload } from '../support/api';
import { expect, test } from '../support/app';

const sizes = [320, 390, 768, 1440];

async function expectContained(page: Page, width: number) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

async function expectDemoVisuals(page: Page, filename: string) {
  const images = await page.locator('main img').all();
  expect(images.length).toBeGreaterThan(0);
  for (const image of images) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const directory = process.env.FOLIOVERSE_VISUAL_DIR;
  if (!directory) return;
  await mkdir(directory, { recursive: true });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({ path: join(directory, filename), fullPage: true, animations: 'disabled' });
}

test('flagship demo and case study fit the four target widths', async ({ page }) => {
  for (const width of sizes) {
    await page.setViewportSize({ width, height: width >= 768 ? 1000 : 844 });
    await page.goto('/demo');
    await expect(page.getByText('Sample portfolio · fictional content')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Read the Signal House case study' })).toBeVisible();
    await expectContained(page, width);
    await expectDemoVisuals(page, `demo-${width}.png`);

    await page.getByRole('link', { name: 'Read the Signal House case study' }).click();
    await expect(page).toHaveURL(/\/demo\/projects\/signal-house\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Signal House' })).toBeVisible();
    await expectContained(page, width);
    await expectDemoVisuals(page, `case-study-${width}.png`);
  }
});

test('motion preferences and keyboard navigation preserve public content', async ({ page, browser, app }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo');
  const menu = page.getByLabel('Portfolio menu');
  await expect(menu).toBeVisible();
  await menu.focus();
  await expect(menu).toBeFocused();
  await page.keyboard.press('Enter');
  const work = page.getByRole('link', { name: 'Projects', exact: true });
  await expect(work).toBeVisible();
  await work.focus();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(work).toBeHidden();
  await page.keyboard.press('Enter');
  await work.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#work$/);

  const preference = page.getByRole('button', { name: 'Reduce motion', exact: true });
  await preference.click();
  await expect(preference).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(preference).toHaveAttribute('aria-pressed', 'true');

  const reducedContext = await browser.newContext({ baseURL: app.origin, reducedMotion: 'reduce', javaScriptEnabled: false });
  try {
    const reducedPage = await reducedContext.newPage();
    await reducedPage.goto('/demo');
    await expect(reducedPage.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await reducedPage.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
    await reducedPage.getByRole('link', { name: 'Read the Signal House case study' }).click();
    await expect(reducedPage.getByRole('heading', { level: 1, name: 'Signal House' })).toBeVisible();
  } finally {
    await reducedContext.close();
  }
});

test('a small portfolio with long identity text and no optional contact fits mobile', async ({ app, request, page }) => {
  const name = 'Hildegard Constantinopoulos Williams Arley Kingsley';
  const role = 'Independent interface designer and digital accessibility practitioner';
  const slug = 'long-fictional-identity';
  const created = await request.post(`${API}/portfolios`, {
    headers: originHeaders(app.origin), data: { name, role, slug },
  });
  expect(created.status()).toBe(201);
  const { csrfToken } = await session(request);
  const initial = await state(request);
  const oneProject = structuredClone(initial.content);
  oneProject.projects = [project()];
  expect((await update(request, app.origin, csrfToken, oneProject, initial.draftRevision)).status()).toBe(200);
  expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    expect((await page.goto(`/u/${slug}`))?.status()).toBe(200);
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(role, { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Quiet Signal', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expectContained(page, width);
  }
});

test('Classic preserves tall and wide project artwork and lays out About credentials', async ({ app, page, request }) => {
  const slug = 'classic-editorial-portfolio';
  await create(request, app.origin, slug);
  const { csrfToken } = await session(request);
  const draft = await state(request);
  const uploads = await page.evaluate(() => [[320, 640], [800, 300]].map(([width, height]) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#ede4c6';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#414938';
    context.fillRect(0, 0, width, height / 6);
    context.fillRect(0, height * 5 / 6, width, height / 6);
    return canvas.toDataURL('image/webp').split(',')[1];
  }));
  const tall = await upload(request, app.origin, csrfToken, Buffer.from(uploads[0], 'base64'));
  const wide = await upload(request, app.origin, csrfToken, Buffer.from(uploads[1], 'base64'));
  const lead = project(tall.id);
  lead.images.push({ assetId: wide.id, alt: 'Wide artwork with visible top and bottom edges' });
  const second = { ...project(wide.id), title: 'Wide feature', slug: 'wide-feature' };
  const archive = { ...project(wide.id), title: 'Archived project', slug: 'archive-project', featured: false };
  const content = {
    ...draft.content,
    projects: [lead, second, archive],
    about: 'I build clear tools for teams.\n\nMy practice bridges design and engineering.',
    capabilities: [
      { id: 'tools', label: 'Engineering', skills: ['TypeScript', 'Data visualisation'] },
      { id: 'legacy-certs', label: 'Certifications', skills: ['Fictional legacy qualification'] },
    ],
    education: [{ id: 'degree', qualification: 'Design degree', organisation: 'Fictional University', dates: '2018–2022', description: '' }],
    certifications: ['Fictional modern qualification'],
  };
  expect((await update(request, app.origin, csrfToken, content, draft.draftRevision)).status()).toBe(200);
  expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);

  for (const width of sizes) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/u/' + slug);
    const about = page.locator('#about');
    for (const heading of ['About', 'Skills', 'Education', 'Certifications']) {
      await expect(about.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
    await expect(about.getByText('2018–2022')).toBeVisible();
    await expect(about.getByText('Fictional modern qualification')).toBeVisible();
    await expect(about.getByText('Fictional legacy qualification')).toBeVisible();

    for (const selector of ['.pf-hero-project img', '.pf-work-card-large img', '.pf-work-card:nth-child(2) img', '.pf-archive-image img']) {
      const image = page.locator(selector);
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
      await expect(image).toHaveCSS('object-fit', 'contain');
    }
    if (width === 1440) {
      const cards = await page.locator('.pf-work-card').evaluateAll((elements) => elements.map((element) => element.clientWidth));
      expect(cards[1]).toBe(cards[0]);
    }
    await expectContained(page, width);
    if (process.env.FOLIOVERSE_VISUAL_DIR && (width === 390 || width === 1440)) {
      await expectDemoVisuals(page, `classic-full-profile-${width}.png`);
    }

    await page.getByRole('link', { name: 'Read the Quiet Signal case study' }).click();
    for (const [selector, expectedRatio] of [['.pf-case-hero-image img', .5], ['.pf-case-gallery img', 800 / 300]] as const) {
      const image = page.locator(selector);
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth / element.naturalHeight)).toBeCloseTo(expectedRatio);
      await expect(image).toHaveCSS('object-fit', 'contain');
    }
    await expectContained(page, width);
  }
});
