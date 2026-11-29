import { themes } from '../../../shared/catalog';
import { defaultPresentation, type PortfolioContent } from '../../../shared/schema';
import { isCertificationGroup, portfolioCredentials } from '../../../shared/certifications';

export const views = [...themes.map(({key,label})=>({key,label})), { key: 'recruiter', label: 'Recruiter' } as const];

export type PortfolioView = typeof views[number]['key'];

export function portfolioView(content: PortfolioContent, requested?: string | null, ownerPreview = false): PortfolioView {
  if (requested === 'recruiter') return 'recruiter';
  const compared = themes.find(t=>t.key===requested);
  if (ownerPreview && compared) return compared.key;
  return (content.presentation ?? defaultPresentation).theme;
}

export function viewHref(basePath: string, view: PortfolioView, demo: boolean) {
  if (!demo) return basePath + '?view=' + view;
  if (view === 'recruiter' && basePath.startsWith('/demo/themes/')) return basePath + '/recruiter';
  return view === 'classic' ? '/demo' : view === 'immersive' || view === 'recruiter' ? '/demo/' + view : '/demo/themes/' + view;
}

export function projectHref(basePath: string, slug: string, view: PortfolioView, demo = false) {
  const path = demo ? (view === 'recruiter' ? '/demo' : viewHref(basePath, view, true)) : basePath;
  return path + '/projects/' + encodeURIComponent(slug) +
    (!demo && view !== 'classic' ? '?view=' + view : '');
}

export function credentialContent(content: PortfolioContent) {
  const credentials = portfolioCredentials(content);
  return {
    skills: content.capabilities.filter(({ label }) => !isCertificationGroup(label)),
    certifications: credentials.map(({ name }) => name),
    credentials,
  };
}

export const chapterNames = { work: 'Work', experience: 'Career', about: 'Expertise', contact: 'Contact' } as const;
