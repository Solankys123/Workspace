import { createHash, randomUUID } from 'node:crypto';
import type { APIResponse } from '@playwright/test';
import { expect, test } from '../support/app';
import { create, expectNoStore, makePrivate, ochreWebp, project, publish, session, state, update, upload } from '../support/api';
import { defaultPresentation } from '../../src/shared/schema';
import { signatureThemeKeys } from '../../src/shared/signature';

function verifyAccentPolicy(response: APIResponse, html: string, surface: 'portfolio' | 'case') {
  const tag = surface === 'portfolio' ? html.match(/<div[^>]*class="sig-theme"[^>]*>/)?.[0] : html.match(/<div[^>]*class="[^"]*\bsig-case\b[^"]*"[^>]*>/)?.[0];
  const style = tag?.match(/style="([^"]*)"/)?.[1];
  expect(style, 'The custom accent has a rendered style attribute').toBeTruthy();
  const meta = html.match(/<meta\b[^>]*http-equiv="content-security-policy"[^>]*>/i)?.[0];
  const policy = (response.headers()['content-security-policy'] ?? meta?.match(/content="([^"]*)"/)?.[1] ?? '')
    .replace(/&#39;|&#x27;/gi, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const attributes = policy.split(';').find((directive) => directive.trim().startsWith('style-src-attr '));
  expect(attributes).toContain("'unsafe-hashes'");
  expect(attributes).toContain(`'sha256-${createHash('sha256').update(style!).digest('base64')}'`);
  expect(policy).not.toContain("'unsafe-inline'");
}

test('all ten Signature themes preserve ordered SSR content, exact accent CSP and privacy across public routes', async ({ app, request, playwright }) => {
  test.setTimeout(180_000);
  await create(request, app.origin, 'signature-http');
  const { csrfToken } = await session(request);
  const initial = await state(request);
  const cover = await upload(request, app.origin, csrfToken);
  const certificate = await upload(request, app.origin, csrfToken, ochreWebp);
  const first = { ...project(cover.id), title: 'Saved first project', slug: 'saved-first', featured: false };
  const second = { ...project(), title: 'Featured second project', slug: 'featured-second', featured: true };
  const full = {
    ...initial.content,
    projects: [first, second],
    about: 'Readable <em>text</em> in a profile.',
    experiences: [{ id: randomUUID(), organisation: 'Hidden organisation marker', role: 'Engineer', dates: '', contributions: [] }],
    capabilities: [{ id: randomUUID(), label: 'Skills', skills: ['TypeScript'] }],
    credentials: [{ id: randomUUID(), name: 'Sample credential', issuer: 'Example issuer', image: { assetId: certificate.id, alt: 'Sample certificate scan' }, verificationUrl: '' }],
    contact: { email: 'hidden-signature@example.test', showEmail: true, links: [{ label: 'Hidden contact marker', url: 'https://example.test/private-contact-marker' }] },
    sections: initial.content.sections.map((section) => ({ ...section, visible: section.key !== 'contact' && section.key !== 'experience' })),
  };
  const visitor = await playwright.request.newContext({ baseURL: app.origin });
  const url = '/u/signature-http';
  const privateRoutes = [url, url + '/projects/saved-first', url + '/resume', '/media/' + cover.id, '/media/' + certificate.id];
  try {
    for (const theme of signatureThemeKeys) {
      const current = await state(request);
      const content = { ...full, presentation: { ...defaultPresentation, theme, custom: { accent: '#003cff', font: 'default' as const, density: 'comfortable' as const } } };
      expect((await update(request, app.origin, csrfToken, content, current.draftRevision)).status()).toBe(200);
      expect((await visitor.get(url)).status()).toBe(404);
      expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
      const response = await visitor.get(url);
      expect(response.status(), theme).toBe(200);
      expectNoStore(response);
      const html = await response.text();
      expect(html).toContain(`data-signature-theme="${theme}"`);
      expect([...html.matchAll(/data-project="([^"]+)"/g)].map((match) => match[1])).toEqual(['saved-first', 'featured-second']);
      expect(html).toContain('<strong>Sample credential</strong>');
      expect(html).toContain('alt="Sample certificate scan"');
      expect(html).toContain('&lt;em&gt;text&lt;/em&gt;');
      for (const hidden of ['Hidden organisation marker', 'hidden-signature@example.test', 'Hidden contact marker', 'private-contact-marker']) expect(html).not.toContain(hidden);
      verifyAccentPolicy(response, html, 'portfolio');
      const otherTheme = theme === 'noir' ? 'swiss' : 'noir';
      expect(await (await visitor.get(url + '?view=' + otherTheme)).text()).toContain(`data-signature-theme="${theme}"`);
      const preview = await request.get('/studio/preview?view=' + theme);
      expect(preview.status()).toBe(200);
      verifyAccentPolicy(preview, await preview.text(), 'portfolio');
      const detail = await visitor.get(url + '/projects/saved-first');
      expect(detail.status()).toBe(200);
      const detailHtml = await detail.text();
      expect(detailHtml).toContain(`data-signature-theme="${theme}"`);
      expect(detailHtml).toContain('<h1>Saved first project</h1>');
      verifyAccentPolicy(detail, detailHtml, 'case');
      const previewDetail = await request.get('/studio/preview/projects/saved-first?view=' + theme);
      expect(previewDetail.status()).toBe(200);
      verifyAccentPolicy(previewDetail, await previewDetail.text(), 'case');
      for (const suffix of ['?view=recruiter', '/resume']) {
        const readable = await visitor.get(url + suffix);
        expect(readable.status()).toBe(200);
        const body = await readable.text();
        expect(body).toContain('Saved first project');
        expect(body).toContain('Sample credential');
        expect(body).not.toContain('hidden-signature@example.test');
      }
      expect((await visitor.get('/media/' + certificate.id)).status()).toBe(200);
      const saved = await state(request);
      const hidden = { ...content, sections: content.sections.map((section) => ({ ...section, visible: false })) };
      expect((await update(request, app.origin, csrfToken, hidden, saved.draftRevision)).status()).toBe(200);
      expect((await publish(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
      const hiddenHtml = await (await visitor.get(url)).text();
      expect(hiddenHtml).not.toContain('Saved first project');
      expect(hiddenHtml).not.toContain('Sample credential');
      for (const path of [url + '/projects/saved-first', '/media/' + cover.id, '/media/' + certificate.id]) expect((await visitor.get(path)).status()).toBe(404);
      expect((await makePrivate(request, app.origin, csrfToken, await state(request))).status()).toBe(200);
      for (const path of privateRoutes) {
        const privateResponse = await visitor.get(path);
        expect(privateResponse.status()).toBe(404);
        expectNoStore(privateResponse);
      }
      for (const demo of [`/demo/themes/${theme}`, `/demo/themes/${theme}/projects/signal-house`, `/demo/themes/${theme}/recruiter`, `/demo/themes/${theme}/resume`]) expect((await visitor.get(demo)).status(), demo).toBe(200);
    }
    for (const theme of ['executive', 'developer', 'creative', 'analyst', 'career']) {
      const demo = await visitor.get('/demo/themes/' + theme);
      expect(demo.status()).toBe(200);
      expect(await demo.text()).toContain(`href="/demo/themes/${theme}/recruiter"`);
      const recruiter = await visitor.get(`/demo/themes/${theme}/recruiter`);
      expect(recruiter.status()).toBe(200);
      expect(await recruiter.text()).toContain('class="im-recruiter"');
    }
  } finally { await visitor.dispose(); }
});
