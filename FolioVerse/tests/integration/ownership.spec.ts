import { API, create, expectNoStore, greenWebp, makePrivate, newUpload, originHeaders, OWNER, project, publish, session, state, update, upload } from '../support/api';
import { expect, test } from '../support/app';

test('recovery, rotation and sign-out revoke sessions in separate contexts', async ({ app, request, playwright }) => {
  const current = await create(request, app.origin, 'credible-owner');
  const { csrfToken } = await session(request);
  const second = await playwright.request.newContext({ baseURL: app.origin });
  const visitor = await playwright.request.newContext({ baseURL: app.origin });
  const recover = (agent: typeof request, recoveryKey: string) => agent.post(`${OWNER}/recover`, {
    headers: originHeaders(app.origin), data: { recoveryKey },
  });
  try {
    const invalid = await recover(visitor, 'not-a-valid-recovery-key');
    expect([400, 401, 404, 422]).toContain(invalid.status());
    expectNoStore(invalid);
    expect((await visitor.get(`${OWNER}/session`)).status()).toBe(401);
    expect((await recover(second, current.recoveryKey)).status()).toBe(200);
    expect((await state(second)).slug).toBe(current.slug);

    const rotate = await request.post(`${OWNER}/rotate-key`, { headers: originHeaders(app.origin, csrfToken), data: {} });
    expect(rotate.status()).toBe(200);
    expectNoStore(rotate);
    const replacement = await rotate.json() as { recoveryKey: string; csrfToken: string };
    expect(replacement.recoveryKey !== current.recoveryKey).toBe(true);
    expect((await second.get(`${OWNER}/session`)).status()).toBe(401);
    expect((await recover(visitor, current.recoveryKey)).ok()).toBe(false);
    expect((await recover(second, replacement.recoveryKey)).status()).toBe(200);
    expect((await recover(visitor, replacement.recoveryKey)).status()).toBe(200);

    const oneSession = await session(second);
    const signOut = await second.post(`${OWNER}/sign-out`, { headers: originHeaders(app.origin, oneSession.csrfToken), data: {} });
    expect(signOut.ok()).toBe(true);
    expect((await second.get(`${OWNER}/session`)).status()).toBe(401);
    expect((await visitor.get(`${OWNER}/session`)).status()).toBe(200);
    const signOutAll = await request.post(`${OWNER}/sign-out-all`, { headers: originHeaders(app.origin, replacement.csrfToken), data: {} });
    expect(signOutAll.ok()).toBe(true);
    for (const agent of [request, second, visitor]) expect((await agent.get(`${OWNER}/session`)).status()).toBe(401);
    expect((await recover(visitor, replacement.recoveryKey)).status()).toBe(200);
  } finally {
    await Promise.all([second.dispose(), visitor.dispose()]);
  }
});

test('owner scope, request validation and stale revisions protect persisted content', async ({ app, request, playwright }) => {
  const other = await playwright.request.newContext({ baseURL: app.origin });
  const visitor = await playwright.request.newContext({ baseURL: app.origin });
  try {
    const noOrigin = await visitor.post(`${API}/portfolios`, { data: { name: 'Rejected', role: 'Visitor', slug: 'missing-origin' } });
    expect([400, 403]).toContain(noOrigin.status());
    const foreignOrigin = await visitor.post(`${OWNER}/recover`, { headers: originHeaders('https://outside.example.invalid'), data: { recoveryKey: '' } });
    expect([400, 403]).toContain(foreignOrigin.status());
    await create(request, app.origin, 'owner-scope-a');
    const otherRecord = await create(other, app.origin, 'owner-scope-b');
    const active = await session(request);
    const otherActive = await session(other);
    const initial = await state(request);
    const otherAsset = await upload(other, app.origin, otherActive.csrfToken);

    expect((await request.get(`/media/${otherAsset.id}`)).status()).toBe(404);
    expect((await request.delete(`${OWNER}/assets/${otherAsset.id}`, { headers: originHeaders(app.origin, active.csrfToken) })).status()).toBe(404);
    const foreignDelete = await request.delete(`${OWNER}/portfolio`, {
      headers: originHeaders(app.origin, active.csrfToken), data: { confirmSlug: otherRecord.slug },
    });
    expect([400, 403, 404, 422]).toContain(foreignDelete.status());
    expect((await state(other)).slug).toBe(otherRecord.slug);
    expect((await state(other)).assets).toHaveLength(1);

    const wrongImage = structuredClone(initial.content);
    wrongImage.projects = [project(otherAsset.id)];
    expect((await update(request, app.origin, active.csrfToken, wrongImage, initial.draftRevision)).status()).toBe(422);
    const unsafeUrl = structuredClone(initial.content);
    unsafeUrl.contact.links = [{ label: 'Invalid contact', url: 'data:,plaintext' }];
    expect([400, 422]).toContain((await update(request, app.origin, active.csrfToken, unsafeUrl, initial.draftRevision)).status());
    expect((await newUpload(request, app.origin, active.csrfToken, Buffer.alloc(41))).status()).toBe(422);
    expect((await newUpload(request, app.origin, active.csrfToken, Buffer.alloc(200 * 1024 + 1))).status()).toBe(413);
    expect([400, 403]).toContain((await update(request, app.origin, 'invalid-csrf', initial.content, initial.draftRevision)).status());
    expect([400, 403]).toContain((await update(request, 'https://outside.example.invalid', active.csrfToken, initial.content, initial.draftRevision)).status());
    expect((await state(request)).draftRevision).toBe(initial.draftRevision);

    const nextContent = structuredClone(initial.content);
    nextContent.identity.positioning = 'Current saved copy';
    expect((await update(request, app.origin, active.csrfToken, nextContent, initial.draftRevision)).status()).toBe(200);
    expect((await update(request, app.origin, active.csrfToken, initial.content, initial.draftRevision)).status()).toBe(409);
    expect((await publish(request, app.origin, active.csrfToken, initial)).status()).toBe(409);
    expect((await state(request)).content.identity.positioning).toBe('Current saved copy');
    expect((await publish(request, app.origin, active.csrfToken, await state(request))).status()).toBe(200);
    const publicVersion = await state(request);
    expect((await makePrivate(request, app.origin, active.csrfToken, publicVersion)).status()).toBe(200);
    expect((await publish(request, app.origin, active.csrfToken, publicVersion)).status()).toBe(409);
    expect((await visitor.get(`/u/${active.slug}`)).status()).toBe(404);

    const deleted = await other.delete(`${OWNER}/portfolio`, {
      headers: originHeaders(app.origin, otherActive.csrfToken), data: { confirmSlug: otherRecord.slug },
    });
    expect(deleted.ok()).toBe(true);
    expect((await other.get(`${OWNER}/session`)).status()).toBe(401);
    expect((await other.get(`/media/${otherAsset.id}`)).status()).toBe(404);
    expect(await (await visitor.get(`${API}/slug-availability?slug=${otherRecord.slug}`)).json()).toEqual({ available: true });
  } finally {
    await Promise.all([other.dispose(), visitor.dispose()]);
  }
});

