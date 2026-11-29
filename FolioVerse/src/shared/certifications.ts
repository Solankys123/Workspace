import type { Credential, PortfolioContent } from './schema';

export type { Credential } from './schema';

export function isCertificationGroup(label: string) {
  return /^(?:professional )?(?:certifications?|credentials)$/i.test(label.trim());
}

export function certificationNameKey(value: string) {
  return value.trim().toLocaleLowerCase('en-US');
}

/** Read legacy names without mutating stored drafts or published snapshots. */
export function legacyCertifications(content: PortfolioContent) {
  const names = [...(content.certifications ?? []), ...content.capabilities
    .filter(({ label }) => isCertificationGroup(label)).flatMap(({ skills }) => skills)];
  const seen = new Set((content.credentials ?? []).map(({ name }) => certificationNameKey(name)));
  return names.filter((name) => {
    const key = certificationNameKey(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Structured cards first, followed by the original text-only credentials. */
export function portfolioCredentials(content: PortfolioContent): Credential[] {
  return [
    ...(content.credentials ?? []),
    ...legacyCertifications(content).map((name, index) => ({ id: `legacy-certificate-${index}`, name })),
  ];
}
