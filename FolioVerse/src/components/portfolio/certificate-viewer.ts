/** Delegation also supports cards mounted by the Studio preview after page load. */
export function mountCertificateViewer() {
  const openers = new WeakMap<HTMLDialogElement, HTMLAnchorElement>();
  const initialized = new WeakSet<HTMLDialogElement>();
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-certificate-open]');
    if (link) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const dialog = link.closest('.fv-credential-card')?.querySelector<HTMLDialogElement>('.fv-certificate-dialog');
      const image = dialog?.querySelector<HTMLImageElement>('[data-certificate-full]');
      if (!dialog || !image || typeof dialog.showModal !== 'function') return;
      event.preventDefault();
      image.src = link.href;
      dialog.removeAttribute('data-zoom');
      dialog.querySelector('[data-certificate-zoom]')?.setAttribute('aria-pressed', 'false');
      openers.set(dialog, link);
      if (!initialized.has(dialog)) {
        dialog.addEventListener('close', () => {
          image.removeAttribute('src');
          openers.get(dialog)?.focus();
        });
        initialized.add(dialog);
      }
      if (!dialog.open) dialog.showModal();
      return;
    }
    const dialog = event.target.closest<HTMLDialogElement>('.fv-certificate-dialog');
    if (!dialog) return;
    if (event.target.closest('[data-certificate-close]')) dialog.close();
    const zoom = event.target.closest<HTMLButtonElement>('[data-certificate-zoom]');
    if (zoom) {
      const expanded = dialog.getAttribute('data-zoom') !== 'true';
      dialog.setAttribute('data-zoom', String(expanded));
      zoom.setAttribute('aria-pressed', String(expanded));
    }
  });
}
