import {
  Box,
  Cable,
  CarFront,
  Cog,
  Disc,
  Gauge,
  GripHorizontal,
  Layers,
  Lightbulb,
  MapPinOff,
  Package,
  PanelLeft,
  SlidersHorizontal,
  Spline,
  Warehouse,
  Zap,
} from 'lucide-react';
import type { Category, Part, Place } from '@/domain/types';
import { SpritePhoto } from './SpritePhoto';

export function CategoryIcon({
  category,
  size = 22,
}: {
  category: Category;
  size?: number;
}) {
  const id = category.id.toLowerCase();
  const name = category.name.toLowerCase();

  if (id === 'lights' || name.includes('оптик') || name.includes('свет')) {
    return <Lightbulb size={size} strokeWidth={1.85} />;
  }
  if (id === 'engine' || name.includes('двигат')) {
    return <Cog size={size} strokeWidth={1.85} />;
  }
  if (id === 'brakes' || name.includes('тормоз')) {
    return <Disc size={size} strokeWidth={1.85} />;
  }
  if (id === 'cabin' || name.includes('салон')) {
    return <SlidersHorizontal size={size} strokeWidth={1.85} />;
  }
  if (id.includes('susp') || name.includes('подвеск')) {
    return <Gauge size={size} strokeWidth={1.85} />;
  }
  if (id === 'body' || id.includes('body') || name.includes('кузов')) {
    return <CarFront size={size} strokeWidth={1.85} />;
  }
  return <Layers size={size} strokeWidth={1.85} />;
}

export function PartIcon({ part, size = 22 }: { part: Part; size?: number }) {
  const id = part.id.toLowerCase();
  const name = part.name.toLowerCase();

  if (id === 'panel' || name.includes('карта')) {
    return <PanelLeft size={size} strokeWidth={1.85} />;
  }
  if (id === 'handle' || name.includes('ручка')) {
    return <GripHorizontal size={size} strokeWidth={1.85} />;
  }
  if (id === 'seal' || name.includes('уплотнител')) {
    return <Spline size={size} strokeWidth={1.85} />;
  }
  if (id === 'w124_harness' || name.includes('коса') || name.includes('проводк')) {
    return <Cable size={size} strokeWidth={1.85} />;
  }
  if (id === 'w124_cap' || name.includes('трамбл')) {
    return <Zap size={size} strokeWidth={1.85} />;
  }
  if (id === 'w124_fender' || name.includes('крыло')) {
    return <CarFront size={size} strokeWidth={1.85} />;
  }
  if (id === 'w124_sphere' || name.includes('гидросфер')) {
    return <Gauge size={size} strokeWidth={1.85} />;
  }
  if (id === 'lamp' || name.includes('фонар') || name.includes('фар')) {
    return <Lightbulb size={size} strokeWidth={1.85} />;
  }
  if (id === 'oil' || name.includes('фильтр')) {
    return <Cog size={size} strokeWidth={1.85} />;
  }
  if (id === 'pad' || name.includes('колодк')) {
    return <Disc size={size} strokeWidth={1.85} />;
  }
  return <Box size={size} strokeWidth={1.85} />;
}

export function PartThumb({ part }: { part: Part }) {
  if (part.photo) {
    return <SpritePhoto photo={part.photo} variant="thumb" alt={part.name} />;
  }
  return (
    <div className="w-[40px] h-[40px] rounded-[11px] bg-paper flex items-center justify-center text-ink shrink-0">
      <PartIcon part={part} />
    </div>
  );
}

export function PlaceThumb({
  place,
  inPanel = true,
}: {
  place: Place | null;
  inPanel?: boolean;
}) {
  if (place?.photo) {
    return <SpritePhoto photo={place.photo} variant="thumb" alt={place.name} />;
  }
  const bg = inPanel ? 'bg-paper' : 'bg-field';
  if (!place) {
    return (
      <div
        className={`w-[40px] h-[40px] rounded-[11px] ${bg} flex items-center justify-center text-ink shrink-0`}
      >
        <MapPinOff size={22} strokeWidth={1.85} />
      </div>
    );
  }
  const lower = place.name.toLowerCase();
  const Icon = lower.startsWith('гараж')
    ? Warehouse
    : lower.startsWith('стеллаж')
      ? Layers
      : Package;

  return (
    <div
      className={`w-[40px] h-[40px] rounded-[11px] ${bg} flex items-center justify-center text-ink shrink-0`}
    >
      <Icon size={22} strokeWidth={1.85} />
    </div>
  );
}
