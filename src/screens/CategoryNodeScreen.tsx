import { FolderPlus, MoreHorizontal, Search } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  IconBox,
  Panel,
  Pill,
  PrimaryButton,
  RowChevron,
  SectionCaption,
  StatBar,
} from '@/components/common/Primitives';
import { CategoryIcon, PartThumb } from '@/components/media/ItemIcons';
import { useGarage } from '@/store/GarageContext';
import {
  getCategoryPath,
  getCategoryStats,
  getProjectById,
} from '@/domain/selectors';
import { formatPositions } from '@/domain/format';

export function CategoryNodeScreen({
  projectId,
  categoryId,
}: {
  projectId: string;
  categoryId: string;
}) {
  const { state, goBack, navigate, openNewPart, showToast } = useGarage();

  const project = getProjectById(state.data, projectId);
  const stats = getCategoryStats(state.data, categoryId);
  const path = getCategoryPath(state.data, categoryId);

  if (!project) return null;

  const parentCat = path.length >= 2 ? path[path.length - 2] : null;
  const backLabel = parentCat ? parentCat.name : project.name;

  // Breadcrumb path above current node (matching S03: "BMW E30 325i / Кузов / Двери / Левая передняя дверь")
  const ancestorNames = [
    project.name,
    ...path.slice(0, -1).map((c) => c.name),
  ];

  return (
    <AppShell>
      <BackBar
        label={backLabel}
        onBack={goBack}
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

      <div className="flex items-center justify-between min-h-[55px] gap-2">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          {stats.category.name}
        </h1>
        <button
          type="button"
          onClick={() =>
            showToast('Редактирование узла доступно на этапе М1')
          }
          aria-label="Действия с разделом"
          className="w-[44px] h-[44px] rounded-full bg-surface flex items-center justify-center text-ink shrink-0 active:scale-95"
        >
          <MoreHorizontal size={22} strokeWidth={1.85} />
        </button>
      </div>

      {/* Breadcrumb path */}
      <div className="text-[14px] text-muted leading-[1.55] mt-[7px]">
        {ancestorNames.join('  /  ')}
      </div>

      <div className="h-[16px]" />

      {/* Stats */}
      <StatBar
        items={[
          { value: stats.positionsCount, label: 'Позиций' },
          { value: stats.completedCount, label: 'В комплекте' },
          {
            value: stats.toBuyCount,
            label: 'Докупить',
            tone: stats.toBuyCount > 0 ? 'hot' : 'good',
          },
        ]}
      />

      {/* Subcategories (can coexist with direct parts on the same level!) */}
      {stats.childCategories.length > 0 ? (
        <>
          <SectionCaption title="Подкатегории" />
          <Panel>
            {stats.childCategories.map((child) => {
              const childStats = getCategoryStats(state.data, child.id);
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() =>
                    navigate({
                      kind: 'category',
                      projectId,
                      categoryId: child.id,
                    })
                  }
                  className="sb-row sb-row-interactive"
                >
                  <IconBox>
                    <CategoryIcon category={child} />
                  </IconBox>
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-bold tracking-[-0.4px] leading-[1.25] truncate">
                      {child.name}
                    </div>
                    <div className="text-[14px] text-muted mt-[3px]">
                      {formatPositions(childStats.positionsCount)}
                    </div>
                  </div>
                  {childStats.toBuyCount > 0 ? (
                    <Pill tone="hot">Докупить {childStats.toBuyCount}</Pill>
                  ) : childStats.positionsCount > 0 ? (
                    <Pill tone="ok">Всё есть</Pill>
                  ) : null}
                  <RowChevron />
                </button>
              );
            })}
          </Panel>
        </>
      ) : null}

      {/* Direct parts in this node */}
      <SectionCaption
        title="Детали"
        actionLabel="Добавить"
        onAction={() => openNewPart({ projectId, categoryId })}
      />

      {stats.directNeedStats.length > 0 ? (
        <Panel>
          {stats.directNeedStats.map((item) => {
            const addrText =
              item.placeSummaries.length > 0
                ? item.placeSummaries
                    .map((p) => (p.installed ? 'На машине' : p.code ?? p.label))
                    .join(' · ')
                : 'Нет в наличии';

            return (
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
                  <div className="text-[14px] text-muted mt-[3px] truncate">
                    {addrText}
                  </div>
                </div>
                <Pill tone={item.deficit > 0 ? 'hot' : 'ok'}>
                  {item.have} из {item.need.qty}
                </Pill>
                <RowChevron />
              </button>
            );
          })}
        </Panel>
      ) : stats.childCategories.length === 0 ? (
        <Panel className="p-5 text-center text-[14px] text-muted">
          Деталей пока нет
        </Panel>
      ) : (
        <Panel className="p-4 text-[14px] text-muted">
          На этом уровне деталей нет — откройте подкатегорию выше или добавьте
          новую.
        </Panel>
      )}

      <div className="h-[14px]" />

      <PrimaryButton
        variant="alt"
        onClick={() =>
          showToast('Создание подкатегорий доступно на этапе М1')
        }
      >
        <FolderPlus size={20} strokeWidth={1.85} />
        Добавить подкатегорию
      </PrimaryButton>

      <p className="text-[14px] leading-[1.45] text-muted px-[3px] pt-[13px]">
        Новая деталь получит этот проект и раздел автоматически.
      </p>
    </AppShell>
  );
}
