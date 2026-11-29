import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '../support/app';
import { create, makePrivate, project, publish, session, state, update, upload } from '../support/api';
import { defaultPresentation } from '../../src/shared/schema';
import { signatureThemeKeys } from '../../src/shared/signature';

test('All ten signature themes preserve published content order, privacy, case study links and narrow layouts', async ({ app, page, browser }) => {
  test.setTimeout(240_000);
  await create(page.request, app.origin, 'signature-profile');
  const { csrfToken } = await session(page.request);
  const art = await upload(page.request, app.origin, csrfToken);
  const visitor = await browser.newContext({ baseURL: app.origin, reducedMotion: 'reduce' });
  try {
    const view = await visitor.newPage();
    const errors: string[] = [];
    view.on('pageerror', (error) => errors.push(error.message));
    const lead = { ...project(art.id), title: 'First project in the saved order', slug: 'first-project', featured: false };
    const next = { ...project(), title: 'Featured project stays second', slug: 'second-project', featured: true };
    for (const theme of signatureThemeKeys) {
      const current = await state(page.request);
      const content = { ...current.content,
        identity: { ...current.content.identity, name: 'Alexandra Montgomery-Wellington Constantinopoulos de la Vega', positioning: 'Making complex systems useful.', introduction: 'I build dependable tools for teams working with difficult information.' },
        presentation: { ...defaultPresentation, theme, custom: { accent: '#97743f', font: 'default' as const, density: 'comfortable' as const } },
        projects: [lead, next],
        experiences: [{ id: 'role-1', organisation: 'Research and Quality Centre', role: 'Software Engineer', dates: '2024–present', contributions: ['Built a document review tool.'] }],
        contact: { email: 'hidden@example.test', showEmail: false, links: [] },
        certifications: ['Legacy certificate'],
        credentials: [{ id: 'certificate-1', name: 'JavaScript (Basic)', issuer: 'HackerRank', image: { assetId: art.id, alt: 'Illustrative certificate image' } }],
        sections: [{ key: 'experience' as const, visible: true }, { key: 'work' as const, visible: true }, { key: 'about' as const, visible: true }, { key: 'contact' as const, visible: false }],
      };
      expect((await update(page.request, app.origin, csrfToken, content, current.draftRevision)).status()).toBe(200);
      expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
      expect((await view.goto('/u/signature-profile?view=classic'))?.status()).toBe(200);
      await expect(view.locator('.sig-theme')).toHaveAttribute('data-signature-theme', theme);
      await expect(view.locator('.sig-project h3')).toHaveText([lead.title, next.title]);
      expect(await view.locator('.sig-section').evaluateAll((nodes) => nodes.map((node) => node.id))).toEqual(['signature-experience', 'signature-work', 'signature-about']);
      await expect(view.getByText('hidden@example.test', { exact: true })).toHaveCount(0);
      await expect(view.locator('#signature-contact')).toHaveCount(0);
      await expect(view.getByRole('article', { name: 'JavaScript (Basic)', exact: true })).toHaveCount(1);
      await expect(view.getByRole('article', { name: 'Legacy certificate', exact: true })).toHaveCount(1);
      expect(await view.locator('.sig-theme').evaluate((node) => getComputedStyle(node).getPropertyValue('--signature-user-accent').trim())).toBe('#97743f');
      for (const width of [320, 390, 768, 1440]) {
        await view.setViewportSize({ width, height: 900 });
        await expect.poll(() => view.evaluate(() => document.documentElement.scrollWidth), `${theme} at ${width}px`).toBeLessThanOrEqual(width);
        const title = view.getByRole('heading', { level: 1 });
        await expect(title).toHaveText(content.identity.name);
        const fits = await title.evaluate((node) => node.scrollWidth <= node.clientWidth + 1);
        expect(fits, `${theme} name at ${width}px`).toBe(true);
      }
      await view.getByRole('link', { name: 'Read case study: ' + lead.title, exact: true }).click();
      await expect(view.locator('.sig-case')).toHaveAttribute('data-signature-theme', theme);
      await expect(view.getByRole('heading', { level: 1 })).toHaveText(lead.title);
      await view.getByRole('link', { name: 'Back to portfolio', exact: true }).click();
      await view.getByRole('link', { name: 'Recruiter view', exact: true }).click();
      await expect(view.locator('.im-recruiter')).toBeVisible();
      await expect(view.getByText('JavaScript (Basic)', { exact: true }).first()).toBeVisible();
    }
    expect(errors).toEqual([]);
    const current = await state(page.request);
    expect((await makePrivate(page.request, app.origin, csrfToken, current)).status()).toBe(200);
    for (const path of ['/u/signature-profile', '/u/signature-profile/projects/first-project', '/u/signature-profile/resume', '/media/' + art.id]) {
      expect((await visitor.request.get(path)).status()).toBe(404);
    }
  } finally { await visitor.close(); }
});

