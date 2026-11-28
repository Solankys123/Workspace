type LineIconName = 'arrow' | 'right' | 'down' | 'left' | 'menu' | 'close' | 'star' | 'lock' | 'book' | 'link' | 'linkedin';
type IconName = LineIconName | 'github';

const paths: Record<LineIconName, string> = {
  arrow: 'M5 15 15 5M5 5h10v10',
  right: 'M3 10h14m-5-5 5 5-5 5',
  down: 'M10 3v14m-5-5 5 5 5-5',
  left: 'M17 10H3m5-5-5 5 5 5',
  menu: 'M3 6h14M3 10h14M3 14h14',
  close: 'm5 5 10 10m0-10L5 15',
  star: 'M10 1v18M1 10h18M4 4l12 12m0-12L4 16',
  lock: 'M5 9h10v8H5zm2 0V6a3 3 0 0 1 6 0v3',
  book: 'M3 4h6l1 2 1-2h6v12h-6l-1 1-1-1H3zM10 6v10',
  link: 'M8 7l2-2a3 3 0 0 1 5 5l-2 2M7 8l-2 2a3 3 0 0 0 5 5l2-2m-4-1 4-4',
  linkedin: 'M4.5 2.5h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM6.5 8.5v5.5m0-8v.1m3.5 2.4v5.5m0-3.5a2 2 0 0 1 4 0V14',
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  if (name === 'github') return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.5-.29-5.12-1.25-5.12-5.56 0-1.23.44-2.23 1.15-3.02-.11-.29-.5-1.43.11-2.98 0 0 .94-.3 3.09 1.15a10.75 10.75 0 0 1 5.63 0c2.15-1.45 3.09-1.15 3.09-1.15.61 1.55.22 2.69.11 2.98.71.79 1.15 1.8 1.15 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.03.76 2.08v3.11c0 .3.2.65.77.54A11.25 11.25 0 0 0 12 .75Z" />
  </svg>;
  return <svg aria-hidden="true" className={className} viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
