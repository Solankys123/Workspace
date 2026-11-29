import { Icon } from './Icons';

export function Brand() {
  return <a className="fv-brand" href="/" aria-label="FolioVerse home"><img src="/brand/mark.svg" alt="" width="34" height="34" /><span>FolioVerse<span className="fv-brand-dot">.</span></span></a>;
}

export function PlatformHeader() {
  return (
    <header className="fv-platform-header">
      <div className="wrap fv-platform-header-inner">
        <Brand />
        <nav className="fv-platform-nav" aria-label="Main navigation">
          <a className="fv-nav-link" href="/themes">Themes</a>
          <a className="fv-nav-link" href="/demo">View demo</a>
          <a className="fv-nav-link" href="/studio">Studio</a>
          <a className="fv-button fv-button-dark fv-header-cta" href="/create">Create portfolio <Icon name="arrow" /></a>
        </nav>
        <details className="public-menu fv-platform-menu">
          <summary aria-label="Menu"><Icon name="menu" className="menu-open-icon" /><Icon name="close" className="menu-close-icon" /></summary>
          <nav aria-label="Mobile navigation">
            <a href="/themes">Themes</a>
            <a href="/demo">View demo <Icon name="arrow" /></a>
            <a href="/studio">Studio <Icon name="arrow" /></a>
            <a href="/create">Create portfolio <Icon name="arrow" /></a>
          </nav>
        </details>
      </div>
    </header>
  );
}

export function PlatformFooter() {
  return (
    <footer className="fv-platform-footer">
      <div className="wrap fv-platform-footer-inner">
        <Brand />
        <nav aria-label="Footer navigation">
          <a href="/themes">Themes</a>
          <a href="/demo">View demo</a>
          <a href="/recover">Recover access</a>
          <button data-motion-toggle="" type="button" hidden>Reduce motion</button>
        </nav>
      </div>
    </footer>
  );
}

export function Unavailable() {
  return (
    <>
      <PlatformHeader />
      <main id="main-content" className="wrap fv-unavailable">
        <p className="fv-eyebrow">Portfolio unavailable</p>
        <h1>This page is unavailable.</h1>
        <p>The link may have changed or the portfolio may be private.</p>
        <a className="fv-button fv-button-dark" href="/"><Icon name="left" /> Back to FolioVerse</a>
      </main>
      <PlatformFooter />
    </>
  );
}
