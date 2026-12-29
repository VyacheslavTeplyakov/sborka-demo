import { useMemo } from 'react';
import { MapPinOff, ScanBarcode, Search, X } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  IconBox,
  Panel,
  Pill,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { PlaceThumb } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import {
  getChildPlaces,
  getPlaceById,
  getPlaceDistinctPartCount,
  getPlaceParentPathString,
} from '@/domain/selectors';
import { matchesPlaceQuery } from '@/domain/search';
import { formatChildPlaces } from '@/domain/format';

export function StorageScreen() {
  const { state, navigate, setStorageQuery, showToast } = useGarage();
  const query = state.storageQuery;

  const recentPlaces = useMemo(
    () =>
      state.recentPlaceIds
        .map((id) => getPlaceById(state.data, id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [state.data, state.recentPlaceIds]
  );

  const rootPlaces = useMemo(
    () => getChildPlaces(state.data, null),
    [state.data]
  );

  const unplacedCount = getPlaceDistinctPartCount(state.data, null);

  const searchMatches = useMemo(() => {
    if (!query.trim()) return [];
    const exact: typeof state.data.places = [];
    const rest: typeof state.data.places = [];
    for (const p of state.data.places) {
      const m = matchesPlaceQuery(state.data, p, query);
      if (m.exactCode) exact.push(p);
      else if (m.matched) rest.push(p);
    }
    return [...exact, ...rest];
  }, [state.data, query]);

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-center justify-between h-[60px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Хранение
        </h1>
        <button
          type="button"
          onClick={() =>
            showToast('Сканер QR-наклеек появится на этапе М1')
          }
          aria-label="Сканировать QR-код"
          className="w-[44px] h-[44px] rounded-full bg-surface flex items-center justify-center text-ink active:scale-95"
        >
          <ScanBarcode size={22} strokeWidth={1.85} />
        </button>
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-[10px] h-[46px] mt-[6px] rounded-[13px] bg-field px-[14px] text-muted">
        <Search size={21} strokeWidth={1.85} className="shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setStorageQuery(e.target.value)}
          placeholder="Код коробки или место"
          aria-label="Поиск места хранения"
          className="flex-1 bg-transparent text-[16px] text-ink placeholder:text-muted outline-none min-w-0"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setStorageQuery('')}
            aria-label="Очистить"
            className="text-muted p-1 -mr-1"
          >
            <X size={18} strokeWidth={1.85} />
          </button>
        ) : null}
      </div>

      {query.trim() ? (
        <>
          <SectionCaption title={`Найдено · ${searchMatches.length}`} />
          {searchMatches.length > 0 ? (
            <Panel>
              {searchMatches.map((place) => {
                const count = getPlaceDistinctPartCount(state.data, place.id);
                const parentPath = getPlaceParentPathString(
                  state.data,
                  place.id
                );
                const children = getChildPlaces(state.data, place.id);
                return (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() =>
                      navigate({ kind: 'place', placeId: place.id })
                    }
                    className="sb-row sb-row-interactive"
                  >
                    <PlaceThumb place={place} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                        {place.name}
                      </div>
                      <div className="text-[14px] text-muted mt-[3px] truncate">
                        {parentPath || formatChildPlaces(children)}
                      </div>
                    </div>
                    {place.code ? (
                      <div className="text-[16px] font-bold tabular-nums shrink-0">
                        {count} поз.
                      </div>
                    ) : null}
                    <RowChevron />
                  </button>
                );
              })}
            </Panel>
          ) : (
            <Panel className="p-5 text-center text-[14px] text-muted">
              Места по запросу «{query.trim()}» не найдены
            </Panel>
          )}
        </>
      ) : (
        <>
          {/* Recent boxes */}
          {recentPlaces.length > 0 ? (
            <>
              <SectionCaption title="Недавние места" />
              <Panel>
                {recentPlaces.map((place) => {
                  const count = getPlaceDistinctPartCount(state.data, place.id);
                  const parentPath = getPlaceParentPathString(
                    state.data,
                    place.id
                  );
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() =>
                        navigate({ kind: 'place', placeId: place.id })
                      }
                      className="sb-row sb-row-interactive"
                    >
                      <PlaceThumb place={place} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                          {place.name}
                        </div>
                        {parentPath ? (
                          <div className="text-[14px] text-muted mt-[3px] truncate">
                            {parentPath}
                          </div>
                        ) : null}
                      </div>
                      <div className="text-[16px] font-bold tabular-nums shrink-0">
                        {count} поз.
                      </div>
                      <RowChevron />
                    </button>
                  );
                })}
              </Panel>
            </>
          ) : null}

          {/* All places tree + Unplaced */}
          <SectionCaption
            title="Все места"
            actionLabel="Добавить"
            onAction={() =>
              showToast('Создание новых мест доступно на этапе М1')
            }
          />
          <Panel>
            {rootPlaces.map((place) => {
              const children = getChildPlaces(state.data, place.id);
              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() =>
                    navigate({ kind: 'place', placeId: place.id })
                  }
                  className="sb-row sb-row-interactive"
                >
                  <PlaceThumb place={place} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                      {place.name}
                    </div>
                    <div className="text-[14px] text-muted mt-[3px]">
                      {formatChildPlaces(children)}
                    </div>
                  </div>
                  <RowChevron />
                </button>
              );
            })}

            <button
              type="button"
              onClick={() =>
                navigate({ kind: 'place', placeId: 'unplaced' })
              }
              className="sb-row sb-row-interactive"
            >
              <IconBox>
                <MapPinOff size={22} strokeWidth={1.85} />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25]">
                  Без адреса
                </div>
                <div className="text-[14px] text-muted mt-[3px]">
                  Общий запас
                </div>
              </div>
              <Pill tone={unplacedCount > 0 ? 'hot' : 'neutral'}>
                {unplacedCount} поз.
              </Pill>
              <RowChevron />
            </button>
          </Panel>

          <p className="text-[14px] leading-[1.45] text-muted px-[3px] pt-[15px]">
            Перенеси коробку целиком, чтобы обновить адрес у всех деталей
            внутри.
          </p>
        </>
      )}
    </AppShell>
  );
}
