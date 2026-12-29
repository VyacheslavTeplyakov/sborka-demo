import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Sheet, BottomSheetContent } from '@/components/ui/sheet';
import {
  Panel,
  Pill,
  PrimaryButton,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { PartThumb } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import {
  getNeedStats,
  getPlaceById,
  getProjectForCategory,
} from '@/domain/selectors';
import { matchesPartQuery } from '@/domain/search';
import { shortProjectName } from '@/domain/format';

interface AddToBoxSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeId: string;
  onSelectExisting: (partId: string, needId: string | null) => void;
  onCreateNew: () => void;
}

export function AddToBoxSheet({
  open,
  onOpenChange,
  placeId,
  onSelectExisting,
  onCreateNew,
}: AddToBoxSheetProps) {
  const { state } = useGarage();
  const [query, setQuery] = useState('');
  const place = getPlaceById(state.data, placeId);
  const placeLabel = place?.code ?? place?.name ?? 'место';

  const entries = useMemo(() => {
    const list: Array<{
      key: string;
      partId: string;
      needId: string | null;
      subtitle: string;
      badge?: { text: string; tone: 'hot' | 'ok' | 'neutral' };
    }> = [];

    for (const part of state.data.parts) {
      if (query.trim() && !matchesPartQuery(part, query)) continue;
      const needs = state.data.needs.filter((n) => n.partId === part.id);
      if (needs.length > 0) {
        for (const n of needs) {
          const stats = getNeedStats(state.data, n.id);
          const proj = getProjectForCategory(state.data, n.categoryId);
          list.push({
            key: `n:${n.id}`,
            partId: part.id,
            needId: n.id,
            subtitle: `${proj ? shortProjectName(proj) : ''} · ${stats.have} из ${n.qty}`,
            badge:
              stats.deficit > 0
                ? { text: `−${stats.deficit}`, tone: 'hot' }
                : { text: `${stats.have} из ${n.qty}`, tone: 'ok' },
          });
        }
      } else {
        list.push({
          key: `p:${part.id}`,
          partId: part.id,
          needId: null,
          subtitle: 'Без проекта',
        });
      }
    }
    return list;
  }, [state.data, query]);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
    >
      <BottomSheetContent title={`Добавить в ${placeLabel}`}>
        <PrimaryButton
          onClick={() => {
            onOpenChange(false);
            onCreateNew();
          }}
        >
          <Plus size={20} strokeWidth={1.85} />
          Создать новую деталь
        </PrimaryButton>

        <div className="mt-4 flex items-center gap-[10px] h-[46px] bg-field rounded-[13px] px-[14px] text-muted">
          <Search size={20} strokeWidth={1.85} className="shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Выбрать существующую деталь"
            className="flex-1 bg-transparent text-[16px] text-ink placeholder:text-muted outline-none min-w-0"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить"
              className="text-muted p-1"
            >
              <X size={18} strokeWidth={1.85} />
            </button>
          ) : null}
        </div>

        <SectionCaption title={`Существующие позиции · ${entries.length}`} />

        {entries.length > 0 ? (
          <Panel>
            {entries.map((entry) => {
              const part = state.data.parts.find((p) => p.id === entry.partId)!;
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    setQuery('');
                    onSelectExisting(entry.partId, entry.needId);
                  }}
                  className="sb-row sb-row-interactive min-h-[60px]"
                >
                  <PartThumb part={part} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                      {part.name}
                    </div>
                    <div className="text-[14px] text-muted mt-[2px] truncate">
                      {entry.subtitle}
                    </div>
                  </div>
                  {entry.badge ? (
                    <Pill tone={entry.badge.tone}>{entry.badge.text}</Pill>
                  ) : null}
                  <RowChevron />
                </button>
              );
            })}
          </Panel>
        ) : (
          <Panel className="p-4 text-center text-[14px] text-muted">
            Ничего не найдено
          </Panel>
        )}
      </BottomSheetContent>
    </Sheet>
  );
}
