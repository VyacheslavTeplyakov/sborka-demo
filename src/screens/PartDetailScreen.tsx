import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  MoreHorizontal,
  Plus,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  IconBox,
  InfoBanner,
  Panel,
  Pill,
  PrimaryButton,
  RowChevron,
  SectionCaption,
  StatBar,
} from '@/components/common/Primitives';
import { SpritePhoto } from '@/components/media/SpritePhoto';
import { PartIcon, PlaceThumb } from '@/components/media/ItemIcons';
import { MoveStockSheet } from '@/components/sheets/MoveStockSheet';
import { AddLotSheet } from '@/components/sheets/AddLotSheet';
import { useGarage } from '@/store/GarageContext';
import {
  getMovableSources,
  getNeedStats,
  getPartById,
  getPlaceParentPathString,
  getUnassignedPartStats,
} from '@/domain/selectors';
import { getRouteBackLabel } from '@/domain/navigation';
import { conditionLabel, formatRub, shortProjectName } from '@/domain/format';

export function PartDetailScreen({
  partId,
  needId,
  completedBannerTs,
}: {
  partId: string;
  needId: string | null;
  completedBannerTs?: number;
}) {
  const { state, previousRoute, goBack, navigate, showToast } = useGarage();

  const [moveOpen, setMoveOpen] = useState(false);
  const [addLotOpen, setAddLotOpen] = useState(false);
  const [showCompletedBanner, setShowCompletedBanner] = useState(
    Boolean(completedBannerTs)
  );

  const part = getPartById(state.data, partId);
  const needStats = useMemo(() => {
    if (!needId) return null;
    try {
      return getNeedStats(state.data, needId);
    } catch {
      return null;
    }
  }, [state.data, needId]);

  const unassignedStats = useMemo(() => {
    if (needId) return null;
    return getUnassignedPartStats(state.data, partId);
  }, [state.data, needId, partId]);

  const movableSources = useMemo(
    () => getMovableSources(state.data, partId, needId),
    [state.data, partId, needId]
  );

  useEffect(() => {
    if (!completedBannerTs) return;
    setShowCompletedBanner(true);
    const timer = window.setTimeout(() => {
      setShowCompletedBanner(false);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [completedBannerTs]);

  const triggerCompletedBanner = () => {
    setShowCompletedBanner(true);
    window.setTimeout(() => {
      setShowCompletedBanner(false);
    }, 4500);
  };

  if (!part) {
    return (
      <AppShell showBottomNav={false}>
        <BackBar label="Назад" onBack={goBack} />
        <div className="mt-10 text-center text-muted">Деталь не найдена</div>
      </AppShell>
    );
  }

  const backLabel = getRouteBackLabel(
    previousRoute,
    state.data,
    needStats
      ? needStats.categoryPath[needStats.categoryPath.length - 1]?.name ??
          'Каталог'
      : 'Гараж'
  );

  // Short path subtitle matching S05 («BMW E30 · Левая передняя дверь»)
  const pathSubtitle = (() => {
    if (!needStats) return 'Без проекта';
    const proj = shortProjectName(needStats.project);
    const cp = needStats.categoryPath;
    if (cp.length >= 2) {
      return `${proj} · ${cp[cp.length - 2].name}`;
    }
    if (cp.length === 1) {
      return `${proj} · ${cp[0].name}`;
    }
    return proj;
  })();

  const singleCondition = needStats
    ? needStats.singleCondition
    : unassignedStats?.singleCondition ?? null;

  const spentKop = needStats
    ? needStats.spentKop
    : unassignedStats?.spentKop ?? 0;
  const knownLots = needStats
    ? needStats.knownPriceLotsCount
    : unassignedStats?.knownPriceLotsCount ?? 0;
  const unknownLots = needStats
    ? needStats.unknownPriceLotsCount
    : unassignedStats?.unknownPriceLotsCount ?? 0;

  const canMove = movableSources.length > 0;

  const openPlace = (placeId: string | null) => {
    navigate({ kind: 'place', placeId: placeId ?? 'unplaced' });
  };

  return (
    <AppShell
      showBottomNav={false}
      stickyFooter={
        <PrimaryButton onClick={() => setAddLotOpen(true)}>
          <Plus size={20} strokeWidth={1.85} />
          Добавить партию
        </PrimaryButton>
      }
    >
      <BackBar
        label={backLabel}
        onBack={goBack}
        right={
          <button
            type="button"
            onClick={() =>
              showToast('Редактирование карточки доступно на этапе М1')
            }
            aria-label="Действия с деталью"
            className="w-[44px] h-[44px] -mr-2 flex items-center justify-center text-ink active:opacity-65"
          >
            <MoreHorizontal size={22} strokeWidth={1.85} />
          </button>
        }
      />

      <div className="h-[6px]" />

      {/* Hero photo or pictogram placeholder */}
      {part.photo ? (
        <SpritePhoto
          photo={part.photo}
          alt={part.name}
          className="h-[173px] rounded-[15px]"
        />
      ) : (
        <div className="w-full h-[126px] rounded-[15px] bg-surface flex flex-col items-center justify-center gap-2 text-muted">
          <div className="w-[52px] h-[52px] rounded-[14px] bg-paper flex items-center justify-center text-ink">
            <PartIcon part={part} size={26} />
          </div>
          <span className="text-[13px]">Фото не добавлено</span>
        </div>
      )}

      <div className="h-[17px]" />

      {/* Title & condition pill */}
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-[1.14] tracking-[-1.15px]">
          {part.name}
        </h1>
        {singleCondition ? (
          <Pill className="mt-1 shrink-0">
            {conditionLabel(singleCondition)}
          </Pill>
        ) : null}
      </div>

      <div className="text-[14px] text-muted leading-[1.4] mt-[4px]">
        {pathSubtitle}
      </div>
      {part.sku ? (
        <div className="text-[14px] text-muted leading-[1.4] mt-[2px]">
          Арт. {part.sku}
        </div>
      ) : null}
      {part.note ? (
        <div className="text-[14px] text-muted leading-[1.4] mt-[2px]">
          {part.note}
        </div>
      ) : null}

      <div className="h-[14px]" />

      {/* Stats bar: shown for project needs, hidden for unassigned stock */}
      {needStats ? (
        <StatBar
          items={[
            { value: needStats.need.qty, label: 'Нужно' },
            { value: needStats.have, label: 'Есть' },
            {
              value: needStats.deficit,
              label: 'Докупить',
              tone: needStats.deficit > 0 ? 'hot' : 'good',
            },
          ]}
        />
      ) : (
        <Panel>
          <div className="sb-row min-h-[56px]">
            <div className="flex-1 text-[15px] font-semibold text-muted">
              Всего в общем запасе
            </div>
            <div className="text-[18px] font-bold tabular-nums">
              {unassignedStats?.totalQty ?? 0} шт.
            </div>
          </div>
        </Panel>
      )}

      {/* Locations & stock groups */}
      {needStats && needStats.isHeterogeneous ? (
        <>
          {needStats.storedNormal.length > 0 ? (
            <>
              <SectionCaption
                title="Лежит"
                actionLabel={canMove ? 'Переместить' : undefined}
                onAction={canMove ? () => setMoveOpen(true) : undefined}
              />
              <Panel>
                {needStats.storedNormal.map((item) => (
                  <button
                    key={item.stock.id}
                    type="button"
                    onClick={() => openPlace(item.stock.placeId)}
                    className="sb-row sb-row-interactive"
                  >
                    <PlaceThumb place={item.place} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                        {item.place ? item.place.name : 'Без адреса'}
                      </div>
                      <div className="text-[14px] text-muted mt-[3px] truncate">
                        {conditionLabel(item.lot.condition)} ·{' '}
                        {formatRub(item.lot.priceKop)}
                      </div>
                    </div>
                    <div className="text-[16px] font-bold tabular-nums shrink-0">
                      {item.stock.qty} шт.
                    </div>
                    <RowChevron />
                  </button>
                ))}
              </Panel>
            </>
          ) : null}

          {needStats.installed.length > 0 ? (
            <>
              <SectionCaption title="Установлено" />
              <Panel>
                {needStats.installed.map((item) => (
                  <div key={item.stock.id} className="sb-row">
                    <IconBox>
                      <Wrench size={21} strokeWidth={1.85} />
                    </IconBox>
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px]">
                        На машине
                      </div>
                      <div className="text-[14px] text-muted mt-[3px]">
                        {conditionLabel(item.lot.condition)} · куплен за{' '}
                        {formatRub(item.lot.priceKop)}
                      </div>
                    </div>
                    <div className="text-[16px] font-bold tabular-nums shrink-0">
                      {item.stock.qty} шт.
                    </div>
                  </div>
                ))}
              </Panel>
            </>
          ) : null}

          {needStats.repairOrUnchecked.length > 0 ? (
            <>
              <SectionCaption title="Требует проверки / ремонта" />
              <Panel>
                {needStats.repairOrUnchecked.map((item) => (
                  <button
                    key={item.stock.id}
                    type="button"
                    onClick={() => openPlace(item.stock.placeId)}
                    className="sb-row sb-row-interactive"
                  >
                    <PlaceThumb place={item.place} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                        {item.place ? item.place.name : 'Без адреса'}
                      </div>
                      <div className="text-[14px] text-muted mt-[3px]">
                        {conditionLabel(item.lot.condition)} ·{' '}
                        {formatRub(item.lot.priceKop)}
                      </div>
                    </div>
                    <div className="text-[16px] font-bold tabular-nums shrink-0">
                      {item.stock.qty} шт.
                    </div>
                    <RowChevron />
                  </button>
                ))}
              </Panel>
            </>
          ) : null}

          {needStats.forSale.length > 0 ? (
            <>
              <SectionCaption
                title="К продаже"
                actionLabel={
                  canMove && needStats.storedNormal.length === 0
                    ? 'Переместить'
                    : undefined
                }
                onAction={
                  canMove && needStats.storedNormal.length === 0
                    ? () => setMoveOpen(true)
                    : undefined
                }
              />
              <Panel>
                {needStats.forSale.map((item) => (
                  <button
                    key={item.stock.id}
                    type="button"
                    onClick={() => openPlace(item.stock.placeId)}
                    className="sb-row sb-row-interactive"
                  >
                    <PlaceThumb place={item.place} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                        {item.place ? item.place.name : 'Без адреса'}
                      </div>
                      <div className="text-[14px] text-muted mt-[3px]">
                        {conditionLabel(item.lot.condition)} · куплен{' '}
                        {formatRub(item.lot.priceKop)} · продажа{' '}
                        <span className="font-semibold text-ink">
                          {formatRub(item.stock.askingKop)}
                        </span>
                      </div>
                    </div>
                    <div className="text-[16px] font-bold tabular-nums shrink-0">
                      {item.stock.qty} шт.
                    </div>
                    <RowChevron />
                  </button>
                ))}
              </Panel>
            </>
          ) : null}
        </>
      ) : (
        <>
          <SectionCaption
            title="Где лежит"
            actionLabel={canMove ? 'Переместить' : undefined}
            onAction={canMove ? () => setMoveOpen(true) : undefined}
          />
          {(() => {
            const summaries = needStats
              ? needStats.placeSummaries
              : unassignedStats?.placeSummaries ?? [];
            if (summaries.length === 0) {
              return (
                <Panel className="p-4 text-[14px] text-muted">
                  В наличии пока нет. Нажмите «Добавить партию» после покупки.
                </Panel>
              );
            }
            return (
              <Panel>
                {summaries.map((ps, idx) => {
                  if (ps.installed) {
                    return (
                      <div key={`inst-${idx}`} className="sb-row">
                        <IconBox>
                          <Wrench size={21} strokeWidth={1.85} />
                        </IconBox>
                        <div className="min-w-0 flex-1">
                          <div className="text-[16px] font-bold tracking-[-0.4px]">
                            На машине
                          </div>
                          <div className="text-[14px] text-muted mt-[3px]">
                            Установлено
                          </div>
                        </div>
                        <div className="text-[16px] font-bold tabular-nums shrink-0">
                          {ps.qty} шт.
                        </div>
                      </div>
                    );
                  }
                  const placeObj = ps.placeId
                    ? state.data.places.find((p) => p.id === ps.placeId) ?? null
                    : null;
                  const parentPath = placeObj
                    ? getPlaceParentPathString(state.data, placeObj.id)
                    : 'Место не указано';
                  return (
                    <button
                      key={`${ps.placeId ?? 'none'}-${idx}`}
                      type="button"
                      onClick={() => openPlace(ps.placeId)}
                      className="sb-row sb-row-interactive"
                    >
                      <PlaceThumb place={placeObj} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                          {ps.label}
                        </div>
                        <div className="text-[14px] text-muted mt-[3px] truncate">
                          {parentPath}
                        </div>
                      </div>
                      <div className="text-[16px] font-bold tabular-nums shrink-0">
                        {ps.qty} шт.
                      </div>
                      <RowChevron />
                    </button>
                  );
                })}
              </Panel>
            );
          })()}
        </>
      )}

      <div className="h-[12px]" />

      {/* Temporary "Комплект собран" banner (S12) OR Spent card (S05) */}
      {showCompletedBanner && needStats && needStats.deficit === 0 ? (
        <button
          type="button"
          onClick={() => setShowCompletedBanner(false)}
          className="w-full text-left"
        >
          <InfoBanner
            tone="ok"
            icon={<CheckCircle2 size={20} strokeWidth={1.85} />}
          >
            Комплект собран · {needStats.have} из {needStats.need.qty}
          </InfoBanner>
        </button>
      ) : (
        <Panel>
          <div className="sb-row">
            <IconBox>
              <Coins size={22} strokeWidth={1.85} />
            </IconBox>
            <div className="min-w-0 flex-1">
              <div className="text-[16px] font-bold tracking-[-0.4px]">
                Потрачено на деталь
              </div>
              {unknownLots > 0 && knownLots > 0 ? (
                <div className="text-[13px] text-muted mt-[2px]">
                  + {unknownLots}{' '}
                  {unknownLots === 1 ? 'партия' : 'партии'} без цены
                </div>
              ) : null}
            </div>
            <div className="text-[16px] font-bold tabular-nums shrink-0">
              {knownLots > 0 ? formatRub(spentKop) : '—'}
            </div>
          </div>
        </Panel>
      )}

      {/* Sheets */}
      <MoveStockSheet
        open={moveOpen}
        onOpenChange={setMoveOpen}
        partId={partId}
        needId={needId}
      />

      <AddLotSheet
        open={addLotOpen}
        onOpenChange={setAddLotOpen}
        partId={partId}
        needId={needId}
        onSaved={({ completedNow }) => {
          if (completedNow) {
            triggerCompletedBanner();
          } else {
            showToast('Партия добавлена');
          }
        }}
      />
    </AppShell>
  );
}
