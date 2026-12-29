import { useState } from 'react';
import {
  ArrowLeftRight,
  MoreHorizontal,
  Plus,
  QrCode,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  Panel,
  PrimaryButton,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { SpritePhoto } from '@/components/media/SpritePhoto';
import { PartThumb, PlaceThumb } from '@/components/media/ItemIcons';
import { AddToBoxSheet } from '@/components/sheets/AddToBoxSheet';
import { AddLotSheet } from '@/components/sheets/AddLotSheet';
import { useGarage } from '@/store/GarageContext';
import {
  getChildPlaces,
  getPlaceById,
  getPlaceDirectContents,
  getPlaceDistinctPartCount,
  getPlaceParentPathString,
} from '@/domain/selectors';
import { getRouteBackLabel } from '@/domain/navigation';
import {
  formatChildPlaces,
  formatPositions,
  shortProjectName,
} from '@/domain/format';

export function PlaceScreen({ placeId }: { placeId: string | 'unplaced' }) {
  const { state, previousRoute, goBack, navigate, openNewPart, showToast } =
    useGarage();

  const [addToBoxOpen, setAddToBoxOpen] = useState(false);
  const [addLotTarget, setAddLotTarget] = useState<{
    partId: string;
    needId: string | null;
  } | null>(null);

  const isUnplaced = placeId === 'unplaced';
  const place = isUnplaced ? null : getPlaceById(state.data, placeId) ?? null;

  if (!isUnplaced && !place) {
    return (
      <AppShell>
        <BackBar label="Хранение" onBack={goBack} />
        <div className="mt-10 text-center text-muted">Место не найдено</div>
      </AppShell>
    );
  }

  const parentPlace = place?.parentId
    ? getPlaceById(state.data, place.parentId) ?? null
    : null;

  const backLabel = getRouteBackLabel(
    previousRoute,
    state.data,
    parentPlace ? parentPlace.name : 'Хранение'
  );

  const parentPath = place
    ? getPlaceParentPathString(state.data, place.id, ' / ')
    : 'Хранимые остатки без указанного адреса';

  const childPlaces = place ? getChildPlaces(state.data, place.id) : [];
  const contents = getPlaceDirectContents(
    state.data,
    isUnplaced ? null : place!.id
  );

  const title = isUnplaced ? 'Без адреса' : place!.name;
  const shortCode = place?.code ?? place?.name ?? 'сюда';

  return (
    <AppShell>
      <BackBar
        label={backLabel}
        onBack={goBack}
        right={
          <button
            type="button"
            onClick={() =>
              showToast('Редактирование места доступно на этапе М1')
            }
            aria-label="Действия с местом"
            className="w-[44px] h-[44px] -mr-2 flex items-center justify-center text-ink active:opacity-65"
          >
            <MoreHorizontal size={22} strokeWidth={1.85} />
          </button>
        }
      />

      <div className="flex items-center justify-between min-h-[55px] gap-2">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px] truncate">
          {title}
        </h1>
        {place?.code ? (
          <button
            type="button"
            onClick={() =>
              showToast('Печать QR-наклеек доступна на этапе М1')
            }
            aria-label="QR-наклейка коробки"
            className="w-[44px] h-[44px] -mr-2 flex items-center justify-center text-ink shrink-0 active:opacity-65"
          >
            <QrCode size={25} strokeWidth={1.85} />
          </button>
        ) : null}
      </div>

      {parentPath ? (
        <div className="text-[14px] text-muted mt-[2px]">{parentPath}</div>
      ) : null}

      {place?.photo ? (
        <>
          <div className="h-[14px]" />
          <SpritePhoto
            photo={place.photo}
            alt={place.name}
            className="h-[185px] rounded-[15px]"
          />
        </>
      ) : null}

      {/* Child places (for Garage / Racks) */}
      {childPlaces.length > 0 ? (
        <>
          <SectionCaption title={`Внутри · ${childPlaces.length}`} />
          <Panel>
            {childPlaces.map((child) => {
              const grandChildren = getChildPlaces(state.data, child.id);
              const partCount = getPlaceDistinctPartCount(state.data, child.id);
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() =>
                    navigate({ kind: 'place', placeId: child.id })
                  }
                  className="sb-row sb-row-interactive"
                >
                  <PlaceThumb place={child} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                      {child.name}
                    </div>
                    <div className="text-[14px] text-muted mt-[3px]">
                      {grandChildren.length > 0
                        ? formatChildPlaces(grandChildren)
                        : `${partCount} поз.`}
                    </div>
                  </div>
                  {child.code ? (
                    <div className="text-[16px] font-bold tabular-nums shrink-0">
                      {partCount} поз.
                    </div>
                  ) : null}
                  <RowChevron />
                </button>
              );
            })}
          </Panel>
        </>
      ) : null}

      {/* Direct contents */}
      {(contents.items.length > 0 || childPlaces.length === 0) ? (
        <>
          <SectionCaption
            title={`Содержимое · ${formatPositions(contents.distinctPartCount)}`}
          />
          {contents.items.length > 0 ? (
            <Panel>
              {contents.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    navigate({
                      kind: 'part',
                      partId: item.part.id,
                      needId: item.need?.id ?? null,
                    })
                  }
                  className="sb-row sb-row-interactive"
                >
                  <PartThumb part={item.part} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25]">
                      {item.part.name}
                    </div>
                    <div className="text-[14px] text-muted mt-[3px] truncate">
                      {item.project
                        ? shortProjectName(item.project)
                        : 'Без проекта'}
                    </div>
                  </div>
                  <div className="text-[16px] font-bold tabular-nums shrink-0">
                    {item.qty} шт.
                  </div>
                  <RowChevron />
                </button>
              ))}
            </Panel>
          ) : (
            <Panel className="p-5 text-center text-[14px] text-muted">
              Деталей пока нет
            </Panel>
          )}
        </>
      ) : null}

      {/* Actions for leaf boxes / unplaced */}
      {!isUnplaced && place && childPlaces.length === 0 ? (
        <>
          <div className="h-[16px]" />
          <PrimaryButton onClick={() => setAddToBoxOpen(true)}>
            <Plus size={20} strokeWidth={1.85} />
            Добавить в {shortCode}
          </PrimaryButton>
          <div className="h-[10px]" />
          <PrimaryButton
            variant="alt"
            onClick={() =>
              showToast('Перенос коробки целиком доступен на этапе М1')
            }
          >
            <ArrowLeftRight size={20} strokeWidth={1.85} />
            Переместить коробку
          </PrimaryButton>
        </>
      ) : isUnplaced ? (
        <>
          <div className="h-[16px]" />
          <PrimaryButton onClick={() => openNewPart({ placeId: null })}>
            <Plus size={20} strokeWidth={1.85} />
            Добавить деталь
          </PrimaryButton>
        </>
      ) : null}

      {place ? (
        <AddToBoxSheet
          open={addToBoxOpen}
          onOpenChange={setAddToBoxOpen}
          placeId={place.id}
          onSelectExisting={(partId, needId) =>
            setAddLotTarget({ partId, needId })
          }
          onCreateNew={() => openNewPart({ placeId: place.id })}
        />
      ) : null}

      {addLotTarget ? (
        <AddLotSheet
          open={Boolean(addLotTarget)}
          onOpenChange={(open) => {
            if (!open) setAddLotTarget(null);
          }}
          partId={addLotTarget.partId}
          needId={addLotTarget.needId}
          presetPlaceId={place?.id ?? null}
          onSaved={({ completedNow }) => {
            const target = addLotTarget;
            setAddLotTarget(null);
            navigate({
              kind: 'part',
              partId: target.partId,
              needId: target.needId,
              completedBannerTs: completedNow ? Date.now() : undefined,
            });
          }}
        />
      ) : null}
    </AppShell>
  );
}
