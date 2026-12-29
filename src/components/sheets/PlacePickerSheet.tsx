import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  MapPinOff,
  Plus,
  Search,
  Warehouse,
  X,
} from 'lucide-react';
import { Sheet, BottomSheetContent } from '@/components/ui/sheet';
import {
  IconBox,
  Panel,
  PrimaryButton,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { PlaceThumb } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import {
  getChildPlaces,
  getPlaceById,
  getPlaceParentPathString,
} from '@/domain/selectors';
import { matchesPlaceQuery } from '@/domain/search';
import { formatChildPlaces } from '@/domain/format';

interface PlacePickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedPlaceId: string | null;
  excludePlaceId?: string | null;
  allowUnplaced?: boolean;
  title?: string;
  onSelect: (placeId: string | null) => void;
}

export function PlacePickerSheet({
  open,
  onOpenChange,
  selectedPlaceId,
  excludePlaceId,
  allowUnplaced = true,
  title = 'Куда положить?',
  onSelect,
}: PlacePickerSheetProps) {
  const { state, showToast } = useGarage();
  const [query, setQuery] = useState('');
  const [browseTree, setBrowseTree] = useState(false);
  const [treeParentId, setTreeParentId] = useState<string | null>(null);

  const resetInternal = () => {
    setQuery('');
    setBrowseTree(false);
    setTreeParentId(null);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) resetInternal();
    onOpenChange(next);
  };

  const pick = (placeId: string | null) => {
    onSelect(placeId);
    handleOpenChange(false);
  };

  const recentPlaces = useMemo(() => {
    return state.recentPlaceIds
      .map((id) => getPlaceById(state.data, id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [state.data, state.recentPlaceIds]);

  const filteredPlaces = useMemo(() => {
    if (!query.trim()) return [];
    const exact: typeof state.data.places = [];
    const rest: typeof state.data.places = [];
    for (const p of state.data.places) {
      const m = matchesPlaceQuery(state.data, p, query);
      if (m.exactCode) exact.push(p);
      else if (m.matched) rest.push(p);
    }
    return [...exact, ...rest];
  }, [query, state.data]);

  const currentTreeParent = treeParentId
    ? getPlaceById(state.data, treeParentId) ?? null
    : null;
  const treeChildren = useMemo(
    () => getChildPlaces(state.data, treeParentId),
    [state.data, treeParentId]
  );

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <BottomSheetContent title={title} zIndexClass="z-[60]">
        {/* Search box */}
        <div className="flex items-center gap-[10px] h-[46px] bg-field rounded-[13px] px-[14px] text-muted">
          <Search size={20} strokeWidth={1.85} className="shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) setBrowseTree(false);
            }}
            placeholder="Код коробки или место"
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

        {query.trim() ? (
          <>
            <SectionCaption
              title={`Результаты · ${filteredPlaces.length}`}
            />
            {filteredPlaces.length > 0 ? (
              <Panel>
                {filteredPlaces.map((place) => {
                  const isExcluded =
                    excludePlaceId !== undefined && place.id === excludePlaceId;
                  const parentPath = getPlaceParentPathString(
                    state.data,
                    place.id
                  );
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => pick(place.id)}
                      className="sb-row sb-row-interactive min-h-[60px]"
                    >
                      <PlaceThumb place={place} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                          {place.name}
                        </div>
                        {parentPath ? (
                          <div className="text-[14px] text-muted mt-[2px] truncate">
                            {parentPath}
                          </div>
                        ) : null}
                      </div>
                      {isExcluded ? (
                        <span className="text-[12px] text-muted shrink-0">
                          Текущее
                        </span>
                      ) : selectedPlaceId === place.id ? (
                        <span className="text-[12px] font-semibold text-hot shrink-0">
                          Выбрано
                        </span>
                      ) : null}
                      <RowChevron />
                    </button>
                  );
                })}
              </Panel>
            ) : (
              <Panel className="p-4 text-center text-[14px] text-muted">
                Место не найдено
              </Panel>
            )}
          </>
        ) : browseTree ? (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                if (currentTreeParent) {
                  setTreeParentId(currentTreeParent.parentId);
                } else {
                  setBrowseTree(false);
                }
              }}
              className="flex items-center gap-1 min-h-[40px] -ml-1.5 text-[15px] font-medium text-ink"
            >
              <ChevronLeft size={20} strokeWidth={1.85} />
              <span>
                {currentTreeParent
                  ? currentTreeParent.parentId
                    ? getPlaceById(state.data, currentTreeParent.parentId)
                        ?.name ?? 'Все места'
                    : 'Все места'
                  : 'Назад к выбору'}
              </span>
            </button>

            <SectionCaption
              title={currentTreeParent ? currentTreeParent.name : 'Все места'}
            />

            <Panel>
              {currentTreeParent ? (
                <button
                  type="button"
                  onClick={() => pick(currentTreeParent.id)}
                  className="sb-row sb-row-interactive min-h-[60px]"
                >
                  <PlaceThumb place={currentTreeParent} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px]">
                      Выбрать «{currentTreeParent.name}»
                    </div>
                    <div className="text-[14px] text-muted mt-[2px]">
                      Положить сюда
                    </div>
                  </div>
                  <RowChevron />
                </button>
              ) : null}

              {treeChildren.map((child) => {
                const sub = getChildPlaces(state.data, child.id);
                const parentPath = getPlaceParentPathString(
                  state.data,
                  child.id
                );
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => {
                      if (sub.length > 0) {
                        setTreeParentId(child.id);
                      } else {
                        pick(child.id);
                      }
                    }}
                    className="sb-row sb-row-interactive min-h-[60px]"
                  >
                    <PlaceThumb place={child} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                        {child.name}
                      </div>
                      <div className="text-[14px] text-muted mt-[2px] truncate">
                        {sub.length > 0
                          ? formatChildPlaces(sub)
                          : parentPath || 'Коробка'}
                      </div>
                    </div>
                    <RowChevron />
                  </button>
                );
              })}
            </Panel>
          </div>
        ) : (
          <>
            {recentPlaces.length > 0 ? (
              <>
                <SectionCaption title="Недавние места" />
                <Panel>
                  {recentPlaces.map((place) => {
                    const parentPath = getPlaceParentPathString(
                      state.data,
                      place.id
                    );
                    const isSelected = selectedPlaceId === place.id;
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => pick(place.id)}
                        className="sb-row sb-row-interactive min-h-[60px]"
                      >
                        <PlaceThumb place={place} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                            {place.name}
                          </div>
                          {parentPath ? (
                            <div className="text-[14px] text-muted mt-[2px] truncate">
                              {parentPath}
                            </div>
                          ) : null}
                        </div>
                        {isSelected ? (
                          <span className="text-[12px] font-semibold text-hot shrink-0">
                            Выбрано
                          </span>
                        ) : null}
                        <RowChevron />
                      </button>
                    );
                  })}
                </Panel>
              </>
            ) : null}

            <SectionCaption title="Другие варианты" />
            <Panel>
              <button
                type="button"
                onClick={() => {
                  setBrowseTree(true);
                  setTreeParentId(null);
                }}
                className="sb-row sb-row-interactive min-h-[60px]"
              >
                <IconBox>
                  <Warehouse size={22} strokeWidth={1.85} />
                </IconBox>
                <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
                  Все места
                </div>
                <RowChevron />
              </button>

              {allowUnplaced ? (
                <button
                  type="button"
                  onClick={() => pick(null)}
                  className="sb-row sb-row-interactive min-h-[60px]"
                >
                  <IconBox>
                    <MapPinOff size={22} strokeWidth={1.85} />
                  </IconBox>
                  <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
                    Пока без адреса
                  </div>
                  {selectedPlaceId === null ? (
                    <span className="text-[12px] font-semibold text-hot shrink-0">
                      Выбрано
                    </span>
                  ) : null}
                  <RowChevron />
                </button>
              ) : null}
            </Panel>

            <div className="mt-[15px]">
              <PrimaryButton
                variant="alt"
                onClick={() =>
                  showToast('Создание мест доступно на следующем этапе (М1)')
                }
              >
                <Plus size={20} strokeWidth={1.85} />
                Создать место
              </PrimaryButton>
            </div>
          </>
        )}
      </BottomSheetContent>
    </Sheet>
  );
}
