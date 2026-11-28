import { create, expectNoStore, project, publish, session, state, update, upload } from '../support/api';
import { expect, test } from '../support/app';

test('the exhibition, workflow, skill matches and public views work at normal zoom', async ({ page }) => {
  await page.goto('/demo/immersive/');
  await expect(page.locator('.im-shell')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mira Vale', level: 1 })).toBeVisible();
  await expect(page.locator('.im-project')).toHaveCount(3);
  await expect(page.locator('.im-project img')).toHaveCount(3);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole('heading', { name: 'Mira Vale', level: 1 })).toBeVisible();
  }
  const skills = page.getByRole('button', { name: 'Design systems', exact: true });
  await skills.focus();
  await page.keyboard.press('Enter');
  await expect(skills).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-project][data-im-match]')).toHaveCount(1);
  await expect(page.getByRole('list', { name: 'Matching projects' }).getByRole('link', { name: 'Signal House' }))
    .toHaveAttribute('href', '#im-project-signal-house');
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(skills).toBeFocused();

  const workflow = page.getByRole('region', { name: 'Conceptual workflow' }).first();
  await workflow.getByText('Decision points', { exact: false }).first().focus();
  await page.keyboard.press('Enter');
  await expect(workflow.getByText(/pair plain-language names/i)).toBeVisible();
  await page.getByRole('link', { name: 'Read case study: Signal House' }).click();
  await expect(page.locator('.im-case')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Architecture and design decisions' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to portfolio' }).click();
  await page.getByRole('navigation', { name: 'Portfolio presentation' }).getByRole('link', { name: 'Recruiter View', exact: true }).click();
  await expect(page.locator('.im-recruiter')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experience', level: 2 })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  const publicOptions = page.getByRole('navigation', { name: 'Portfolio presentation' });
  await expect(publicOptions.getByRole('link')).toHaveCount(2);
  await publicOptions.getByRole('link', { name: 'Portfolio', exact: true }).click();
  await expect(page.locator('.im-shell')).toBeVisible();
  await page.goto('/demo/');
  await expect(page.locator('.pf-site')).toBeVisible();
  await expect(publicOptions.getByRole('link')).toHaveCount(2);
});

test('WebGL failure, disabled JavaScript and reduced motion preserve the portfolio', async ({ browser, app }) => {
  const fallback = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    await fallback.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 });
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof original>) {
        if (args[0] === 'webgl') {
          document.documentElement.dataset.attemptedWebgl = 'true';
          return null;
        }
        return Reflect.apply(original, this, args);
      } as typeof original;
    });
    const page = await fallback.newPage();
    await page.goto(app.origin + '/demo/immersive/');
    await expect(page.locator('html')).toHaveAttribute('data-attempted-webgl', 'true');
    await expect(page.locator('[data-im-visual]')).toHaveAttribute('data-webgl', 'fallback');
    await expect(page.locator('.im-orbit-fallback')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore the work' })).toBeVisible();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.im-shell')).not.toHaveAttribute('data-im-enhanced', '');
    await expect(page.locator('[data-im-visual]')).not.toHaveAttribute('data-im-rendered', '');
    await expect(page.getByRole('button', { name: 'Design systems', exact: true })).toBeVisible();
  } finally {
    await fallback.close();
  }
  const withoutScripts = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await withoutScripts.newPage();
    await page.goto(app.origin + '/demo/immersive/');
    await expect(page.locator('.im-orbit-fallback')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Project exhibition' })).toBeVisible();
    await expect(page.locator('[data-im-skill-static]').filter({ hasText: 'Design systems' })).toBeVisible();
    await page.getByRole('navigation', { name: 'Portfolio presentation' }).getByRole('link', { name: 'Recruiter View', exact: true }).click();
    await expect(page.locator('.im-recruiter')).toBeVisible();
  } finally {
    await withoutScripts.close();
  }
});

