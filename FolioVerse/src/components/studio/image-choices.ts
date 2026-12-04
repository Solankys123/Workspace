import type { PortfolioContent } from '../../shared/schema';
import type { OwnerAsset } from './api';

export type ImageScope =
  | { type: 'portrait' }
  | { type: 'project'; projectId: string }
  | { type: 'certificate' }
  | { type: 'logo' };

export interface ImageChoice {
  asset: OwnerAsset;
  label: string;
  description: string;
}

interface ImageUse {
  scope: ImageScope;
  label: string;
  alt?: string;
}

function sameScope(left: ImageScope, right: ImageScope) {
  return left.type === right.type && (
    left.type !== 'project' || (right.type === 'project' && left.projectId === right.projectId)
  );
}

/**
 * Organize owned uploads by their actual draft references. Unassigned uploads
 * remain a separate, explicit choice: older uploads have no stored category.
 * Hidden sections still own their images, and an existing selection is retained.
 */
export function imageChoices(
  draft: PortfolioContent,
  assets: OwnerAsset[],
  scope: ImageScope,
  selectedId?: string,
  excludedIds: readonly string[] = [],
): { related: ImageChoice[]; unused: ImageChoice[] } {
  const uses = new Map<string, ImageUse[]>();
  const add = (id: string | undefined, use: ImageUse) => {
    if (id) uses.set(id, [...(uses.get(id) ?? []), use]);
  };

  add(draft.identity.avatar?.assetId, {
    scope: { type: 'portrait' },
    label: 'Profile photo',
    alt: draft.identity.avatar?.alt,
  });
  for (const project of draft.projects) {
    project.images.forEach((image, index) => add(image.assetId, {
      scope: { type: 'project', projectId: project.id },
      label: `${project.title.trim() || 'Untitled project'} · ${index === 0 ? 'Cover' : `Gallery ${index}`}`,
      alt: image.alt,
    }));
  }
  for (const credential of draft.credentials ?? []) {
    add(credential.image?.assetId, {
      scope: { type: 'certificate' },
      label: credential.name.trim() || 'Certification',
      alt: credential.image?.alt,
    });
  }
  for (const experience of draft.experiences) {
    add(experience.logoAssetId, {
      scope: { type: 'logo' },
      label: `${experience.organisation.trim() || 'Company'} logo`,
    });
  }

  const related: ImageChoice[] = [];
  const unused: ImageChoice[] = [];
  const excluded = new Set(excludedIds);
  const seen = new Set<string>();
  const kind = scope.type === 'logo' ? 'logo' : 'image';

  for (const asset of assets) {
    if (asset.kind !== kind || seen.has(asset.id)) continue;
    seen.add(asset.id);
    const selected = asset.id === selectedId;
    if (!selected && excluded.has(asset.id)) continue;

    const references = uses.get(asset.id) ?? [];
    const matching = references.find((use) => sameScope(use.scope, scope));
    const dimensions = `${asset.width} × ${asset.height}`;
    if (matching || selected) {
      const use = matching ?? references[0];
      related.push({
        asset,
        label: use?.label ?? (kind === 'logo' ? 'Selected company logo' : 'Selected image'),
        description: use?.alt?.trim() ? `${use.alt.trim()} · ${dimensions}` : dimensions,
      });
    } else if (references.length === 0) {
      unused.push({
        asset,
        label: `Unused ${kind === 'logo' ? 'logo' : 'image'} · ${asset.id.slice(0, 8)}`,
        description: dimensions,
      });
    }
  }

  return { related, unused };
}
