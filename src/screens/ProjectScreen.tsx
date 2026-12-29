import { MoreHorizontal, Search, Wallet } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  IconBox,
  Panel,
  Pill,
  RowChevron,
  SectionCaption,
  StatBar,
} from '@/components/common/Primitives';
import { SpritePhoto } from '@/components/media/SpritePhoto';
import { CategoryIcon } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import {
  getCategoryStats,
  getChildCategories,
  getProjectStats,
} from '@/domain/selectors';
import { formatPositions, formatRub } from '@/domain/format';

export function ProjectScreen({ projectId }: { projectId: string }) {
  const { state, navigate, selectTab, showToast } = useGarage();

  const stats = getProjectStats(state.data, projectId);
  const rootCategories = getChildCategories(state.data, projectId, null);

  return (
    <AppShell>
      <BackBar
        label="Гараж"
        onBack={() => selectTab('garage')}
        right={
          <button
            type="button"
            onClick={() => navigate({ kind: 'search' })}
            aria-label="Поиск"
            className="w-[44px] h-[44px] -mr-2 flex items-center justify-center text-ink active:opacity-65"
          >
            <Search size={22} strokeWidth={1.85} />
          </button>
        }
      />

      <div className="flex items-center justify-between h-[55px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px] truncate">
          {stats.project.name}
        </h1>
        <button
          type="button"
          onClick={() =>
            showToast('Редактирование проекта доступно на этапе М1')
          }
          aria-label="Действия с проектом"
          className="w-[44px] h-[44px] -mr-2 flex items-center justify-center text-ink shrink-0 active:opacity-65"
        >
          <MoreHorizontal size={22} strokeWidth={1.85} />
        </button>
      </div>

      <div className="h-[6px]" />

      {stats.project.photo ? (
        <SpritePhoto
          photo={stats.project.photo}
          badge={String(stats.project.year)}
          alt={stats.project.name}
          className="h-[152px] rounded-[15px]"
        />
      ) : null}

      <div className="h-[12px]" />

      <StatBar
        items={[
          { value: stats.positionsCount, label: 'Позиций' },
          {
            value: stats.toBuyCount,
            label: 'Докупить',
            tone: stats.toBuyCount > 0 ? 'hot' : 'good',
            onClick: () =>
              navigate({
                kind: 'lists',
                projectId: stats.project.id,
                subtab: 'buy',
              }),
          },
          {
            value: stats.forSaleCount,
            label: 'К продаже',
            onClick: () =>
              navigate({
                kind: 'lists',
                projectId: stats.project.id,
                subtab: 'sell',
              }),
          },
        ]}
      />

      <SectionCaption
        title="Каталог"
        actionLabel="Изменить"
        onAction={() =>
          showToast('Редактирование разделов каталога доступно в М1')
        }
      />

      {rootCategories.length > 0 ? (
        <Panel>
          {rootCategories.map((cat) => {
            const catStats = getCategoryStats(state.data, cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  navigate({
                    kind: 'category',
                    projectId: stats.project.id,
                    categoryId: cat.id,
                  })
                }
                className="sb-row sb-row-interactive"
              >
                <IconBox>
                  <CategoryIcon category={cat} />
                </IconBox>
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                    {cat.name}
                  </div>
                  <div className="text-[14px] text-muted mt-[3px]">
                    {formatPositions(catStats.positionsCount)}
                  </div>
                </div>
                {catStats.toBuyCount > 0 ? (
                  <Pill tone="hot">Докупить {catStats.toBuyCount}</Pill>
                ) : null}
                <RowChevron />
              </button>
            );
          })}
        </Panel>
      ) : (
        <Panel className="p-5 text-center text-[14px] text-muted">
          Потребности пока не заданы
        </Panel>
      )}

      <div className="h-[12px]" />

      {/* Spent card */}
      <Panel>
        <div className="sb-row">
          <IconBox>
            <Wallet size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="min-w-0 flex-1">
            <div className="text-[16px] font-bold tracking-[-0.4px]">
              Потрачено
            </div>
            {stats.unknownPriceLotsCount > 0 ? (
              <div className="text-[13px] text-muted mt-[2px]">
                + {stats.unknownPriceLotsCount} без цены
              </div>
            ) : null}
          </div>
          <div className="text-[16px] font-bold tabular-nums shrink-0">
            {formatRub(stats.spentKop)}
          </div>
        </div>
      </Panel>
    </AppShell>
  );
}
