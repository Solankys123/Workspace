import { create, expectNoStore, greenWebp, makePrivate, ochreWebp, OWNER, project, publish, session, state, update, upload } from '../support/api';
import { expect, test } from '../support/app';

async function unavailable(request: import('@playwright/test').APIRequestContext, routes: string[], secretText: string[]) {
  for (const path of routes) {
    for (const method of ['GET', 'HEAD']) {
      const response = await request.fetch(path, {
        method, headers: { Range: 'bytes=0-3', 'If-None-Match': '*' },
      });
      expect(response.status(), `${method} ${path}`).toBe(404);
      expectNoStore(response);
      const headers = JSON.stringify(response.headers());
      const body = await response.text();
      for (const needle of secretText) {
        expect(headers.includes(needle) || body.includes(needle), `${method} ${path} leaked protected content`).toBe(false);
      }
      expect(response.headers()['content-range']).toBeUndefined();
      expect(response.headers()['etag']).toBeUndefined();
    }
  }
}

test('published snapshots and media follow visibility across a Worker restart', async ({ app, browser, context }) => {
  const owner = context.request;
  const anonymousContext = await browser.newContext({ baseURL: app.origin });
  const anonymous = anonymousContext.request;
  const name = 'Ari Fictional';
  const firstCopy = 'The patient studio opens.';
  const secondCopy = 'A second unpublished description.';
  const contactEmail = 'private-ari@example.invalid';
  const slug = 'ari-private-studio';
  const site = `/u/${slug}`;
  const caseStudy = `${site}/projects/quiet-signal`;
  const resume = `${site}/resume`;
  const { recoveryKey } = await create(owner, app.origin, slug);
  const { csrfToken } = await session(owner);
  const initial = await state(owner);
  expect(initial.visibility).toBe('private');
  expect(initial.publishedRevision).toBeNull();
  expect(initial.content.projects).toHaveLength(0);

  const firstImage = await upload(owner, app.origin, csrfToken);
  const firstMedia = `/media/${firstImage.id}`;
  const firstDraft = structuredClone(initial.content);
  firstDraft.identity.positioning = firstCopy;
  firstDraft.contact.email = contactEmail;
  firstDraft.contact.showEmail = false;
  firstDraft.projects = [project(firstImage.id)];
  firstDraft.experiences = [{
    id: crypto.randomUUID(), organisation: 'Example Workshop', role: 'Designer', dates: '2023–24',
    contributions: ['Designed an accessible service map.'],
  }];
  const firstSave = await update(owner, app.origin, csrfToken, firstDraft, initial.draftRevision);
  expect(firstSave.status()).toBe(200);
  expectNoStore(firstSave);
  expect((await state(owner)).content.identity.positioning).toBe(firstCopy);
  const ownMedia = await owner.get(firstMedia);
  expect(ownMedia.status()).toBe(200);
  expect(await ownMedia.body()).toEqual(greenWebp);
  expect((await owner.get('/studio/preview')).status()).toBe(200);
  expect((await anonymous.get(`${OWNER}/portfolio`)).status()).toBe(401);
  const privateText = [name, firstCopy, secondCopy, contactEmail, recoveryKey, 'Quiet Signal', 'Example Workshop'];
  await unavailable(anonymous, [site, caseStudy, resume, firstMedia, '/studio/preview'], privateText);

  await app.restart();
  const saved = await state(owner);
  expect(saved.content.projects[0]?.title).toBe('Quiet Signal');
  expect(saved.content.experiences[0]?.organisation).toBe('Example Workshop');
  const published = await publish(owner, app.origin, csrfToken, saved);
  expect(published.status()).toBe(200);
  const publicPage = await anonymousContext.newPage();
  const publicResponse = await publicPage.goto(site);
  expect(publicResponse?.status()).toBe(200);
  expect(await anonymousContext.cookies()).toEqual([]);
  await expect(publicPage.getByText(firstCopy, { exact: true }).first()).toBeVisible();
  for (const path of [site, caseStudy, resume]) {
    const response = await anonymous.get(path);
    expect(response.status()).toBe(200);
    expectNoStore(response);
    const html = await response.text();
    expect(html.includes(contactEmail) || html.includes(recoveryKey) || html.includes(csrfToken)).toBe(false);
  }
  const mediaResponse = await anonymous.get(firstMedia);
  expect(mediaResponse.status()).toBe(200);
  expect(mediaResponse.headers()['content-type']).toBe('image/webp');
  expect(mediaResponse.headers()['x-content-type-options']).toBe('nosniff');
  expectNoStore(mediaResponse);

  const nextImage = await upload(owner, app.origin, csrfToken, ochreWebp);
  const nextMedia = `/media/${nextImage.id}`;
  const changedDraft = structuredClone(saved.content);
  changedDraft.identity.positioning = secondCopy;
  changedDraft.contact.showEmail = true;
  changedDraft.projects[0].images = [{ assetId: nextImage.id, alt: 'Illustrative ochre sample' }];
  expect((await update(owner, app.origin, csrfToken, changedDraft, saved.draftRevision)).status()).toBe(200);
  const unchangedHtml = await (await anonymous.get(site)).text();
  expect(unchangedHtml).toContain(firstCopy);
  expect(unchangedHtml).not.toContain(secondCopy);
  expect(unchangedHtml).not.toContain(contactEmail);
  await unavailable(anonymous, [nextMedia], privateText);
  const removedTooSoon = await owner.delete(`${OWNER}/assets/${firstImage.id}`, {
    headers: { Origin: app.origin, 'X-CSRF-Token': csrfToken },
  });
  expect(removedTooSoon.status()).toBe(409);

  expect((await publish(owner, app.origin, csrfToken, await state(owner))).status()).toBe(200);
  await publicPage.reload();
  await expect(publicPage.getByText(secondCopy, { exact: true }).first()).toBeVisible();
  await expect(publicPage.locator(`a[href="mailto:${contactEmail}"]`)).toBeVisible();
  expect(await (await anonymous.get(nextMedia)).body()).toEqual(ochreWebp);
  await unavailable(anonymous, [firstMedia], privateText);
  expect((await owner.delete(`${OWNER}/assets/${firstImage.id}`, {
    headers: { Origin: app.origin, 'X-CSRF-Token': csrfToken },
  })).ok()).toBe(true);
  expect((await makePrivate(owner, app.origin, csrfToken, await state(owner))).status()).toBe(200);
  await unavailable(anonymous, [site, caseStudy, resume, nextMedia], privateText);
  expect((await owner.get(nextMedia)).status()).toBe(200);
  await anonymousContext.close();
});

test('publication filters hidden sections and renders text as text', async ({ app, request, browser }) => {
  const slug = 'filtered-works';
  const site = `/u/${slug}`;
  await create(request, app.origin, slug);
  const { csrfToken } = await session(request);
  const initial = await state(request);
  const image = await upload(request, app.origin, csrfToken);
  const changed = structuredClone(initial.content);
  const literal = 'Notes on <em data-qa="literal">material</em> studies.';
  changed.identity.introduction = literal;
  changed.projects = [project(image.id)];
  changed.sections = changed.sections.map((section) => section.key === 'work' ? { ...section, visible: false } : section);
  expect((await update(request, app.origin, csrfToken, changed, initial.draftRevision)).status()).toBe(200);
  expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
  const context = await browser.newContext({ baseURL: app.origin, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(site);
  await expect(page.getByText(literal, { exact: true }).first()).toBeVisible();
  await expect(page.locator('[data-qa="literal"]')).toHaveCount(0);
  const rendered = await (await context.request.get(site)).text();
  expect(rendered).not.toContain('Quiet Signal');
  await unavailable(context.request, [`${site}/projects/quiet-signal`, `/media/${image.id}`], ['Quiet Signal']);
  await context.close();
});
