import { useEffect, useMemo, useRef, useState } from 'react';
import { History, MapPin, Plus, ScanText, Search, X, XCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  ChipStrip,
  IconBox,
  Panel,
  Pill,
  PrimaryButton,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { PartThumb, PlaceThumb } from '@/components/media/ItemIcons';
import { SkuScannerSheet } from '@/components/sheets/SkuScannerSheet';
import { useGarage } from '@/store/GarageContext';
import { searchGarage } from '@/domain/search';
import {
  getPlaceDistinctPartCount,
  getPlaceParentPathString,
} from '@/domain/selectors';
import { chipProjectName, shortProjectName } from '@/domain/format';

export function SearchScreen() {
  const {
    state,
    goBack,
    navigate,
    openNewPart,
    setSearchQuery,
    setSearchScope,
    addRecentSearch,
    clearRecentSearches,
  } = useGarage();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const query = state.searchQuery;
  const trimmed = query.trim();

  const scopeChips = useMemo(
    () => [
      { id: 'all', label: 'Весь гараж' },
      ...state.data.projects.map((p) => ({
        id: p.id,
        label: chipProjectName(p),
      })),
    ],
    [state.data.projects]
  );

  const results = useMemo(
    () => searchGarage(state.data, query, state.searchScopeProjectId),
    [state.data, query, state.searchScopeProjectId]
  );

  const totalHits =
    results.exactPlaces.length + results.parts.length + results.places.length;

  const openPartHit = (partId: string, needId: string | null) => {
    if (trimmed) addRecentSearch(trimmed);
    navigate({ kind: 'part', partId, needId });
  };

  const openPlaceHit = (placeId: string) => {
    if (trimmed) addRecentSearch(trimmed);
    navigate({ kind: 'place', placeId });
  };

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-center justify-between h-[60px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Поиск
        </h1>
        <button
          type="button"
          onClick={goBack}
          aria-label="Закрыть поиск"
          className="w-[44px] h-[44px] -mr-2 flex items-center justify-center text-ink active:opacity-65"
        >
          <X size={23} strokeWidth={1.85} />
        </button>
      </div>

      {/* Input */}
      <div className="flex items-center gap-[10px] h-[46px] mt-[4px] rounded-[13px] bg-field px-[14px] text-muted">
        <Search size={21} strokeWidth={1.85} className="shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Деталь, номер или коробка"
          aria-label="Поиск по гаражу"
          className="flex-1 bg-transparent text-[16px] text-ink placeholder:text-muted outline-none min-w-0"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Очистить запрос"
            className="text-muted p-1 -mr-1 active:opacity-70"
          >
            <XCircle size={19} strokeWidth={1.85} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            aria-label="Сканировать артикул камерой"
            title="Сканировать артикул"
            className="text-ink p-1 -mr-1 active:opacity-70"
          >
            <ScanText size={20} strokeWidth={1.85} />
          </button>
        )}
      </div>

      {/* Scope chips */}
      <ChipStrip
        className="mt-[14px] mb-[4px]"
        items={scopeChips}
        selectedId={state.searchScopeProjectId ?? 'all'}
        onSelect={(id) => setSearchScope(id === 'all' ? null : id)}
      />

      {/* Results when query non-empty */}
      {trimmed ? (
        totalHits === 0 ? (
          <div className="mt-4">
            <Panel className="p-6 text-center">
              <div className="text-[17px] font-bold">Ничего не нашли</div>
              <p className="text-[14px] text-muted mt-1">
                По запросу «{trimmed}» нет совпадений.
              </p>
              <div className="mt-4">
                <PrimaryButton
                  onClick={() =>
                    openNewPart({
                      name: trimmed,
                      projectId: state.searchScopeProjectId,
                    })
                  }
                >
                  <Plus size={20} strokeWidth={1.85} />
                  Добавить деталь
                </PrimaryButton>
              </div>
            </Panel>
          </div>
        ) : (
          <>
            {/* Exact place code matches FIRST (Spec §3) */}
            {results.exactPlaces.length > 0 ? (
              <>
                <SectionCaption
                  title={`Места · ${results.exactPlaces.length}`}
                />
                <Panel>
                  {results.exactPlaces.map((place) => {
                    const count = getPlaceDistinctPartCount(
                      state.data,
                      place.id
                    );
                    const parentPath = getPlaceParentPathString(
                      state.data,
                      place.id
                    );
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => openPlaceHit(place.id)}
                        className="sb-row sb-row-interactive"
                      >
                        <PlaceThumb place={place} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                            {place.name}
                          </div>
                          {parentPath ? (
                            <div className="text-[14px] text-muted mt-[3px] truncate">
                              {parentPath}
                            </div>
                          ) : null}
                        </div>
                        <div className="text-[15px] font-bold tabular-nums shrink-0">
                          {count} поз.
                        </div>
                        <RowChevron />
                      </button>
                    );
                  })}
                </Panel>
              </>
            ) : null}

            {/* Parts */}
            {results.parts.length > 0 ? (
              <>
                <SectionCaption title={`Детали · ${results.parts.length}`} />
                <div className="space-y-[10px]">
                  {results.parts.map((hit) => {
                    const subtitle =
                      hit.project && hit.required !== null
                        ? `${shortProjectName(hit.project)} · ${hit.have} из ${hit.required}`
                        : `Без проекта · ${hit.have} шт.`;

                    return (
                      <Panel key={hit.key}>
                        <button
                          type="button"
                          onClick={() =>
                            openPartHit(hit.part.id, hit.need?.id ?? null)
                          }
                          className="sb-row sb-row-interactive"
                        >
                          <PartThumb part={hit.part} />
                          <div className="min-w-0 flex-1">
                            <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25]">
                              {hit.part.name}
                            </div>
                            <div className="text-[14px] text-muted mt-[3px] tabular-nums">
                              {subtitle}
                            </div>
                          </div>
                          {hit.required !== null ? (
                            hit.deficit > 0 ? (
                              <Pill tone="hot">−{hit.deficit}</Pill>
                            ) : (
                              <Pill tone="ok">
                                {hit.have} из {hit.required}
                              </Pill>
                            )
                          ) : (
                            <Pill>{hit.have} шт.</Pill>
                          )}
                          <RowChevron />
                        </button>

                        {hit.locations.length > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              openPartHit(hit.part.id, hit.need?.id ?? null)
                            }
                            className="sb-row sb-row-interactive min-h-[52px] text-[14px]"
                          >
                            <MapPin
                              size={18}
                              strokeWidth={1.85}
                              className="shrink-0 text-ink"
                            />
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                              {hit.locations.map((loc, idx) => (
                                <span
                                  key={`${loc.placeId ?? 'none'}-${idx}`}
                                  className="inline-flex items-center gap-2"
                                >
                                  {idx > 0 ? (
                                    <span className="text-muted">и</span>
                                  ) : null}
                                  <strong className="font-bold">
                                    {loc.installed
                                      ? `На машине · ${loc.qty} шт.`
                                      : `${loc.label} · ${loc.qty} шт.`}
                                  </strong>
                                </span>
                              ))}
                            </div>
                          </button>
                        ) : null}
                      </Panel>
                    );
                  })}
                </div>
              </>
            ) : null}

            {/* Other place matches */}
            {results.places.length > 0 ? (
              <>
                <SectionCaption title={`Места · ${results.places.length}`} />
                <Panel>
                  {results.places.map((place) => {
                    const count = getPlaceDistinctPartCount(
                      state.data,
                      place.id
                    );
                    const parentPath = getPlaceParentPathString(
                      state.data,
                      place.id
                    );
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => openPlaceHit(place.id)}
                        className="sb-row sb-row-interactive"
                      >
                        <PlaceThumb place={place} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                            {place.name}
                          </div>
                          {parentPath ? (
                            <div className="text-[14px] text-muted mt-[3px] truncate">
                              {parentPath}
                            </div>
                          ) : null}
                        </div>
                        {place.code ? (
                          <div className="text-[15px] font-bold tabular-nums shrink-0">
                            {count} поз.
                          </div>
                        ) : null}
                        <RowChevron />
                      </button>
                    );
                  })}
                </Panel>
              </>
            ) : null}
          </>
        )
      ) : null}

      {/* Recent searches */}
      {state.recentSearches.length > 0 ? (
        <>
          <SectionCaption
            title="Недавние запросы"
            actionLabel="Очистить"
            onAction={clearRecentSearches}
          />
          <Panel>
            {state.recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setSearchQuery(term)}
                className="sb-row sb-row-interactive"
              >
                <IconBox>
                  <History size={22} strokeWidth={1.85} />
                </IconBox>
                <div className="flex-1 text-[16px] font-bold tracking-[-0.4px] truncate">
                  {term}
                </div>
                <RowChevron />
              </button>
            ))}
          </Panel>
        </>
      ) : null}

      <p className="text-[14px] leading-[1.45] text-muted px-[3px] pt-[13px]">
        Можно искать по части названия, артикулу или коду коробки.
      </p>

      <SkuScannerSheet
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onApply={(scanned) => setSearchQuery(scanned)}
      />
    </AppShell>
  );
}
