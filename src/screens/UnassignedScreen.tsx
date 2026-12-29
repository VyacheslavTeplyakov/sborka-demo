import { Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  Panel,
  PrimaryButton,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { PartThumb } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import { getAllUnassignedParts } from '@/domain/selectors';
import { conditionLabel, formatPositions } from '@/domain/format';

export function UnassignedScreen() {
  const { state, goBack, navigate, openNewPart } = useGarage();
  const items = getAllUnassignedParts(state.data);

  return (
    <AppShell>
      <BackBar label="Гараж" onBack={goBack} />

      <div className="flex items-center justify-between h-[55px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Без проекта
        </h1>
      </div>
      <p className="text-[14px] text-muted mt-1">
        Общий запас гаража, не привязанный к конкретному автомобилю
      </p>

      <SectionCaption
        title={`Позиции · ${items.length}`}
        actionLabel="Добавить"
        onAction={() => openNewPart({ projectId: null })}
      />

      {items.length > 0 ? (
        <Panel>
          {items.map((item) => {
            const addrText =
              item.placeSummaries.length > 0
                ? item.placeSummaries
                    .map((p) => p.code ?? p.label)
                    .join(' · ')
                : 'Без адреса';
            const cond =
              item.singleCondition === 'unchecked'
                ? ` · ${conditionLabel('unchecked')}`
                : '';
            return (
              <button
                key={item.part.id}
                type="button"
                onClick={() =>
                  navigate({
                    kind: 'part',
                    partId: item.part.id,
                    needId: null,
                  })
                }
                className="sb-row sb-row-interactive"
              >
                <PartThumb part={item.part} />
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                    {item.part.name}
                  </div>
                  <div className="text-[14px] text-muted mt-[3px] truncate">
                    {addrText}
                    {cond}
                  </div>
                </div>
                <div className="text-[16px] font-bold tabular-nums shrink-0">
                  {item.totalQty} шт.
                </div>
                <RowChevron />
              </button>
            );
          })}
        </Panel>
      ) : (
        <Panel className="p-6 text-center">
          <div className="text-[16px] font-bold">Деталей пока нет</div>
          <p className="text-[14px] text-muted mt-1">
            Сюда попадают запчасти, добавленные без привязки к автомобилю.
          </p>
          <div className="mt-4">
            <PrimaryButton onClick={() => openNewPart({ projectId: null })}>
              <Plus size={20} strokeWidth={1.85} />
              Добавить деталь
            </PrimaryButton>
          </div>
        </Panel>
      )}

      {items.length > 0 ? (
        <p className="text-[14px] text-muted leading-[1.45] px-[3px] pt-[13px]">
          Всего {formatPositions(items.length)} в общем запасе.
        </p>
      ) : null}
    </AppShell>
  );
}
