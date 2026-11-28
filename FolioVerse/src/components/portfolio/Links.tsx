import type { ReactNode } from 'react';
import type { PortfolioContent } from '../../shared/schema';
import { Icon } from './Icons';

type Social = PortfolioContent['contact']['links'][number];
type Project = PortfolioContent['projects'][number];

export function safeExternal(url: string) {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && !parsed.username && !parsed.password ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export function publicSocialLinks(content: PortfolioContent) {
  if (!content.sections.some(({ key, visible }) => key === 'contact' && visible)) return [];
  return content.contact.links.filter(({ label, url }) => label && safeExternal(url));
}

export function ExternalLink({ url, children, className }: { url: string; children: ReactNode; className?: string }) {
  const href = safeExternal(url);
  return href ? <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<Icon name="arrow" /></a> : null;
}

function socialIcon(href: string) {
  const host = new URL(href).hostname.toLowerCase();
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'linkedin';
  if (host === 'github.com' || host === 'www.github.com') return 'github';
  return 'link';
}

export function SocialLinks({ links, interactive }: { links: Social[]; interactive: boolean }) {
  if (!links.length) return null;
  const items = <ul className="pf-social-links">
    {links.map(({ label, url }, index) => {
      const href = safeExternal(url);
      if (!href) return null;
      const icon = socialIcon(href);
      const text = <><Icon name={icon} /><span>{label}</span></>;
      return <li key={index}>{interactive
        ? <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>
        : <span>{text}</span>}
      </li>;
    })}
  </ul>;
  return interactive ? <nav className="pf-social" aria-label="Social links">{items}</nav> : <div className="pf-social">{items}</div>;
}

export function ProjectLinks({ project, className = '' }: { project: Project; className?: string }) {
  const projectUrl = safeExternal(project.sourceUrl);
  const demoUrl = safeExternal(project.liveUrl);
  if (!projectUrl && !demoUrl) return null;
  return <div className={'pf-outbound' + (className ? ' ' + className : '')}>
    <ExternalLink className="pf-outbound-demo" url={demoUrl ?? ''}><Icon name="link" /> Live demo</ExternalLink>
    <ExternalLink url={projectUrl ?? ''}><Icon name={projectUrl && socialIcon(projectUrl) === "github" ? "github" : "link"} />{projectUrl && socialIcon(projectUrl) === "github" ? "GitHub / Source code" : "Project / Source link"}</ExternalLink>
  </div>;
}
