import { z } from 'zod';
import { maximumProjectImages, type AssetKind } from './media';
import { signatureThemeKeys } from './signature';

const words = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reserved = new Set([
  'admin', 'api', 'assets', 'create', 'demo', 'help', 'login', 'media', 'recover',
  'robots', 'sitemap', 'studio', 'support', 'www',
]);

export function normalizeSlug(value: string) {
  return value.trim().toLowerCase();
}

export const projectSlugSchema = z.string().transform(normalizeSlug).pipe(
  z.string().min(3).max(32).regex(words, 'Use lowercase letters, numbers, and single hyphens.'),
);

export const slugSchema = projectSlugSchema.refine((slug) => !reserved.has(slug), 'Choose a different URL slug.');

const required = (max: number) => z.string().trim().min(1, 'This field is required.').max(max);
const text = (max: number) => z.string().trim().max(max);
const key = z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/);
const assetId = z.string().min(12).max(64).regex(/^[a-zA-Z0-9_-]+$/);
const altImage = z.strictObject({ assetId, alt: required(240) });

const website = text(400).refine((value) => {
  if (!/^https?:\/\//i.test(value) || /[\u0000-\u0020\u007f\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}, 'Enter a complete HTTP or HTTPS link.');

const optionalWebsite = z.union([z.literal(''), website]);
export const credentialSchema = z.strictObject({
  id: key,
  name: required(120),
  issuer: text(110).optional(),
  issued: text(80).optional(),
  image: altImage.optional(),
  verificationUrl: optionalWebsite.optional(),
});
export type Credential = z.infer<typeof credentialSchema>;
const project = z.strictObject({
  id: key,
  slug: projectSlugSchema,
  title: required(110),
  summary: text(360),
  role: text(100),
  dates: text(80),
  technologies: z.array(required(50)).max(12),
  problem: text(1800),
  contribution: text(1800),
  decisions: text(1800),
  outcomes: text(1800),
  lessons: text(1800),
  images: z.array(altImage).max(maximumProjectImages),
  liveUrl: optionalWebsite,
  sourceUrl: optionalWebsite,
  featured: z.boolean(),
  workflow: z.array(z.strictObject({ title: required(70), description: text(400) })).max(6).optional(),
});

export const sectionKeys = ['work', 'experience', 'about', 'contact'] as const;

const presentationSchema = z.strictObject({
  theme: z.enum(['classic', 'immersive', 'executive', 'developer', 'creative', 'analyst', 'career', ...signatureThemeKeys]),
  defaultMode: z.enum(['theme', 'recruiter']),
  palette: z.enum(['ion', 'ultraviolet', 'tide']),
  motion: z.enum(['full', 'subtle', 'off']),
  projects: z.enum(['exhibition', 'gallery']),
  custom: z.strictObject({ accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), font: z.enum(['default','sans','serif','mono']), density: z.enum(['comfortable','compact']) }).optional(),
});
export type PresentationSettings = z.infer<typeof presentationSchema>;
export const themeSchema = presentationSchema.shape.theme;
export const defaultPresentation: PresentationSettings = {
  theme: 'classic', defaultMode: 'theme', palette: 'ion', motion: 'full', projects: 'exhibition',
};

export const contentSchema = z.strictObject({
  schemaVersion: z.literal(1),
  presentation: presentationSchema.optional(),
  resumePdf: z.strictObject({ id: z.uuid(), share: z.boolean() }).optional(),
  identity: z.strictObject({
    name: required(80),
    role: required(100),
    positioning: text(160),
    introduction: text(1200),
    avatar: altImage.optional(),
  }),
  contact: z.strictObject({
    email: z.union([z.literal(''), z.email().max(254)]),
    showEmail: z.boolean(),
    links: z.array(z.strictObject({ label: required(60), url: website })).max(8),
  }),
  availability: text(110),
  projects: z.array(project).max(12),
  experiences: z.array(z.strictObject({
    id: key, organisation: required(110), role: required(100), dates: text(80),
    contributions: z.array(required(500)).max(6),
    logoAssetId: assetId.optional(),
  })).max(12),
  capabilities: z.array(z.strictObject({
    id: key, label: required(80), skills: z.array(required(60)).max(12),
  })).max(8),
  education: z.array(z.strictObject({
    id: key, organisation: required(110), qualification: required(110), dates: text(80),
    description: text(600),
  })).max(8),
  certifications: z.array(required(120)).max(12).optional(),
  credentials: z.array(credentialSchema).max(12).optional(),
  about: text(1800),
  sections: z.array(z.strictObject({
    key: z.enum(sectionKeys),
    visible: z.boolean(),
  })).length(sectionKeys.length),
}).superRefine((content, context) => {
  function issue(path: string[], message: string) {
    context.addIssue({ code: 'custom', path, message });
  }

  if (new Set(content.sections.map((section) => section.key)).size !== sectionKeys.length) {
    issue(['sections'], 'Use each section exactly once.');
  }
  if (new Set(content.projects.map((item) => item.slug)).size !== content.projects.length) {
    issue(['projects'], 'Use a distinct URL slug for each project.');
  }
  for (const field of ['projects', 'experiences', 'capabilities', 'education'] as const) {
    if (new Set(content[field].map(({ id }) => id)).size !== content[field].length) {
      issue([field], 'Each entry needs a unique ID.');
    }
  }
  if (content.projects.filter((item) => item.featured).length > 3) {
    issue(['projects'], 'Feature up to three projects.');
  }
  if (content.credentials && new Set(content.credentials.map(({ id }) => id)).size !== content.credentials.length) {
    issue(['credentials'], 'Each certification needs a unique ID.');
  }
  if (new TextEncoder().encode(JSON.stringify(content)).length > 65_536) {
    issue([], 'Shorten this portfolio to save it within the 64 KiB content limit.');
  }
});

export type PortfolioContent = z.infer<typeof contentSchema>;

export function emptyPortfolio(name = '', role = ''): PortfolioContent {
  return {
    schemaVersion: 1,
    identity: { name, role, positioning: '', introduction: '' },
    contact: { email: '', showEmail: false, links: [] },
    availability: '',
    projects: [],
    experiences: [],
    capabilities: [],
    education: [],
    about: '',
    sections: sectionKeys.map((key) => ({ key, visible: true })),
  };
}

export function publicSnapshot(content: PortfolioContent): PortfolioContent {
  const visible = (key: typeof sectionKeys[number]) =>
    content.sections.some((section) => section.key === key && section.visible);

  return {
    ...content,
    resumePdf: content.resumePdf?.share ? content.resumePdf : undefined,
    projects: visible('work') ? content.projects : [],
    experiences: visible('experience') ? content.experiences : [],
    about: visible('about') ? content.about : '',
    capabilities: visible('about') ? content.capabilities : [],
    education: visible('about') ? content.education : [],
    certifications: visible('about') ? content.certifications : undefined,
    credentials: visible('about') ? content.credentials : undefined,
    contact: visible('contact')
      ? { ...content.contact, email: content.contact.showEmail ? content.contact.email : '' }
      : { email: '', showEmail: false, links: [] },
  };
}

export function ownerPreviewSnapshot(content: PortfolioContent): PortfolioContent {
  return { ...publicSnapshot(content), resumePdf: content.resumePdf };
}

export function assetReferences(content: PortfolioContent): { id: string; kind: AssetKind }[] {
  const images = new Set(content.projects.flatMap((project) => project.images.map(({ assetId }) => assetId)));
  if (content.identity.avatar) images.add(content.identity.avatar.assetId);
  for (const credential of content.credentials ?? []) {
    if (credential.image) images.add(credential.image.assetId);
  }
  const logos = new Set(content.experiences.flatMap(({ logoAssetId }) => logoAssetId ? [logoAssetId] : []));
  return [
    ...Array.from(images, (id) => ({ id, kind: 'image' as const })),
    ...Array.from(logos, (id) => ({ id, kind: 'logo' as const })),
  ];
}

export function assetIds(content: PortfolioContent): string[] {
  return [...new Set(assetReferences(content).map(({ id }) => id))];
}
