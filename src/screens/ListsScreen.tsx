import { useState } from 'react';
import { CarFront, Check, CheckCircle2, Search, Share } from 'lucide-react';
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
import { PartThumb } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import type { ListsSubtab } from '@/domain/types';
import {
  getProjectById,
  getProjectForSaleItems,
  getProjectStats,
} from '@/domain/selectors';
import { formatPositions, formatRub } from '@/domain/format';

export function ListsScreen({
  projectId,
  subtab,
}: {
  projectId: string;
  subtab: ListsSubtab;
}) {
  const {
    state,
    navigate,
    setListsProject,
    setListsSubtab,
    showToast,
  } = useGarage();

  const [projectMenuOpen, setProjectMenuOpen] = useState(false);

  const project =
    getProjectById(state.data, projectId) ?? state.data.projects[0];
  const stats = getProjectStats(state.data, project.id);

  const toBuyItems = stats.needStatsList.filter((n) => n.deficit > 0);
  const surplusItems = stats.needStatsList.filter((n) => n.surplus > 0);
  const forSaleItems = getProjectForSaleItems(state.data, project.id);

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-center justify-between h-[60px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Списки
        </h1>
        <button
          type="button"
          onClick={() => navigate({ kind: 'search' })}
          aria-label="Поиск"
          className="w-[44px] h-[44px] rounded-full bg-surface flex items-center justify-center text-ink active:scale-95"
        >
          <Search size={22} strokeWidth={1.85} />
        </button>
      </div>

      {/* Subtab chips */}
      <ChipStrip
        className="mt-[6px] mb-[14px]"
        items={[
          { id: 'buy', label: 'Докупить' },
          { id: 'surplus', label: 'Излишки' },
          { id: 'sell', label: 'Продать' },
        ]}
        selectedId={subtab}
        onSelect={(id) => setListsSubtab(id as ListsSubtab)}
      />

      {/* Project switcher */}
      <Panel>
        <button
          type="button"
          onClick={() => setProjectMenuOpen((v) => !v)}
          className="sb-row sb-row-interactive"
        >
          <IconBox>
            <CarFront size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px] truncate">
            {project.name}
          </div>
          <RowChevron />
        </button>

        {projectMenuOpen ? (
          <div className="px-3 pb-2.5 pt-1 bg-paper/60 border-t border-line">
            {state.data.projects.map((p) => {
              const pStats = getProjectStats(state.data, p.id);
              const selected = p.id === project.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setListsProject(p.id);
                    setProjectMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-[11px] text-[15px] active:bg-field"
                >
                  <span className={selected ? 'font-bold text-hot' : 'font-medium'}>
                    {p.name}
                  </span>
                  <span className="text-[13px] text-muted tabular-nums">
                    {pStats.toBuyCount > 0
                      ? `Докупить ${pStats.toBuyCount}`
                      : 'Всё есть'}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </Panel>

      {/* TAB: Докупить (S10) */}
      {subtab === 'buy' ? (
        <>
          <SectionCaption
            title={`Докупить · ${formatPositions(toBuyItems.length)}`}
          />

          {toBuyItems.length > 0 ? (
            <>
              <Panel>
                {toBuyItems.map((item) => (
                  <button
                    key={item.need.id}
                    type="button"
                    onClick={() =>
                      navigate({
                        kind: 'part',
                        partId: item.part.id,
                        needId: item.need.id,
                      })
                    }
                    className="sb-row sb-row-interactive"
                  >
                    <PartThumb part={item.part} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25]">
                        {item.part.name}
                      </div>
                      <div className="text-[14px] text-muted mt-[3px] tabular-nums">
                        Есть {item.have} из {item.need.qty}
                      </div>
                    </div>
                    <Pill tone="hot">{item.deficit} шт.</Pill>
                    <RowChevron />
                  </button>
                ))}
              </Panel>

              <div className="h-[14px]" />
              <PrimaryButton
                variant="alt"
                onClick={() =>
                  showToast('Отправка списка доступна на этапе М1')
                }
              >
                <Share size={20} strokeWidth={1.85} />
                Поделиться списком
              </PrimaryButton>
              <p className="text-[14px] leading-[1.45] text-muted px-[3px] pt-[13px]">
                Список обновится автоматически, когда добавишь недостающие
                детали.
              </p>
            </>
          ) : (
            <Panel className="p-6 text-center">
              <div className="w-[44px] h-[44px] mx-auto rounded-full bg-mint text-good flex items-center justify-center">
                <CheckCircle2 size={24} strokeWidth={1.85} />
              </div>
              <div className="text-[17px] font-bold mt-3">
                Всё по списку есть
              </div>
              <p className="text-[14px] text-muted mt-1">
                Все потребности проекта {project.name} укомплектованы.
              </p>
            </Panel>
          )}
        </>
      ) : null}

      {/* TAB: Излишки (S11) */}
      {subtab === 'surplus' ? (
        <>
          <SectionCaption
            title={`Излишки · ${formatPositions(surplusItems.length)}`}
          />

          {surplusItems.length > 0 ? (
            <Panel>
              {surplusItems.map((item) => (
                <button
                  key={item.need.id}
                  type="button"
                  onClick={() =>
                    navigate({
                      kind: 'part',
                      partId: item.part.id,
                      needId: item.need.id,
                    })
                  }
                  className="sb-row sb-row-interactive"
                >
                  <PartThumb part={item.part} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px]">
                      {item.part.name}
                    </div>
                    <div className="text-[14px] text-muted mt-[3px] tabular-nums">
                      Есть {item.have} из {item.need.qty}
                    </div>
                  </div>
                  <Pill tone="ok">+{item.surplus} шт.</Pill>
                  <RowChevron />
                </button>
              ))}
            </Panel>
          ) : (
            <Panel className="p-6 text-center">
              <div className="text-[17px] font-bold">Излишков нет</div>
              <p className="text-[14px] text-muted mt-1">
                Сюда попадают исправные остатки сверх плана, не отмеченные к
                продаже.
              </p>
            </Panel>
          )}
        </>
      ) : null}

      {/* TAB: Продать (S11) */}
      {subtab === 'sell' ? (
        <>
          <SectionCaption
            title={`К продаже · ${formatPositions(forSaleItems.length)}`}
          />

          {forSaleItems.length > 0 ? (
            <div className="space-y-4">
              {forSaleItems.map((item) => {
                const sub = [
                  item.part.note,
                  item.place?.code ?? item.place?.name ?? 'Без адреса',
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div key={item.stock.id}>
                    <Panel>
                      <button
                        type="button"
                        onClick={() =>
                          navigate({
                            kind: 'part',
                            partId: item.part.id,
                            needId: item.need.id,
                          })
                        }
                        className="sb-row sb-row-interactive"
                      >
                        <PartThumb part={item.part} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25]">
                            {item.part.name}
                          </div>
                          <div className="text-[14px] text-muted mt-[3px]">
                            {sub}
                          </div>
                        </div>
                        <div className="text-[16px] font-bold tabular-nums shrink-0">
                          {item.stock.qty} шт.
                        </div>
                        <RowChevron />
                      </button>

                      <div className="sb-row">
                        <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
                          Куплен за
                        </div>
                        <div className="text-[16px] font-bold tabular-nums">
                          {formatRub(item.lot.priceKop)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          showToast(
                            'Редактирование цены продажи доступно на этапе М1'
                          )
                        }
                        className="sb-row sb-row-interactive"
                      >
                        <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
                          Цена продажи
                        </div>
                        <div className="text-[16px] font-bold tabular-nums">
                          {formatRub(item.stock.askingKop)}
                        </div>
                        <RowChevron />
                      </button>
                    </Panel>

                    <div className="h-[14px]" />
                    <PrimaryButton
                      onClick={() =>
                        showToast('Завершение продажи доступно на этапе М1')
                      }
                    >
                      <Check size={20} strokeWidth={1.85} />
                      Отметить проданным
                    </PrimaryButton>
                  </div>
                );
              })}

              <p className="text-[14px] leading-[1.45] text-muted px-[3px]">
                Здесь только те экземпляры, которые ты сам отметил для продажи.
                Установленный фонарь останется в проекте.
              </p>
            </div>
          ) : (
            <Panel className="p-6 text-center">
              <div className="text-[17px] font-bold">К продаже ничего нет</div>
              <p className="text-[14px] text-muted mt-1">
                Для проекта {project.name} пока не отмечено ни одного экземпляра
                на продажу.
              </p>
            </Panel>
          )}
        </>
      ) : null}
    </AppShell>
  );
}
