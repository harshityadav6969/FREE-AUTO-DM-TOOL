import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export const BRAND = 'Murmur';

export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return <img src="/murmur-icon.svg" alt="" className={cn('shrink-0 drop-shadow-[0_6px_18px_rgba(30,155,255,0.45)] rounded-[22%]', className)} />;
}

export default function Logo({ to = '/', className = '' }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="font-display text-[26px] leading-none text-ink">{BRAND}</span>
    </Link>
  );
}
