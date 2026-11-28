import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { create, project, publish, session, state, update, upload } from '../support/api';
import { expect, test } from '../support/app';

const name = 'Alexandra Montgomery-Wellington Constantinopoulos de la Vega';
const title = 'Advanced AI Process Automation and Document Review Quality Assurance for Enterprise Workflows';
const job = 'Senior Pharmaceutical Documentation and Quality Assurance Automation Engineer';
const organisation = 'International Research Informatics and Manufacturing Quality Assurance Centre';
const dates = 'September 2022 – Present · Part-time, remote collaboration';
const linkedin = 'https://www.linkedin.com/in/fictional-portfolio-test/';
const github = 'https://github.com/fictional-portfolio-test';
const reference = 'https://example.test/reference';
const live = 'https://example.test/live-demo';
const viewportWidths = [320, 390, 610, 768, 820, 1024, 1440];

async function expectReadable(page: Page, selector: string, text: string) {
  const element = page.locator(selector).getByText(text, { exact: true }).first();
  await expect(element).toBeVisible();
  const geometry = await element.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const bounds = node.getBoundingClientRect();
    const edges = [...range.getClientRects()].map(({ left, right }) => ({ left, right }));
    return {
      clipped: edges.some(({ left, right }) => left < bounds.left - 2 || right > bounds.right + 2
        || left < -1 || right > document.documentElement.clientWidth + 1),
      ellipsis: getComputedStyle(node).textOverflow === 'ellipsis',
    };
  });
  expect(geometry).toEqual({ clipped: false, ellipsis: false });
}

async function checkPresentation(page: Page, url: string, view: 'classic' | 'immersive' | 'recruiter') {
  const brand = { classic: '.pf-identity', immersive: '.im-wordmark', recruiter: '.rv-brand' }[view];
  const projects = { classic: '.pf-work', immersive: '.im-exhibition', recruiter: '.rv-projects' }[view];
  for (const width of viewportWidths) {
    await page.setViewportSize({ width, height: 900 });
    if (width === viewportWidths[0]) expect((await page.goto(url))?.status()).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    await expectReadable(page, brand, name);
    if (view !== 'classic') {
      const heading = page.getByRole('heading', { name, level: 1 });
      const surnameLines = await heading.evaluate((node) => {
        const surname = 'Constantinopoulos';
        const position = node.textContent!.indexOf(surname);
        const range = document.createRange();
        range.setStart(node.firstChild!, position);
        range.setEnd(node.firstChild!, position + surname.length);
        return range.getClientRects().length;
      });
      expect(surnameLines, `${view} surname at ${width}px`).toBe(1);
    }
    await expectReadable(page, projects, title);
    await expectReadable(page, '.pf-experience-heading', job);
    await expectReadable(page, '.pf-experience-heading', organisation);
    await expectReadable(page, '.pf-experience-heading', dates);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const social = page.getByRole('navigation', { name: 'Social links', exact: true });
    for (const [label, href] of [['LinkedIn', linkedin], ['GitHub', github]]) {
      const link = social.getByRole('link', { name: label, exact: true });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('rel', /noopener/);
      await expect(link.locator('svg')).toBeVisible();
    }
    const directory = process.env.FOLIOVERSE_VISUAL_DIR;
    if (directory && (width === 390 || width === 1440)) {
      await mkdir(directory, { recursive: true });
      for (const image of await page.locator('main img').all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate((image: HTMLImageElement) => image.decode());
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: join(directory, `long-content-${view}-${width}.png`), fullPage: true, animations: 'disabled' });
    }
  }
}

