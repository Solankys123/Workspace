function selectSkills(root: HTMLElement, signal: AbortSignal) {
  const universe = root.querySelector<HTMLElement>('[data-im-skills]');
  if (!universe) return;
  const choices = [...universe.querySelectorAll<HTMLButtonElement>('[data-im-skill]')];
  const projects = [...root.querySelectorAll<HTMLElement>('[data-project]')];
  const feedback = universe.querySelector<HTMLElement>('[data-im-feedback]');
  const first = universe.querySelector<HTMLElement>('[data-im-skill-status]');
  const links = universe.querySelector<HTMLElement>('[data-im-related]');
  const clear = universe.querySelector<HTMLButtonElement>('[data-im-clear]');
  if (!feedback || !first || !links || !clear) return;
  let last: HTMLButtonElement | undefined;

  function select(choice?: HTMLButtonElement) {
    last = choice ?? last;
    const matching = new Set(choice?.dataset.imMatches?.split(' ') ?? []);
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
    for (const project of projects) project.toggleAttribute('data-im-match', matching.has(project.dataset.project ?? ''));
    feedback!.hidden = !choice;
    first!.textContent = choice ? 'Projects using ' + choice.dataset.imSkill : '';
    links!.replaceChildren();
    if (!choice) return;
    for (const project of projects.filter(({ dataset }) => matching.has(dataset.project ?? ''))) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + project.id;
      link.textContent = project.querySelector('h3')?.textContent ?? '';
      row.appendChild(link);
      links!.appendChild(row);
    }
  }
  for (const choice of choices) {
    choice.hidden = false;
    const fallback = choice.parentElement?.querySelector<HTMLElement>('[data-im-skill-static]');
    if (fallback) fallback.hidden = true;
    choice.addEventListener('click', () => select(choice.getAttribute('aria-pressed') === 'true' ? undefined : choice), { signal });
  }
  clear.addEventListener('click', () => { select(); last?.focus(); }, { signal });
}

function enhance(root: HTMLElement) {
  const controller = new AbortController();
  const { signal } = controller;
  selectSkills(root, signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lite = matchMedia('(max-width: 600px), (pointer: coarse)');
  const embedded = root.hasAttribute('data-im-embedded');
  const progress = root.querySelector<HTMLProgressElement>('.im-progress');
  const timeline = root.querySelector<HTMLElement>('[data-im-timeline]');
  const visual = root.querySelector<HTMLElement>('[data-im-visual]');
  const canvas = visual?.querySelector('canvas');
  let reading = 0;
  let generation = 0;
  let stopOrbit: (() => void) | undefined;
  let lazy: IntersectionObserver | undefined;
  let reveal: IntersectionObserver | undefined;

  function updateReading() {
    reading = 0;
    if (progress) {
      const bounds = root.getBoundingClientRect();
      const distance = bounds.height - innerHeight;
      progress.value = distance > 0 ? Math.min(100, Math.max(0, -100 * bounds.top / distance)) : 0;
    }
    if (timeline && root.hasAttribute('data-im-enhanced')) {
      const bounds = timeline.getBoundingClientRect();
      const travel = Math.max(0, Math.min(1, (innerHeight * .68 - bounds.top) / Math.max(1, bounds.height)));
      timeline.style.setProperty('--im-travel', String(travel));
    }
  }
  function track() { if (!reading) reading = requestAnimationFrame(updateReading); }

  function configure() {
    generation++;
    reveal?.disconnect();
    lazy?.disconnect();
    stopOrbit?.();
    stopOrbit = undefined;
    const enabled = root.dataset.motion !== 'off' && !reduced.matches && !document.documentElement.hasAttribute('data-reduce-motion');
    root.toggleAttribute('data-im-enhanced', enabled);
    if (visual) visual.dataset.webgl = 'fallback';
    if (!enabled) {
      timeline?.style.removeProperty('--im-travel');
      root.querySelectorAll('.im-reveal-active').forEach((node) => node.classList.remove('im-reveal-active'));
      return;
    }
    if (typeof IntersectionObserver !== 'function') return;
    const subtle = root.dataset.motion === 'subtle';
    if (!subtle && !embedded) {
      reveal = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('im-reveal-active');
          observer.unobserve(entry.target);
        }
      }, { threshold: .14 });
      root.querySelectorAll('[data-im-reveal]').forEach((node) => reveal!.observe(node));
    }
    if (!visual || !canvas || lite.matches || (navigator.hardwareConcurrency || 4) < 4 || typeof ResizeObserver !== 'function') return;
    const token = generation;
    lazy = new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting || entry.boundingClientRect.width < 200) return;
      observer.disconnect();
      void import('./orbit').then(({ mountOrbit }) => {
        if (!signal.aborted && token === generation) stopOrbit = mountOrbit(canvas, visual, root.dataset.palette ?? 'ion', subtle);
      }).catch(() => { visual.dataset.webgl = 'fallback'; });
    }, { rootMargin: '80px' });
    lazy.observe(visual);
    track();
  }

  if (!embedded) {
    addEventListener('scroll', track, { passive: true, signal });
    addEventListener('resize', track, { signal });
    track();
  }
  for (const button of root.querySelectorAll<HTMLElement>('[data-im-magnet]')) {
    button.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || lite.matches || root.dataset.motion !== 'full' || !root.hasAttribute('data-im-enhanced')) return;
      const rect = button.getBoundingClientRect();
      button.style.setProperty('--im-x', (event.clientX - rect.left - rect.width / 2) * .11 + 'px');
      button.style.setProperty('--im-y', (event.clientY - rect.top - rect.height / 2) * .16 + 'px');
    }, { signal });
    button.addEventListener('pointerleave', () => {
      button.style.removeProperty('--im-x');
      button.style.removeProperty('--im-y');
    }, { signal });
  }
  reduced.addEventListener('change', configure, { signal });
  lite.addEventListener('change', configure, { signal });
  const observer = new MutationObserver(configure);
  observer.observe(document.documentElement, { attributeFilter: ['data-reduce-motion'] });
  configure();
  return () => {
    controller.abort();
    stopOrbit?.();
    lazy?.disconnect();
    reveal?.disconnect();
    observer.disconnect();
    cancelAnimationFrame(reading);
  };
}

export function mountPortfolioMotion(container: Document | HTMLElement = document) {
  const cleanups = [...container.querySelectorAll<HTMLElement>('[data-folioverse-immersive]')].map(enhance);
  return () => cleanups.forEach((cleanup) => cleanup());
}
