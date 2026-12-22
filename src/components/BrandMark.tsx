import { useState } from 'react';
import { Car } from 'lucide-react';
import { sanitizeImageUrl } from '../lib/format';

interface BrandMarkProps {
  name: string;
  brandColor?: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ name, brandColor = '#1D4ED8', logoUrl, size = 'md' }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeLogo = sanitizeImageUrl(logoUrl);
  const sizeClass =
    size === 'sm' ? 'w-7 h-7 text-xs' : size === 'lg' ? 'w-11 h-11 text-base' : 'w-8 h-8 text-xs';
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const initials = (name || 'V')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (safeLogo && !imgFailed) {
    return (
      <img
        src={safeLogo}
        alt={`Logo ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-lg object-cover border border-slate-200 bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: brandColor || '#1D4ED8' }}
      className={`${sizeClass} rounded-lg text-white font-display font-bold flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {initials || <Car className={iconClass} />}
    </div>
  );
}
