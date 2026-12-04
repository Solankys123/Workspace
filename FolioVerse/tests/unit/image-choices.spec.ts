import { expect, test } from '@playwright/test';
import { emptyPortfolio, type PortfolioContent } from '../../src/shared/schema';
import { imageChoices } from '../../src/components/studio/image-choices';
import type { OwnerAsset } from '../../src/components/studio/api';

const asset = (id: string, kind: OwnerAsset['kind'] = 'image'): OwnerAsset => ({
  id, kind, width: 800, height: 600, bytes: 1400,
});
const image = (assetId: string, alt = 'Uploaded image') => ({ assetId, alt });
const ids = (choices: ReturnType<typeof imageChoices>['related']) => choices.map(({ asset }) => asset.id);

function project(id: string, title: string, imageIds: string[]): PortfolioContent['projects'][number] {
  return {
    id, title, slug: id, summary: '', role: '', dates: '', technologies: [],
    problem: '', contribution: '', decisions: '', outcomes: '', lessons: '',
    images: imageIds.map((id) => image(id)), liveUrl: '', sourceUrl: '', featured: false,
  };
}

function fixture() {
  const draft = emptyPortfolio('Ari Fictional', 'Designer');
  draft.identity.avatar = image('portrait-owned', 'Ari at work');
  draft.projects = [
    project('project-one', 'First project', ['cover-one-owned', 'gallery-one-owned']),
    project('project-two', 'Second project', ['cover-two-owned']),
  ];
  draft.credentials = [
    { id: 'certificate-one', name: 'JavaScript (Basic)', image: image('certificate-owned', 'Certificate from HackerRank') },
  ];
  draft.experiences = [
    { id: 'experience-one', organisation: 'Example Studio', role: 'Designer', dates: '', contributions: [], logoAssetId: 'company-logo-owned' },
  ];
  const assets = [
    asset('portrait-owned'), asset('cover-one-owned'), asset('gallery-one-owned'),
    asset('cover-two-owned'), asset('certificate-owned'), asset('unused-image-owned'),
    asset('company-logo-owned', 'logo'), asset('unused-logo-owned', 'logo'),
  ];
  return { draft, assets };
}

test('image pickers show only their section or exact project, with recognizable labels', () => {
  const { draft, assets } = fixture();
  expect(ids(imageChoices(draft, assets, { type: 'portrait' }).related)).toEqual(['portrait-owned']);
  const first = imageChoices(draft, assets, { type: 'project', projectId: 'project-one' });
  expect(ids(first.related)).toEqual(['cover-one-owned', 'gallery-one-owned']);
  expect(first.related.map(({ label }) => label)).toEqual(['First project · Cover', 'First project · Gallery 1']);
  expect(ids(imageChoices(draft, assets, { type: 'project', projectId: 'project-two' }).related)).toEqual(['cover-two-owned']);
  const certificates = imageChoices(draft, assets, { type: 'certificate' });
  expect(ids(certificates.related)).toEqual(['certificate-owned']);
  expect(certificates.related[0]).toMatchObject({ label: 'JavaScript (Basic)', description: 'Certificate from HackerRank · 800 × 600' });
  expect(ids(certificates.unused)).toEqual(['unused-image-owned']);
});

test('hidden sections keep their images out of unrelated and unused choices', () => {
  const { draft, assets } = fixture();
  draft.sections = draft.sections.map((section) => ({ ...section, visible: false }));
  const portrait = imageChoices(draft, assets, { type: 'portrait' });
  expect(ids(portrait.related)).toEqual(['portrait-owned']);
  expect(ids(portrait.unused)).toEqual(['unused-image-owned']);
  expect(ids(imageChoices(draft, assets, { type: 'certificate' }).related)).toEqual(['certificate-owned']);
});

test('a shared asset is offered once with the matching context label and preserves existing selection', () => {
  const { draft, assets } = fixture();
  draft.credentials!.push({ id: 'shared-certificate', name: 'Shared certificate', image: image('cover-one-owned') });
  draft.projects[0].images.push(image('cover-one-owned'));
  const certificates = imageChoices(draft, [...assets, assets[1]], { type: 'certificate' });
  expect(ids(certificates.related)).toEqual(['cover-one-owned', 'certificate-owned']);
  expect(certificates.related[0].label).toBe('Shared certificate');
  // A selection made in the old global picker must not vanish during this update.
  const selectedElsewhere = imageChoices(draft, assets, { type: 'portrait' }, 'cover-two-owned', ['cover-two-owned']);
  expect(ids(selectedElsewhere.related)).toEqual(['portrait-owned', 'cover-two-owned']);
  expect(ids(selectedElsewhere.unused)).not.toContain('cover-two-owned');
});