test('Studio social and project links publish safely and full text fits both themes and Recruiter View', async ({ app, page, browser }) => {
  test.setTimeout(120_000);
  const slug = 'long-content-with-links';
  const url = '/u/' + slug;
  await create(page.request, app.origin, slug);
  const { csrfToken } = await session(page.request);
  const draft = await state(page.request);
  const art = await upload(page.request, app.origin, csrfToken, await readFile(new URL('../../public/demo/field.webp', import.meta.url)));
  const work = { ...project(art.id), title };
  const content = {
    ...draft.content,
    identity: { ...draft.content.identity, name,
      positioning: 'Turning complex data and documentation into practical tools',
      introduction: 'I design dependable tools that help teams make sense of complex data and documentation.' },
    experiences: [{ id: 'long-experience', organisation, role: job, dates,
      contributions: ['Built useful prototypes for teams working with complex records.'] }],
    projects: [work],
  };
  expect((await update(page.request, app.origin, csrfToken, content, draft.draftRevision)).status()).toBe(200);
  await page.goto('/studio');
  const publishButton = page.getByRole('button', { name: 'Review & publish' });
  await expect(publishButton).toBeEnabled();
  await page.getByRole('button', { name: 'Social links', exact: true }).click();
  await page.getByRole('button', { name: 'Add LinkedIn' }).click();
  await page.getByRole('textbox', { name: 'Link URL' }).first().fill(linkedin);
  await page.getByRole('button', { name: 'Add GitHub' }).click();
  await page.getByRole('textbox', { name: 'Link URL' }).nth(1).fill(github);
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await page.getByRole('textbox', { name: 'GitHub repository / Source code URL' }).fill(reference);
  await page.getByRole('textbox', { name: 'Live website / Demo URL' }).fill(live);
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(publishButton).toBeEnabled();

  await page.setViewportSize({ width: 1280, height: 900 });
  const embedded = page.locator('.fv-preview-view');
  const selectPreview = page.getByLabel('Preview presentation');
  for (const theme of ['classic', 'immersive', 'recruiter']) {
    await selectPreview.selectOption(theme);
    await expectReadable(page, '.fv-preview-view .pf-experience-heading', job);
    await expect.poll(() => embedded.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
  }

  const visitorContext = await browser.newContext({ baseURL: app.origin, reducedMotion: 'reduce' });
  try {
    const visitor = await visitorContext.newPage();
    expect((await visitor.goto(url))?.status()).toBe(404);
    expect((await visitorContext.request.get('/studio/preview')).status()).toBe(404);
    await publishButton.click();
  await page.getByRole('button', { name: 'Confirm publish', exact: true }).click();
    await expect(page.getByRole('link', { name: 'View public portfolio' })).toBeVisible();

    await checkPresentation(visitor, url, 'classic');
    const caseUrl = url + '/projects/' + work.slug;
    for (const theme of ['classic', 'immersive', 'recruiter'] as const) {
      if (theme === 'immersive') {
        const saved = await state(page.request);
        const immersive = { ...saved.content, presentation: { theme, palette: 'ion', motion: 'off', projects: 'exhibition', defaultMode: 'theme' } } as const;
        expect((await update(page.request, app.origin, csrfToken, immersive, saved.draftRevision)).status()).toBe(200);
        expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
        await checkPresentation(visitor, url, theme);
      }
      const suffix = theme === 'recruiter' ? '?view=recruiter' : '';
      if (theme === 'recruiter') await checkPresentation(visitor, url + suffix, theme);
      const card = visitor.locator('main').getByRole('link', { name: 'Live demo', exact: true });
      await expect(card).toHaveAttribute('href', live);
      await expect(visitor.locator('main').getByRole('link', { name: 'Project / Source link', exact: true })).toHaveAttribute('href', reference);
      const initialColor = await card.evaluate((node) => getComputedStyle(node).backgroundColor);
      await card.hover();
      await expect.poll(() => card.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(initialColor);
      if (theme === 'recruiter') {
        await visitorContext.route(linkedin, (route) => route.fulfill({ body: 'Fictional LinkedIn destination' }));
        const [popup] = await Promise.all([visitor.waitForEvent('popup'), visitor.getByRole('navigation', { name: 'Social links' }).getByRole('link', { name: 'LinkedIn' }).click()]);
        await expect(popup.getByText('Fictional LinkedIn destination')).toBeVisible();
        await popup.close();
      }
      for (const width of [320, 1024]) {
        await visitor.setViewportSize({ width, height: 900 });
        expect((await visitor.goto(caseUrl + suffix))?.status()).toBe(200);
        await expectReadable(visitor, 'main .pf-case-heading', title);
        await expect(visitor.locator('.pf-case-hero-image img')).toHaveCSS('object-fit', 'contain');
        await expect(visitor.getByRole('link', { name: 'Project / Source link', exact: true })).toHaveAttribute('href', reference);
        await expect(visitor.getByRole('link', { name: 'Live demo', exact: true })).toHaveAttribute('href', live);
        await expect.poll(() => visitor.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
    }

    const saved = await state(page.request);
    const hidden = { ...saved.content, sections: saved.content.sections.map((section) => section.key === 'contact' ? { ...section, visible: false } : section) };
    expect((await update(page.request, app.origin, csrfToken, hidden, saved.draftRevision)).status()).toBe(200);
    expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
    for (const path of [url, url + '?view=recruiter', url + '/resume']) {
      const source = await (await visitorContext.request.get(path)).text();
      expect(source).not.toContain(linkedin);
      expect(source).not.toContain(github);
    }
    expect((await state(page.request)).content.contact.links).toHaveLength(2);
  } finally {
    await visitorContext.close();
  }
});
