import { useState } from 'react';
import { Box, Search, SlidersHorizontal } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  IconBox,
  Panel,
  Pill,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { SpritePhoto } from '@/components/media/SpritePhoto';
import { SettingsSheet } from '@/components/sheets/SettingsSheet';
import { useGarage } from '@/store/GarageContext';
import { getAllUnassignedParts, getProjectStats } from '@/domain/selectors';
import { formatPositions } from '@/domain/format';

export function GarageScreen() {
  const { state, navigate, showToast } = useGarage();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const unassignedCount = getAllUnassignedParts(state.data).length;

  return (
    <AppShell>
      {/* Title */}
      <div className="flex items-center justify-between h-[60px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Гараж
        </h1>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Настройки"
          className="w-[44px] h-[44px] rounded-full bg-surface flex items-center justify-center text-ink active:scale-95 transition-transform"
        >
          <SlidersHorizontal size={22} strokeWidth={1.85} />
        </button>
      </div>

      {/* Search bar trigger */}
      <button
        type="button"
        onClick={() => navigate({ kind: 'search' })}
        className="w-full h-[46px] mt-[6px] rounded-[13px] bg-field px-[14px] flex items-center gap-[10px] text-muted text-[16px] text-left active:opacity-80"
      >
        <Search size={21} strokeWidth={1.85} className="shrink-0" />
        <span className="truncate">Деталь, номер или коробка</span>
      </button>

      {/* Projects */}
      <SectionCaption
        title={`Проекты · ${state.data.projects.length}`}
        actionLabel="Добавить авто"
        onAction={() =>
          showToast('Добавление автомобиля доступно на этапе М1')
        }
      />

      {state.data.projects.map((project) => {
        const stats = getProjectStats(state.data, project.id);
        return (
          <Panel key={project.id} className="mb-[14px]">
            <button
              type="button"
              onClick={() =>
                navigate({ kind: 'project', projectId: project.id })
              }
              className="w-full text-left block active:opacity-95 transition-opacity"
            >
              {project.photo ? (
                <SpritePhoto
                  photo={project.photo}
                  badge={String(project.year)}
                  alt={project.name}
                  className="h-[143px] rounded-none"
                />
              ) : null}
              <div className="sb-row min-h-[74px] px-[14px] py-[12px]">
                <div className="min-w-0 flex-1">
                  <div className="text-[18px] font-bold tracking-[-0.7px] leading-[1.2] truncate">
                    {project.name}
                  </div>
                  <div className="text-[14px] text-muted mt-[3px]">
                    {formatPositions(stats.positionsCount)}
                  </div>
                </div>
                <div className="shrink-0">
                  {stats.toBuyCount > 0 ? (
                    <Pill tone="hot" className="text-[12px]">
                      Докупить {stats.toBuyCount}
                    </Pill>
                  ) : (
                    <Pill tone="ok" className="text-[12px]">
                      Всё есть
                    </Pill>
                  )}
                </div>
                <RowChevron />
              </div>
            </button>
          </Panel>
        );
      })}

      {/* Unassigned stock */}
      <Panel>
        <button
          type="button"
          onClick={() => navigate({ kind: 'unassigned' })}
          className="sb-row sb-row-interactive"
        >
          <IconBox>
            <Box size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Без проекта
          </div>
          <div className="text-[16px] font-bold tabular-nums shrink-0">
            {unassignedCount}
          </div>
          <RowChevron />
        </button>
      </Panel>

      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </AppShell>
  );
}
