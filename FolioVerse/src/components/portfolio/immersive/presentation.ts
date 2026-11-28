import { defaultPresentation, type PortfolioContent } from '../../../shared/schema';

export const views = [
  { key: 'immersive', label: 'Immersive' },
  { key: 'recruiter', label: 'Recruiter' },
  { key: 'classic', label: 'Classic' },
] as const;

export type PortfolioView = typeof views[number]['key'];

export function portfolioView(content: PortfolioContent, requested?: string | null, ownerPreview = false): PortfolioView {
  if (requested === 'recruiter') return 'recruiter';
  if (ownerPreview && (requested === 'classic' || requested === 'immersive')) return requested;
  return (content.presentation ?? defaultPresentation).theme;
}

export function viewHref(basePath: string, view: PortfolioView, demo: boolean) {
  if (!demo) return basePath + '?view=' + view;
  return view === 'classic' ? '/demo' : '/demo/' + view;
}

export function projectHref(basePath: string, slug: string, view: PortfolioView, demo = false) {
  const path = demo && view === 'immersive' ? '/demo/immersive' : basePath;
  return path + '/projects/' + encodeURIComponent(slug) +
    (!demo && view !== 'classic' ? '?view=' + view : '');
}

export function credentialContent(content: PortfolioContent) {
  const legacy = (label: string) => /^(?:professional )?(?:certifications?|credentials)$/i.test(label.trim());
  return {
    skills: content.capabilities.filter(({ label }) => !legacy(label)),
    certifications: [...new Set([
      ...(content.certifications ?? []),
      ...content.capabilities.filter(({ label }) => legacy(label)).flatMap(({ skills }) => skills),
    ])],
  };
}

export const chapterNames = { work: 'Work', experience: 'Career', about: 'Expertise', contact: 'Contact' } as const;
