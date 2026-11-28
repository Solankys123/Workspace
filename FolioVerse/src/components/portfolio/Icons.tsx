type IconName = 'arrow' | 'right' | 'down' | 'left' | 'menu' | 'close' | 'star' | 'lock' | 'book' | 'link';

const paths: Record<IconName, string> = {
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
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