test('project exclusions prevent duplicate slots while retaining the current selected slot', () => {
  const { draft, assets } = fixture();
  const excluded = ['cover-one-owned', 'gallery-one-owned', 'unused-image-owned'];
  const existing = imageChoices(draft, assets, { type: 'project', projectId: 'project-one' }, 'cover-one-owned', excluded);
  expect(ids(existing.related)).toEqual(['cover-one-owned']);
  expect(existing.unused).toEqual([]);
  const adding = imageChoices(draft, assets, { type: 'project', projectId: 'project-one' }, undefined, excluded);
  expect(adding).toEqual({ related: [], unused: [] });
});

test('legacy unassigned uploads remain explicitly unused, ordered and unclassified', () => {
  const draft = emptyPortfolio('Ari Fictional', 'Designer');
  const assets = [asset('legacy-b-image'), asset('legacy-a-image'), asset('legacy-b-image')];
  for (const scope of [{ type: 'portrait' }, { type: 'certificate' }, { type: 'project', projectId: 'not-yet-created' }] as const) {
    const choices = imageChoices(draft, assets, scope);
    expect(choices.related).toEqual([]);
    expect(ids(choices.unused)).toEqual(['legacy-b-image', 'legacy-a-image']);
    expect(choices.unused.map(({ label }) => label)).toEqual(['Unused image · legacy-b', 'Unused image · legacy-a']);
  }
  const selected = imageChoices(draft, assets, { type: 'portrait' }, 'legacy-a-image');
  expect(ids(selected.related)).toEqual(['legacy-a-image']);
  expect(selected.related[0].label).toBe('Selected image');
  expect(ids(selected.unused)).toEqual(['legacy-b-image']);
});

test('logos stay separate from images even when a mismatched or missing selection is supplied', () => {
  const { draft, assets } = fixture();
  const logos = imageChoices(draft, assets, { type: 'logo' });
  expect(ids(logos.related)).toEqual(['company-logo-owned']);
  expect(logos.related[0].label).toBe('Example Studio logo');
  expect(ids(logos.unused)).toEqual(['unused-logo-owned']);
  expect(ids(imageChoices(draft, assets, { type: 'portrait' }, 'company-logo-owned').related)).toEqual(['portrait-owned']);
  expect(ids(imageChoices(draft, assets, { type: 'logo' }, 'portrait-owned').related)).toEqual(['company-logo-owned']);
  expect(ids(imageChoices(draft, assets, { type: 'certificate' }, 'not-an-owned-asset').related)).toEqual(['certificate-owned']);
});

test('choices follow current draft references after assignment, removal and undo without mutating inputs', () => {
  const { draft, assets } = fixture();
  const original = structuredClone(draft);
  const originalAssets = structuredClone(assets);
  const assigned = structuredClone(draft);
  assigned.credentials!.push({ id: 'new-certificate', name: 'SQL (Intermediate)', image: image('unused-image-owned') });
  expect(ids(imageChoices(assigned, assets, { type: 'certificate' }).related)).toEqual(['certificate-owned', 'unused-image-owned']);
  expect(imageChoices(assigned, assets, { type: 'portrait' }).unused).toEqual([]);
  const removed = structuredClone(assigned);
  removed.credentials = removed.credentials!.filter(({ id }) => id !== 'new-certificate');
  expect(ids(imageChoices(removed, assets, { type: 'portrait' }).unused)).toEqual(['unused-image-owned']);
  expect(ids(imageChoices(draft, assets, { type: 'certificate' }).related)).toEqual(['certificate-owned']);
  expect(draft).toEqual(original);
  expect(assets).toEqual(originalAssets);
});

test('project identity survives renaming and reordering, and missing assets are never synthesized', () => {
  const { draft, assets } = fixture();
  draft.projects.reverse();
  draft.projects[1].title = 'Renamed first project';
  draft.projects[1].images.push(image('foreign-or-deleted-image'));
  const choices = imageChoices(draft, assets, { type: 'project', projectId: 'project-one' });
  expect(ids(choices.related)).toEqual(['cover-one-owned', 'gallery-one-owned']);
  expect(choices.related[0].label).toBe('Renamed first project · Cover');
  expect(ids(imageChoices(draft, assets, { type: 'project', projectId: 'missing-project' }).related)).toEqual([]);
});