test('existing drafts opt in from Studio without replacing media or exposing private data', async ({ page, request, app }) => {
  const slug = 'immersive-compatibility';
  await create(page.request, app.origin, slug);
  const { csrfToken } = await session(page.request);
  const previous = await state(page.request);
  const visual = await upload(page.request, app.origin, csrfToken);
  const existing = structuredClone(previous.content);
  existing.presentation = { theme: 'classic', defaultMode: 'recruiter', palette: 'ion', motion: 'full', projects: 'exhibition' };
  existing.identity.avatar = { assetId: visual.id, alt: 'Fictional portrait placeholder' };
  existing.projects = [project(visual.id)];
  existing.capabilities = [{ id: 'tools', label: 'Tools', skills: ['TypeScript'] }];
  existing.certifications = ['Fictional professional credential'];
  existing.education = [{ id: 'school', organisation: 'Fictional Design Institute', qualification: 'Interaction Design', dates: '2023', description: '' }];
  existing.contact.email = 'private@example.test';
  existing.contact.showEmail = false;
  expect((await update(page.request, app.origin, csrfToken, existing, previous.draftRevision)).status()).toBe(200);

  await page.goto('/studio');
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  const theme = page.getByRole('combobox', { name: 'Portfolio theme', exact: true });
  await expect(theme).toHaveValue('classic');
  await theme.selectOption('immersive');
  await page.getByRole('combobox', { name: 'Immersive accent palette', exact: true }).selectOption('ultraviolet');
  await page.getByRole('combobox', { name: 'Animation intensity', exact: true }).selectOption('off');
  await page.getByRole('combobox', { name: 'Project presentation', exact: true }).selectOption('gallery');
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await page.getByRole('button', { name: 'Add workflow stage' }).click();
  await page.getByRole('textbox', { name: 'Stage 1 title' }).fill('Mark the route');
  await page.getByRole('textbox', { name: 'Stage 1 description' }).fill('Use the same names on the map and signs.');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.fv-preview-view .im-shell')).toBeVisible();
  const previewMode = page.getByRole('combobox', { name: 'Preview presentation', exact: true });
  await previewMode.selectOption('recruiter');
  await expect(page.locator('.fv-preview-view .im-recruiter')).toBeVisible();
  await previewMode.selectOption('immersive');
  await expect(page.locator('.fv-preview-view .im-shell')).toHaveAttribute('data-palette', 'ultraviolet');
  await expect(page.locator('.fv-preview-view .im-exhibition')).toHaveAttribute('data-project-layout', 'gallery');
  await expect.poll(async () => (await state(page.request)).content.projects[0].workflow?.[0].title).toBe('Mark the route');
  await expect(page.locator('.fv-preview-view').getByText('Use the same names on the map and signs.', { exact: true })).toBeVisible();

  const protectedPreview = await request.get('/studio/preview?view=immersive');
  expect(protectedPreview.status()).toBe(404);
  expectNoStore(protectedPreview);
  expect((await request.get('/media/' + visual.id)).status()).toBe(404);
  expect((await request.get('/u/' + slug + '?view=immersive')).status()).toBe(404);
  const saved = await state(page.request);
  expect(saved.assets.map(({ id }) => id)).toEqual([visual.id]);
  expect(saved.content.identity.avatar?.assetId).toBe(visual.id);
  expect((await publish(page.request, app.origin, csrfToken, saved)).status()).toBe(200);
  const ownerClassic = await page.request.get('/studio/preview?view=classic');
  expect(await ownerClassic.text()).toContain('pf-site');
  const publicly = await request.get('/u/' + slug);
  expect(await publicly.text()).toContain('im-shell');
  const caseStudy = await request.get('/u/' + slug + '/projects/quiet-signal?view=classic');
  expect(await caseStudy.text()).toContain('pf-case im-case');
  for (const view of ['classic', 'immersive', 'recruiter']) {
    const response = await request.get('/u/' + slug + '?view=' + view);
    expect(response.status()).toBe(200);
    expectNoStore(response);
    const html = await response.text();
    expect(html).toContain('Quiet Signal');
    expect(html).toContain(view === 'recruiter' ? 'im-recruiter' : 'im-shell');
    expect(html).not.toContain('class="pf-site"');
    expect(html).not.toContain('private@example.test');
  }
});

test('a theme change replaces a temporary preview and stays saved through reload and publication', async ({ page, request, app }) => {
  const slug = 'saved-portfolio-theme';
  const publicPath = '/u/' + slug;
  await create(page.request, app.origin, slug);
  const { csrfToken } = await session(page.request);
  expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
  expect(await (await request.get(publicPath)).text()).toContain('class="pf-site"');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/studio');
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  const theme = page.getByRole('combobox', { name: 'Portfolio theme', exact: true });
  const preview = page.getByRole('combobox', { name: 'Preview presentation', exact: true });
  await preview.selectOption('classic');
  await theme.selectOption('immersive');
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect.poll(async () => (await state(page.request)).content.presentation?.theme).toBe('immersive');
  await expect(page.locator('.fv-preview-view .im-shell')).toBeVisible();
  await expect(preview).toHaveValue('');
  await expect(page.getByText('Draft saved. Publish changes to update your public portfolio.')).toBeVisible();
  expect(await (await request.get(publicPath)).text()).toContain('class="pf-site"');

  await page.reload();
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await expect(theme).toHaveValue('immersive');
  await expect(page.locator('.fv-preview-view .im-shell')).toBeVisible();
  await page.getByRole('button', { name: 'Review & publish' }).click();
  await page.getByRole('button', { name: 'Confirm publish', exact: true }).click();
  await expect(page.getByText('Your portfolio is published.')).toBeVisible();
  expect(await (await request.get(publicPath)).text()).toContain('class="im-shell"');

  await page.goto('/studio/preview?view=classic');
  await expect(page.locator('.pf-site')).toBeVisible();
  await expect(page.getByText(/Preview only/)).toBeVisible();
  await page.getByRole('link', { name: 'View saved theme', exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/preview$/);
  await expect(page.locator('.im-shell')).toBeVisible();

  await page.goto('/studio');
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await preview.selectOption('classic');
  expect((await state(page.request)).content.presentation?.theme).toBe('immersive');
  await page.getByRole('button', { name: 'Use this as my portfolio theme', exact: true }).click();
  await expect(theme).toHaveValue('classic');
  await expect(preview).toHaveValue('');
  await expect.poll(async () => (await state(page.request)).content.presentation?.theme).toBe('classic');
  await expect(page.locator('.fv-preview-view .pf-site')).toBeVisible();
  await page.getByRole('button', { name: 'Review & publish' }).click();
  await page.getByRole('button', { name: 'Confirm publish', exact: true }).click();
  await expect(page.getByText('Your portfolio is published.')).toBeVisible();
  expect(await (await request.get(publicPath)).text()).toContain('class="pf-site"');
});
