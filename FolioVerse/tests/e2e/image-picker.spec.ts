import type { APIRequestContext, Locator } from '@playwright/test';
import { expect, test } from '../support/app';
import { create, greenWebp, originHeaders, OWNER, project, session, state, update, upload } from '../support/api';

async function seedMedia(request: APIRequestContext, origin: string, slug: string) {
  await create(request, origin, slug);
  const { csrfToken } = await session(request);
  const initial = await state(request);
  const portrait = await upload(request, origin, csrfToken);
  const alphaCover = await upload(request, origin, csrfToken);
  const alphaGallery = await upload(request, origin, csrfToken);
  const betaCover = await upload(request, origin, csrfToken);
  const certificate = await upload(request, origin, csrfToken);
  const unused = await upload(request, origin, csrfToken);
  const logoResponse = await request.post(`${OWNER}/assets?kind=logo`, {
    headers: { ...originHeaders(origin, csrfToken), 'Content-Type': 'image/webp' }, data: greenWebp,
  });
  expect(logoResponse.status()).toBe(201);
  const logo = await logoResponse.json() as { id: string };
  const content = {
    ...initial.content,
    identity: { ...initial.content.identity, avatar: { assetId: portrait.id, alt: 'Profile portrait' } },
    projects: [
      {
        ...project(), id: 'alpha-project', slug: 'alpha-project', title: 'Alpha project',
        images: [
          { assetId: alphaCover.id, alt: 'Alpha cover' },
          { assetId: alphaGallery.id, alt: 'Alpha gallery' },
        ],
      },
      {
        ...project(), id: 'beta-project', slug: 'beta-project', title: 'Beta project',
        images: [
          { assetId: betaCover.id, alt: 'Beta cover' },
          // Existing shared assets must remain selected in their original field.
          { assetId: portrait.id, alt: 'Profile portrait reused by Beta' },
        ],
      },
    ],
    credentials: [{
      id: 'sql-certificate', name: 'SQL (Intermediate)', issuer: 'HackerRank', verificationUrl: '',
      image: { assetId: certificate.id, alt: 'SQL certificate' },
    }],
    experiences: [{
      id: 'northstar', organisation: 'Northstar', role: 'Analyst', dates: '2026', contributions: [],
      logoAssetId: logo.id,
    }],
  };
  expect((await update(request, origin, csrfToken, content, initial.draftRevision)).status()).toBe(200);
  return {
    baseline: await state(request),
    ids: {
      portrait: portrait.id, alphaCover: alphaCover.id, alphaGallery: alphaGallery.id,
      betaCover: betaCover.id, certificate: certificate.id, unused: unused.id, logo: logo.id,
    },
  };
}

async function expectChoices(dialog: Locator, ids: string[]) {
  // Inspect only actual image choice buttons, not the portfolio's live preview.
  await expect.poll(() => dialog.locator('button img').evaluateAll((images) =>
    images.map((image) => image.getAttribute('src')).sort(),
  )).toEqual(ids.map((id) => `/media/${id}`).sort());
}

