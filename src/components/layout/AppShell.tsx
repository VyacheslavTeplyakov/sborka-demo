import React from 'react';
import { Layers, ListChecks, Package, Plus, Warehouse } from 'lucide-react';
import { useGarage } from '@/store/GarageContext';
import type { TabId } from '@/domain/types';
import { cn } from '@/lib/utils';

export function AppShell({
  children,
  showBottomNav = true,
  stickyFooter,
}: {
  children: React.ReactNode;
  showBottomNav?: boolean;
  stickyFooter?: React.ReactNode;
}) {
  const { state, selectTab, openNewPart, scrollContainerRef } = useGarage();

  return (
    <div className="min-h-[100dvh] w-full flex justify-center bg-[var(--backdrop)]">
      <div className="relative w-full max-w-[480px] h-[100dvh] flex flex-col bg-paper text-ink shadow-[0_12px_32px_rgba(21,25,14,0.08)] overflow-hidden">
        <div
          ref={scrollContainerRef}
          className={cn(
            'flex-1 overflow-y-auto px-[var(--pad)] pt-[calc(10px+env(safe-area-inset-top))]',
            showBottomNav
              ? 'pb-[calc(104px+env(safe-area-inset-bottom))]'
              : stickyFooter
                ? 'pb-[calc(104px+env(safe-area-inset-bottom))]'
                : 'pb-[calc(28px+env(safe-area-inset-bottom))]'
          )}
        >
          {children}
        </div>

        {stickyFooter ? (
          <div className="absolute bottom-0 left-0 right-0 px-[var(--pad)] pt-3 pb-[calc(18px+env(safe-area-inset-bottom))] bg-gradient-to-t from-paper via-paper/95 to-transparent">
            {stickyFooter}
          </div>
        ) : null}

        {showBottomNav ? (
          <BottomNav
            activeTab={state.activeTab}
            onSelectTab={selectTab}
            onAdd={() => openNewPart()}
          />
        ) : null}

        {state.toast ? (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-[calc(92px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[65] max-w-[340px] px-4 py-2.5 rounded-[14px] bg-ink text-paper text-[14px] font-medium shadow-lg text-center"
          >
            {state.toast}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BottomNav({
  activeTab,
  onSelectTab,
  onAdd,
}: {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onAdd: () => void;
}) {
  const navBtn = (
    tab: TabId,
    label: string,
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>
  ) => {
    const active = activeTab === tab;
    return (
      <button
        type="button"
        onClick={() => onSelectTab(tab)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-[4px] w-[70px] min-h-[48px] text-[11px] font-semibold tracking-[-0.2px] transition-colors',
          active ? 'text-hot' : 'text-muted'
        )}
      >
        <Icon size={23} strokeWidth={1.85} />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Основная навигация"
      className="absolute bottom-0 left-0 right-0 bg-surface border-t border-line px-[7px] pt-[8px] pb-[calc(10px+env(safe-area-inset-bottom))] flex items-center justify-around z-30"
    >
      {navBtn('garage', 'Гараж', Warehouse)}
      {navBtn('catalog', 'Каталог', Layers)}
      <button
        type="button"
        onClick={onAdd}
        aria-label="Добавить деталь"
        className="w-[48px] h-[48px] rounded-[16px] bg-accent text-[#171717] flex items-center justify-center active:scale-95 transition-transform shadow-sm"
      >
        <Plus size={27} strokeWidth={1.9} />
      </button>
      {navBtn('storage', 'Хранение', Package)}
      {navBtn('lists', 'Списки', ListChecks)}
    </nav>
  );
}
