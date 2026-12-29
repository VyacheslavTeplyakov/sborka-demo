import { cn } from '@/lib/utils';
import type { PhotoKey } from '@/domain/types';
import w124Photo from '@/assets/w124-500e.jpg';

interface SpritePhotoProps {
  photo: PhotoKey;
  variant?: 'hero' | 'thumb';
  badge?: string;
  className?: string;
  alt?: string;
}

export function SpritePhoto({
  photo,
  variant = 'hero',
  badge,
  className,
  alt,
}: SpritePhotoProps) {
  return (
    <div
      role={alt ? 'img' : undefined}
      aria-label={alt}
      className={cn(
        'sprite-frame shrink-0',
        variant === 'thumb'
          ? 'sprite-thumb w-[54px] h-[54px] rounded-[11px]'
          : 'w-full rounded-[15px]',
        className
      )}
    >
      {photo === 'w124' ? (
        <img
          src={w124Photo}
          alt={alt ?? 'Mercedes W124 500E'}
          className="absolute inset-0 w-full h-full object-cover object-[50%_58%]"
        />
      ) : (
        <div className={cn('sprite-img', `sprite-${photo}`)} />
      )}
      {badge && (
        <span className="absolute left-3 top-3 px-[9px] py-[5px] rounded-[7px] bg-[#161717]/70 text-white font-mono text-[13px] font-semibold leading-none tracking-[0.4px] tabular-nums">
          {badge}
        </span>
      )}
    </div>
  );
}