test('image choosers show only their section and leave existing selections unchanged when browsing', async ({ app, page }) => {
  const { baseline, ids } = await seedMedia(page.request, app.origin, 'image-picker-scopes');
  await page.goto('/studio');
  const navigation = page.getByRole('navigation', { name: 'Edit portfolio' });
  await expect(navigation).toBeVisible();
  const portrait = page.locator('.fv-image-picker[data-image-scope="portrait"]');
  await expect(portrait.locator('.fv-image-selection img')).toHaveAttribute('src', `/media/${ids.portrait}`);
  await expect(portrait.getByRole('combobox')).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toHaveCount(0);

  const portraitTrigger = portrait.getByRole('button', { name: 'Portrait or identity image: choose uploaded image', exact: true });
  await portraitTrigger.click();
  const portraitDialog = page.getByRole('dialog', { name: 'Choose portrait or identity image', exact: true });
  await expect(portraitDialog).toBeVisible();
  await expectChoices(portraitDialog, [ids.portrait]);
  await page.keyboard.press('Escape');
  await expect(portraitDialog).not.toBeVisible();
  await expect(portraitTrigger).toBeFocused();

  await navigation.getByRole('button', { name: 'Projects', exact: true }).click();
  const alpha = page.locator('.fv-editor-card').filter({ hasText: 'Alpha project' });
  await alpha.getByRole('button', { name: 'Opening image: choose uploaded image', exact: true }).click();
  const coverDialog = page.getByRole('dialog', { name: 'Choose opening image', exact: true });
  await expectChoices(coverDialog, [ids.alphaCover]);
  await page.keyboard.press('Escape');
  await alpha.getByRole('button', { name: 'Add gallery image: choose uploaded image', exact: true }).click();
  const galleryDialog = page.getByRole('dialog', { name: 'Choose add gallery image', exact: true });
  // Already attached project images cannot be added a second time.
  await expectChoices(galleryDialog, []);
  await galleryDialog.getByRole('button', { name: /^Unused uploads \(/ }).click();
  await expectChoices(galleryDialog, [ids.unused]);
  await page.keyboard.press('Escape');

  await navigation.getByRole('button', { name: 'About', exact: true }).click();
  const certificate = page.locator('.fv-image-picker[data-image-scope="certificate"]');
  await expect(certificate.locator('.fv-image-selection img')).toHaveAttribute('src', `/media/${ids.certificate}`);
  await certificate.getByRole('button', { name: 'Certificate image: choose uploaded image', exact: true }).click();
  const certificateDialog = page.getByRole('dialog', { name: 'Choose certificate image', exact: true });
  await expectChoices(certificateDialog, [ids.certificate]);
  await page.keyboard.press('Escape');

  await navigation.getByRole('button', { name: 'Experience', exact: true }).click();
  const logo = page.locator('.fv-image-picker[data-image-scope="logo"]');
  await logo.getByRole('button', { name: 'Company logo: choose uploaded image', exact: true }).click();
  const logoDialog = page.getByRole('dialog', { name: 'Choose company logo', exact: true });
  await expectChoices(logoDialog, [ids.logo]);
  await page.keyboard.press('Escape');

  await expect(page.getByRole('button', { name: 'Save draft', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.locator('.fv-image-picker[data-image-scope="portrait"] .fv-image-selection img')).toHaveAttribute('src', `/media/${ids.portrait}`);
  const after = await state(page.request);
  expect(after.content).toEqual(baseline.content);
  expect(after.draftRevision).toBe(baseline.draftRevision);
  expect(after.assets.map(({ id }) => id).sort()).toEqual(baseline.assets.map(({ id }) => id).sort());
});

test('unused uploads are opt-in, selection supports undo and redo, and the chooser fits mobile', async ({ app, page }) => {
  const { baseline, ids } = await seedMedia(page.request, app.origin, 'image-picker-history');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/studio');
  const navigation = page.getByRole('navigation', { name: 'Edit portfolio' });
  await navigation.getByRole('button', { name: 'About', exact: true }).click();
  const picker = page.locator('.fv-image-picker[data-image-scope="certificate"]');
  const trigger = picker.getByRole('button', { name: 'Certificate image: choose uploaded image', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Choose certificate image', exact: true });
  await trigger.click();
  await expectChoices(dialog, [ids.certificate]);
  await expect(dialog.locator(`img[src="/media/${ids.unused}"]`)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const bounds = await dialog.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(391);
  expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();

  await trigger.click();
  const unused = dialog.getByRole('button', { name: /^Unused uploads \(/ });
  await unused.click();
  await expect(unused).toHaveAttribute('aria-pressed', 'true');
  await expectChoices(dialog, [ids.unused]);
  await dialog.getByRole('button', { name: /^Use / }).filter({ has: page.locator(`img[src="/media/${ids.unused}"]`) }).click();
  await expect(dialog).not.toBeVisible();
  const selected = picker.locator('.fv-image-selection img');
  await expect(selected).toHaveAttribute('src', `/media/${ids.unused}`);
  await expect.poll(async () => (await state(page.request)).content.credentials?.[0].image?.assetId).toBe(ids.unused);

  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(selected).toHaveAttribute('src', `/media/${ids.certificate}`);
  await expect.poll(async () => (await state(page.request)).content.credentials?.[0].image?.assetId).toBe(ids.certificate);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(selected).toHaveAttribute('src', `/media/${ids.unused}`);
  await expect.poll(async () => (await state(page.request)).content.credentials?.[0].image?.assetId).toBe(ids.unused);

  await page.reload();
  await navigation.getByRole('button', { name: 'About', exact: true }).click();
  await expect(selected).toHaveAttribute('src', `/media/${ids.unused}`);
  await trigger.click();
  await expectChoices(dialog, [ids.unused]);
  await dialog.getByRole('button', { name: /^Unused uploads \(/ }).click();
  // The replaced certificate remains available; the newly chosen image is now assigned.
  await expectChoices(dialog, [ids.certificate]);
  await page.keyboard.press('Escape');
  const after = await state(page.request);
  expect(after.content.identity).toEqual(baseline.content.identity);
  expect(after.content.projects).toEqual(baseline.content.projects);
  expect(after.content.experiences).toEqual(baseline.content.experiences);
  expect(after.assets.map(({ id }) => id).sort()).toEqual(baseline.assets.map(({ id }) => id).sort());
});
