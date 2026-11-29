import { randomUUID } from 'node:crypto';
import { request as apiRequest } from '@playwright/test';
import { expect, test } from '../support/app';
import { create, greenWebp, makePrivate, publish, session, state, update, upload } from '../support/api';

test('Studio upgrades legacy certifications, saves images without links, and keeps credentials private until published', async ({ app, page, browser }) => {
  test.setTimeout(120_000);
  await create(page.request, app.origin, 'credential-studio');
  const { csrfToken } = await session(page.request);
  const initial = await state(page.request);
  const legacy = {
    ...initial.content,
    certifications: ['JavaScript (Basic)'],
    capabilities: [{ id: randomUUID(), label: 'Professional certifications', skills: ['JavaScript (Basic)', 'Cloud fundamentals'] }],
  };
  expect((await update(page.request, app.origin, csrfToken, legacy, initial.draftRevision)).status()).toBe(200);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/studio');
  await page.getByRole('navigation', { name: 'Edit portfolio' }).getByRole('button', { name: 'About', exact: true }).click();
  const editor = page.locator('.fv-certificate-editor');
  await editor.getByRole('button', { name: 'Add details to JavaScript (Basic)', exact: true }).click();
  await expect(editor.getByRole('textbox', { name: 'Certificate name', exact: true })).toHaveValue('JavaScript (Basic)');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(editor.getByRole('button', { name: 'Add details to JavaScript (Basic)', exact: true })).toBeVisible();
  await expect(editor.getByRole('textbox', { name: 'Certificate name', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await editor.getByRole('textbox', { name: 'Issuer (optional)', exact: true }).fill('HackerRank');
  await editor.getByRole('textbox', { name: 'Issue date (optional)', exact: true }).fill('June 2026');
  await editor.locator('input[type="file"]').setInputFiles({ name: 'certificate-sample.webp', mimeType: 'image/webp', buffer: greenWebp });
  await expect.poll(async () => Boolean((await state(page.request)).content.credentials?.[0].image)).toBe(true);
  let saved = await state(page.request);
  const imageId = saved.content.credentials![0].image!.assetId;
  expect(saved.content.credentials![0].verificationUrl).toBe('');
  expect(saved.content.certifications).toEqual([]);
  expect(saved.content.capabilities[0].skills).toEqual(['Cloud fundamentals']);

  await editor.getByRole('button', { name: 'Add certification', exact: true }).click();
  const second = editor.locator('.fv-editor-card').nth(1);
  await second.getByRole('textbox', { name: 'Certificate name', exact: true }).fill('SQL (Intermediate)');
  await second.getByRole('textbox', { name: 'Credential link (optional)', exact: true }).fill('https://www.hackerrank.com/certificates/fictional-example');
  await editor.getByRole('button', { name: 'Move SQL (Intermediate) up', exact: true }).click();
  await expect.poll(async () => (await state(page.request)).content.credentials?.map(({ name }) => name)).toEqual(['SQL (Intermediate)', 'JavaScript (Basic)']);
  await page.reload();
  await page.getByRole('navigation', { name: 'Edit portfolio' }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(editor.getByRole('textbox', { name: 'Certificate name', exact: true }).nth(0)).toHaveValue('SQL (Intermediate)');
  await expect(editor.getByRole('textbox', { name: 'Certificate name', exact: true }).nth(1)).toHaveValue('JavaScript (Basic)');

  const visitor = await browser.newContext({ baseURL: app.origin });
  try {
    const url = '/u/credential-studio';
    expect((await visitor.request.get(url)).status()).toBe(404);
    expect((await visitor.request.get('/media/' + imageId)).status()).toBe(404);
    saved = await state(page.request);
    expect((await publish(page.request, app.origin, csrfToken, saved)).status()).toBe(200);
    const publicPage = await visitor.newPage();
    await publicPage.goto(url);
    await expect(publicPage.locator('.fv-credential-name')).toHaveText(['SQL (Intermediate)', 'JavaScript (Basic)', 'Cloud fundamentals']);
    await expect(publicPage.getByRole('link', { name: 'View credential', exact: true })).toHaveCount(1);
    expect((await visitor.request.get('/media/' + imageId)).status()).toBe(200);
    const imageLink = publicPage.getByRole('link', { name: 'View JavaScript (Basic) certificate image', exact: true });
    await imageLink.click();
    const dialog = publicPage.getByRole('dialog', { name: 'JavaScript (Basic) certificate image', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('img')).toHaveAttribute('alt', 'Certificate image');
    await dialog.getByRole('button', { name: 'Zoom', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Zoom', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await publicPage.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(imageLink).toBeFocused();
    for (const width of [320, 390, 768]) {
      await publicPage.setViewportSize({ width, height: 900 });
      await expect.poll(() => publicPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await publicPage.goto(url + '?view=recruiter');
    await expect(publicPage.locator('.fv-credential-name')).toHaveText(['SQL (Intermediate)', 'JavaScript (Basic)', 'Cloud fundamentals']);
    await publicPage.goto(url + '/resume');
    await expect(publicPage.locator('.fv-credential-name')).toHaveText(['SQL (Intermediate)', 'JavaScript (Basic)', 'Cloud fundamentals']);
    await expect(publicPage.locator('.fv-credential-media')).toHaveCount(0);
    saved = await state(page.request);
    const hidden = { ...saved.content, sections: saved.content.sections.map((section) => section.key === 'about' ? { ...section, visible: false } : section) };
    expect((await update(page.request, app.origin, csrfToken, hidden, saved.draftRevision)).status()).toBe(200);
    // A private draft edit does not revoke the previously published image.
    expect((await visitor.request.get('/media/' + imageId)).status()).toBe(200);
    expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
    await publicPage.goto(url);
    await expect(publicPage.locator('.fv-credentials')).toHaveCount(0);
    expect((await visitor.request.get('/media/' + imageId)).status()).toBe(404);
    expect((await page.request.get('/media/' + imageId)).status()).toBe(200);
    expect((await makePrivate(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
    expect((await visitor.request.get(url)).status()).toBe(404);
    expect((await visitor.request.get(url + '/resume')).status()).toBe(404);
  } finally { await visitor.close(); }
});

test('Credential images enforce ownership, safe URLs and published visibility', async ({ app, request }) => {
  await create(request, app.origin, 'credential-boundaries');
  const { csrfToken } = await session(request);
  const other = await apiRequest.newContext({ baseURL: app.origin });
  try {
    await create(other, app.origin, 'other-credentials');
    const otherSession = await session(other);
    const foreign = await upload(other, app.origin, otherSession.csrfToken);
    const initial = await state(request);
    const credential = { id: randomUUID(), name: 'Example certification', verificationUrl: '' };
    const withImage = { ...initial.content, credentials: [{ ...credential, image: { assetId: foreign.id, alt: 'Other portfolio image' } }] };
    expect((await update(request, app.origin, csrfToken, withImage, initial.draftRevision)).status()).toBe(422);
    for (const verificationUrl of ['javascript:alert(1)', 'data:text/html,hello', 'https://user:password@example.com']) {
      expect((await update(request, app.origin, csrfToken, { ...initial.content, credentials: [{ ...credential, verificationUrl }] }, initial.draftRevision)).status()).toBe(422);
    }
    expect((await update(request, app.origin, csrfToken, { ...initial.content, credentials: [credential, credential] }, initial.draftRevision)).status()).toBe(422);
    expect((await update(request, app.origin, csrfToken, { ...initial.content, credentials: [credential] }, initial.draftRevision)).status()).toBe(200);
    const ownImage = await upload(request, app.origin, csrfToken);
    let saved = await state(request);
    const withOwnImage = {
      ...saved.content,
      credentials: [{ ...credential, issuer: 'Example issuer', image: { assetId: ownImage.id, alt: 'Example credential scan' } }],
      certifications: ['Legacy certificate'],
      capabilities: [{ id: randomUUID(), label: 'Credentials', skills: ['Legacy certificate'] }],
    };
    expect((await update(request, app.origin, csrfToken, withOwnImage, saved.draftRevision)).status()).toBe(200);
    const visitor = await apiRequest.newContext({ baseURL: app.origin });
    try {
      const url = '/u/credential-boundaries';
      expect((await visitor.get(url)).status()).toBe(404);
      expect((await visitor.get('/media/' + ownImage.id)).status()).toBe(404);
      expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
      for (const path of [url, url + '?view=recruiter', url + '/resume']) {
        const response = await visitor.get(path);
        expect(response.status()).toBe(200);
        const html = await response.text();
        expect(html).toContain('Example certification');
        expect(html).toContain('Example issuer');
        expect(html.match(/<strong>Legacy certificate<\/strong>/g)).toHaveLength(1);
        expect(html).not.toContain('class="fv-credential-link"');
      }
      expect((await visitor.get('/media/' + ownImage.id)).status()).toBe(200);
      saved = await state(request);
      const hidden = { ...saved.content, sections: saved.content.sections.map((section) => section.key === 'about' ? { ...section, visible: false } : section) };
      expect((await update(request, app.origin, csrfToken, hidden, saved.draftRevision)).status()).toBe(200);
      expect((await visitor.get('/media/' + ownImage.id)).status()).toBe(200);
      expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
      expect(await (await visitor.get(url)).text()).not.toContain('Example certification');
      expect((await visitor.get('/media/' + ownImage.id)).status()).toBe(404);
      expect((await request.get('/media/' + ownImage.id)).status()).toBe(200);
      expect((await makePrivate(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
      expect((await visitor.get(url)).status()).toBe(404);
      expect((await visitor.get(url + '/resume')).status()).toBe(404);
    } finally { await visitor.dispose(); }
  } finally { await other.dispose(); }
});
