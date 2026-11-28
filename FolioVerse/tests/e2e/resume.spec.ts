import { create, expectNoStore, makePrivate, originHeaders, OWNER, publish, session, state, update } from '../support/api';
import { expect, test } from '../support/app';
import { request as httpRequest } from 'node:http';

// An early 413 can close the upload while the client is still sending bytes.
// Assert the actual HTTP response status, not successful consumption of its body.
function oversizedUploadStatus(url: string, headers: Record<string, string>, cookie: string) {
  return new Promise<number>((resolve, reject) => {
    const payload = Buffer.alloc(1024 * 1024 + 1);
    const req = httpRequest(url, { method: 'POST', headers: { ...headers, Cookie: cookie, 'Content-Length': String(payload.length), 'Accept-Encoding': 'identity', Connection: 'close' } }, (res) => {
      const status = res.statusCode;
      res.on('error', () => { /* A rejected upload may close after the response headers. */ });
      res.resume();
      if (status === undefined) reject(new Error('Missing HTTP response status'));
      else resolve(status);
    });
    req.on('error', reject);
    req.setTimeout(10000, () => req.destroy(new Error('Oversized upload timed out')));
    req.end(payload);
  });
}

function pdf(label: string) {
  const stream = 'BT /F1 12 Tf 35 110 Td (' + label + ') Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 160] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let header = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = header.length;
    header += index + 1 + ' 0 obj\n' + object + '\nendobj\n';
    return offset;
  });
  const xref = header.length;
  return Buffer.from(header + 'xref\n0 6\n0000000000 65535 f \n' +
    offsets.map((offset) => String(offset).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n' + xref + '\n%%EOF\n');
}

test('Resume is in the top navigation across views and opens the two options', async ({ page }) => {
  for (const path of ['/demo/immersive/', '/demo/recruiter/', '/demo/']) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const menu = page.getByLabel('Portfolio menu');
      if (await menu.isVisible()) await menu.click();
      const navigation = page.getByRole('navigation', { name: /^(Portfolio|Mobile portfolio|Portfolio sections)$/ });
      const links = navigation.getByRole('link');
      await expect.poll(async () => (await links.allTextContents()).slice(0, 4).map((item) => item.trim()))
        .toEqual(['Home', 'About', 'Resume', 'Projects']);
      await navigation.getByRole('link', { name: 'Resume', exact: true }).click();
      await expect(page).toHaveURL(/#resume$/);
      const resume = page.getByRole('region', { name: 'Resume' });
      await expect(resume.getByRole('heading', { name: 'Portfolio resume' })).toBeVisible();
      await expect(resume.getByRole('heading', { name: 'Uploaded resume' })).toBeVisible();
      await expect(resume.getByRole('link', { name: 'View portfolio resume' })).toHaveAttribute('href', '/demo/resume');
      await expect(resume.getByRole('link', { name: 'Download uploaded PDF' })).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test('an owner can upload a private PDF, publish it deliberately, and replace it safely', async ({ page, request, browser, app }) => {
  await create(page.request, app.origin, 'resume-options');
  const { csrfToken } = await session(page.request);
  const headers = { ...originHeaders(app.origin, csrfToken), 'Content-Type': 'application/pdf' };
  const uploadPath = OWNER + '/resume';
  expect((await request.post(uploadPath, { headers, data: pdf('Anonymous') })).status()).toBe(401);
  expect((await page.request.post(uploadPath, { headers: { ...headers, Origin: 'https://example.test' }, data: pdf('Wrong origin') })).status()).toBe(403);
  expect((await page.request.post(uploadPath, { headers, data: Buffer.from('<html>Not a PDF</html>') })).status()).toBe(422);
  const cookie = (await page.context().cookies(app.origin)).map(({ name, value }) => `${name}=${value}`).join('; ');
  expect(await oversizedUploadStatus(app.origin + uploadPath, headers, cookie)).toBe(413);
  expect((await state(page.request)).content.resumePdf).toBeUndefined();

  await page.goto('/studio');
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  const first = pdf('First resume');
  await page.getByLabel('Upload résumé PDF').setInputFiles({ name: 'resume.pdf', mimeType: 'application/pdf', buffer: first });
  await expect(page.getByRole('checkbox', { name: 'Include this PDF when I publish' })).not.toBeChecked();
  await expect.poll(async () => (await state(page.request)).content.resumePdf?.share).toBe(false);
  const initial = await state(page.request);
  const oldId = initial.content.resumePdf!.id;
  const oldPath = '/media/resume/' + oldId;
  expect((await request.get(oldPath)).status()).toBe(404);
  const ownerFile = await page.request.get(oldPath);
  expect(await ownerFile.body()).toEqual(first);
  expectNoStore(ownerFile);
  expect(ownerFile.headers()['content-disposition']).toContain('attachment');
  expect(ownerFile.headers()['x-content-type-options']).toBe('nosniff');
  const ownerPreview = await page.request.get('/studio/preview?view=immersive');
  expect((await ownerPreview.text()).includes(oldPath)).toBe(true);

  const other = await browser.newContext({ baseURL: app.origin });
  try {
    await create(other.request, app.origin, 'different-resume-owner');
    expect((await other.request.get(oldPath)).status()).toBe(404);
    const foreign = await state(other.request);
    const { csrfToken: otherCsrf } = await session(other.request);
    const content = { ...foreign.content, resumePdf: { id: oldId, share: true } };
    expect((await update(other.request, app.origin, otherCsrf, content, foreign.draftRevision)).status()).toBe(422);
  } finally {
    await other.close();
  }

  const profile = '/u/resume-options';
  expect((await publish(page.request, app.origin, csrfToken, initial)).status()).toBe(200);
  expect((await request.get(oldPath)).status()).toBe(404);
  expect(await (await request.get(profile)).text()).not.toContain(oldPath);

  await page.getByRole('checkbox', { name: 'Include this PDF when I publish' }).check();
  await expect.poll(async () => (await state(page.request)).content.resumePdf?.share).toBe(true);
  expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
  expect(await (await request.get(oldPath)).body()).toEqual(first);
  const head = await request.head(oldPath);
  expect(head.status()).toBe(200);
  expect(head.headers()['content-type']).toBe('application/pdf');
  expectNoStore(head);

  const second = pdf('Replacement resume');
  await page.getByLabel('Replace résumé PDF').setInputFiles({ name: 'updated.pdf', mimeType: 'application/pdf', buffer: second });
  await expect.poll(async () => (await state(page.request)).content.resumePdf?.id).not.toBe(oldId);
  const replacement = await state(page.request);
  const newPath = '/media/resume/' + replacement.content.resumePdf!.id;
  expect(replacement.content.resumePdf?.share).toBe(false);
  expect((await request.get(newPath)).status()).toBe(404);
  expect(await (await request.get(oldPath)).body()).toEqual(first);
  expect((await makePrivate(page.request, app.origin, csrfToken, replacement)).status()).toBe(200);
  expect((await request.get(oldPath)).status()).toBe(404);
  expect(await (await page.request.get(newPath)).body()).toEqual(second);
});

test('recruiter layout and résumé fit long professional text on screen and on A4', async ({ page, request, app }) => {
  await create(page.request, app.origin, 'professional-resume-layout');
  const { csrfToken } = await session(page.request);
  const draft = await state(page.request);
  const name = 'Fictional Candidate With a Long Professional Name';
  const role = 'Software and product engineer with a long title that needs to wrap';
  const content = {
    ...draft.content,
    identity: {
      ...draft.content.identity, name, role,
      introduction: 'Builds dependable software across design and engineering teams.',
    },
    experiences: [{
      id: 'professional-experience', organisation: 'Fictional Design and Technology Studio',
      role: 'Project engineer', dates: 'June 2022 – Present',
      contributions: ['Designed customer-facing workflows.', 'Helped coordinate testing and release documentation.'],
    }],
    capabilities: [{ id: 'core-skills', label: 'Engineering tools', skills: ['TypeScript', 'SQL'] }],
    certifications: ['Fictional practitioner qualification'],
    contact: { email: 'private-resume@example.test', showEmail: false, links: [] },
  };
  expect((await update(page.request, app.origin, csrfToken, content, draft.draftRevision)).status()).toBe(200);
  expect((await publish(page.request, app.origin, csrfToken, await state(page.request))).status()).toBe(200);
  const url = '/u/professional-resume-layout';
  const publicView = await request.get(url + '?view=immersive');
  expect(await publicView.text()).toContain('class="pf-site"');

  for (const path of [url + '?view=recruiter', url + '/resume?view=recruiter']) {
    await page.goto(path);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
      await expect(page.getByText(role, { exact: true })).toBeVisible();
      const geometry = await page.evaluate(() => {
        const title = document.querySelector('h1')!.getBoundingClientRect();
        return { left: title.left, right: title.right, width: document.documentElement.scrollWidth };
      });
      expect(geometry.left).toBeGreaterThanOrEqual(0);
      expect(geometry.right).toBeLessThanOrEqual(width);
      expect(geometry.width).toBeLessThanOrEqual(width);
    }
    await expect(page.getByText('private-resume@example.test')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Certifications' })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'Back to portfolio' })).toHaveAttribute('href', url + '?view=recruiter');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.pf-resume-bar')).toBeHidden();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
  await expect(page.getByText('June 2022 – Present')).toBeVisible();
  const result = await page.pdf({ preferCSSPageSize: true });
  expect(result.subarray(0, 5).toString()).toBe('%PDF-');
  expect(result.length).toBeGreaterThan(5_000);
});
