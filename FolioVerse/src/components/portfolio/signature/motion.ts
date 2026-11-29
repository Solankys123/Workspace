/* Progressive enhancement: all portfolio content is usable before this module runs. */
const mounted = new WeakMap<HTMLElement, () => void>();

function enhanceSignature(root: HTMLElement) {
  mounted.get(root)?.();
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let observer: IntersectionObserver | undefined;
  const animations = new Set<Animation>();

  function allowed() {
    return !reduced.matches && !document.documentElement.hasAttribute('data-reduce-motion') && root.dataset.signatureMotion !== 'off';
  }

  function configure() {
    observer?.disconnect();
    root.querySelectorAll('[data-sig-arrived]').forEach(node => node.removeAttribute('data-sig-arrived'));
    for (const animation of animations) animation.cancel();
    animations.clear();
    if (!allowed() || root.hasAttribute('data-signature-embedded') || typeof IntersectionObserver !== 'function') return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-sig-arrived', '');
        observer?.unobserve(entry.target);
      }
    }, { threshold: .06, rootMargin: '0px 0px -20px 0px' });
    root.querySelectorAll('[data-sig-reveal]').forEach(node => observer!.observe(node));
  }

  root.querySelectorAll<HTMLElement>('[data-sig-showcase]').forEach(showcase => {
    const slides = [...showcase.querySelectorAll<HTMLElement>('[data-sig-slide]')];
    const controls = showcase.querySelector<HTMLElement>('[data-sig-showcase-controls]');
    const choices = [...showcase.querySelectorAll<HTMLButtonElement>('[data-sig-slide-choice]')];
    const status = showcase.querySelector<HTMLElement>('[data-sig-slide-status]');
    if (slides.length < 2 || !controls || choices.length !== slides.length) return;
    controls.hidden = false;
    choices.forEach((choice, index) => choice.addEventListener('click', () => {
      for (const animation of animations) animation.cancel();
      animations.clear();
      slides.forEach((slide, position) => { slide.hidden = position !== index; });
      choices.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
      if (status) status.textContent = choice.getAttribute('aria-label')?.replace(/^Preview /,'Showing ') ?? '';
      if (allowed() && typeof slides[index].animate === 'function') {
        const animation = slides[index].animate([{ opacity: .3 }, { opacity: 1 }], { duration: root.dataset.signatureMotion === 'subtle' ? 180 : 350, easing: 'ease-out' });
        animations.add(animation);
        animation.addEventListener('finish', () => animations.delete(animation), { once: true });
      }
    }, { signal }));
  });

  root.querySelectorAll<HTMLElement>('[data-sig-work]').forEach(work => {
    const filters = work.querySelector<HTMLElement>('[data-sig-work-filter]');
    const status = work.querySelector<HTMLElement>('[data-sig-filter-status]');
    const buttons = [...work.querySelectorAll<HTMLButtonElement>('[data-sig-filter]')];
    const projects = [...work.querySelectorAll<HTMLElement>('[data-sig-project-tags]')];
    if (!filters || !buttons.length) return;
    filters.hidden = false;
    buttons.forEach(button => button.addEventListener('click', () => {
      const tag = button.dataset.sigFilter ?? '';
      let count = 0;
      projects.forEach(project => {
        let tags: string[] = [];
        try { tags = JSON.parse(project.dataset.sigProjectTags ?? '[]'); } catch { /* Content without tags stays in the full list. */ }
        const visible = !tag || tags.includes(tag);
        project.hidden = !visible;
        if (visible) count++;
      });
      buttons.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
      if (status) status.textContent = `${count} ${count === 1 ? 'project' : 'projects'}${tag ? ' using ' + button.textContent : ''}`;
    }, { signal }));
  });

  root.querySelectorAll<HTMLElement>('[data-sig-tilt]').forEach(panel => {
    let animation: Animation | undefined;
    const reset = () => { if (animation) { animation.cancel(); animations.delete(animation); } animation = undefined; };
    panel.addEventListener('pointermove', event => {
      if (!allowed() || root.dataset.signatureMotion !== 'full' || !finePointer.matches || root.hasAttribute('data-signature-embedded')) return;
      const rect = panel.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      reset();
      animation = panel.animate([{ transform: `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)` }], { duration: 180, fill: 'forwards', easing: 'ease-out' });
      animations.add(animation);
    }, { signal });
    panel.addEventListener('pointerleave', reset, { signal });
  });

  const preferences = new MutationObserver(configure);
  preferences.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduce-motion'] });
  preferences.observe(root, { attributes: true, attributeFilter: ['data-signature-motion'] });
  reduced.addEventListener('change', configure, { signal });
  configure();
  const cleanup = () => {
    controller.abort(); observer?.disconnect(); preferences.disconnect();
    for (const animation of animations) animation.cancel();
    animations.clear();
    root.querySelectorAll('[data-sig-arrived]').forEach(node => node.removeAttribute('data-sig-arrived'));
    mounted.delete(root);
  };
  mounted.set(root, cleanup);
  return cleanup;
}

export function mountSignatureMotion(scope: Document | HTMLElement = document) {
  const roots = [...scope.querySelectorAll<HTMLElement>('.sig-theme')];
  if (scope instanceof HTMLElement && scope.matches('.sig-theme')) roots.unshift(scope);
  const dispose = roots.map(enhanceSignature);
  return () => dispose.forEach(cleanup => cleanup());
}