test('concurrent slug claims are unique and the pilot cap holds at 100 profiles', async ({ app, request }) => {
  const claim = (slug: string) => request.post(`${API}/portfolios`, {
    headers: originHeaders(app.origin), data: {
      name: 'Sample Capacity Fixture', role: 'Local test record', slug, switchConfirmed: true,
    },
  });
  const claims = await Promise.all([claim('Quiet-Race'), claim('quiet-race')]);
  expect(claims.map((response) => response.status()).sort()).toEqual([201, 409]);
  const availability = await request.get(`${API}/slug-availability?slug=quiet-race`);
  expect(await availability.json()).toEqual({ available: false });

  for (let index = 0; index < 98; index += 10) {
    const count = Math.min(10, 98 - index);
    const responses = await Promise.all(Array.from({ length: count }, (_, offset) => claim(`qa-capacity-${index + offset}`)));
    expect(responses.map((response) => response.status())).toEqual(Array(count).fill(201));
  }
  const finalClaims = await Promise.all([claim('qa-capacity-final-a'), claim('qa-capacity-final-b')]);
  expect(finalClaims.map((response) => response.status()).sort()).toEqual([201, 409]);
  expect((await claim('qa-capacity-over')).status()).toBe(409);
});

test('parallel media uploads and draft/delete races preserve the asset quota and references', async ({ app, request }) => {
  await create(request, app.origin, 'quota-race');
  const { csrfToken } = await session(request);
  const attempts = await Promise.all(Array.from({ length: 31 }, () => newUpload(request, app.origin, csrfToken)));
  expect(attempts.map((response) => response.status()).sort()).toEqual([...Array(30).fill(201), 409]);
  const initial = await state(request);
  expect(initial.assets).toHaveLength(30);
  const logo = await request.post(`${OWNER}/assets?kind=logo`, {
    headers: { ...originHeaders(app.origin, csrfToken), 'Content-Type': 'image/webp' }, data: greenWebp,
  });
  expect(logo.status()).toBe(201);
  expect(await logo.json()).toMatchObject({ kind: 'logo' });
  const id = initial.assets[0].id;
  const changed = structuredClone(initial.content);
  changed.projects = [project(id)];
  const [saved, deleted] = await Promise.all([
    update(request, app.origin, csrfToken, changed, initial.draftRevision),
    request.delete(`${OWNER}/assets/${id}`, { headers: originHeaders(app.origin, csrfToken) }),
  ]);
  const current = await state(request);
  if (saved.ok()) {
    expect(deleted.status()).toBe(409);
    expect(current.assets.some((asset) => asset.id === id)).toBe(true);
    expect(current.content.projects[0]?.images[0]?.assetId).toBe(id);
  } else {
    expect(saved.status()).toBe(422);
    expect(deleted.ok()).toBe(true);
    expect(current.assets.some((asset) => asset.id === id)).toBe(false);
    expect(current.content.projects).toHaveLength(0);
  }
});