test('Signature demos, motion preferences and gallery links work with real assets and without JavaScript', async ({ app, page, browser }) => {
  test.setTimeout(180_000);
  const visualDirectory = process.env.FOLIOVERSE_SIGNATURE_VISUAL_DIR;
  if (visualDirectory) await mkdir(visualDirectory, { recursive: true });
  await page.goto('/themes');
  await expect(page.locator('.collection-grid article')).toHaveCount(10);
  for (const theme of signatureThemeKeys) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    expect((await page.goto('/demo/themes/' + theme))?.status()).toBe(200);
    await expect(page.locator('.sig-theme')).toHaveAttribute('data-signature-theme', theme);
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.locator('.sig-hero img:visible').evaluateAll((images) => images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    if (visualDirectory) await page.screenshot({ path: join(visualDirectory, theme + '-desktop.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    if (visualDirectory) await page.screenshot({ path: join(visualDirectory, theme + '-mobile.png'), animations: 'disabled' });
    await page.getByRole('button', { name: 'Reduce motion', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', '');
    await page.getByRole('button', { name: 'Reduce motion', exact: true }).click();
    const caseLink = page.locator('.sig-project-copy h3 a').first();
    await caseLink.click();
    await expect(page.locator('.sig-case')).toHaveAttribute('data-signature-theme', theme);
    await page.getByRole('link', { name: 'Back to portfolio', exact: true }).click();
    await page.getByRole('link', { name: 'View portfolio resume', exact: true }).click();
    await expect(page.locator('.pf-resume')).toBeVisible();
  }
  const noScript = await browser.newContext({ baseURL: app.origin, javaScriptEnabled: false });
  try {
    const view = await noScript.newPage();
    await view.goto('/demo/themes/noir');
    await expect(view.getByRole('heading', { name: 'Mira Vale', level: 1 })).toBeVisible();
    await expect(view.locator('.sig-project-copy h3 a')).toHaveCount(3);
    await view.locator('.sig-project-copy h3 a').first().click();
    await expect(view.getByRole('heading', { name: 'Signal House', level: 1 })).toBeVisible();
  } finally { await noScript.close(); }
});

test('Studio selects a signature theme, keeps content through Undo and persists the preview', async ({ app, page }) => {
  await create(page.request, app.origin, 'signature-studio');
  const { csrfToken } = await session(page.request);
  const current = await state(page.request);
  expect((await update(page.request, app.origin, csrfToken, { ...current.content, projects: [project()] }, current.draftRevision)).status()).toBe(200);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/studio');
  await page.getByRole('navigation', { name: 'Edit portfolio' }).getByRole('button', { name: 'Layout', exact: true }).click();
  await expect(page.locator('.fv-signature-choice')).toHaveCount(10);
  await page.getByRole('button', { name: /Night Console Developers/ }).click();
  await expect(page.locator('.fv-preview-view .sig-theme')).toHaveAttribute('data-signature-theme', 'noir');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('.fv-preview-view .sig-theme')).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect.poll(async () => (await state(page.request)).content.presentation?.theme).toBe('noir');
  await page.getByRole('button', { name: 'Mobile', exact: true }).click();
  await expect.poll(() => page.locator('.fv-preview-view').evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.reload();
  await expect(page.locator('.fv-preview-view .sig-theme')).toHaveAttribute('data-signature-theme', 'noir');
  expect((await state(page.request)).content.projects[0].title).toBe('Quiet Signal');
});
