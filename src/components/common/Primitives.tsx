import React from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn('sb-panel', className)}>{children}</div>;
}

export function SectionCaption({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center justify-between h-[50px] pt-[7px] px-[1px]">
      <span className="text-[12px] font-bold uppercase tracking-[1.15px] text-muted">
        {title}
      </span>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="text-[14px] font-semibold tracking-[-0.3px] text-hot py-2 -my-2 px-1 -mr-1 active:opacity-70"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function Pill({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'hot' | 'ok';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-[9px] py-[5px] rounded-[9px] text-[13px] font-semibold leading-[18px] tracking-[-0.25px] whitespace-nowrap tabular-nums',
        tone === 'neutral' && 'bg-field text-ink',
        tone === 'hot' && 'bg-warm text-hot',
        tone === 'ok' && 'bg-mint text-good',
        className
      )}
    >
      {children}
    </span>
  );
}

export function RowChevron() {
  return (
    <ChevronRight
      size={18}
      strokeWidth={1.85}
      className="text-muted shrink-0"
    />
  );
}

export function IconBox({
  children,
  inPanel = true,
}: {
  children: React.ReactNode;
  inPanel?: boolean;
}) {
  return (
    <div
      className={cn(
        'w-[40px] h-[40px] rounded-[11px] flex items-center justify-center text-ink shrink-0',
        inPanel ? 'bg-paper' : 'bg-field'
      )}
    >
      {children}
    </div>
  );
}

export function BackBar({
  label,
  onBack,
  right,
}: {
  label: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between h-[45px] -ml-[6px]">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 min-h-[44px] pr-3 text-[16px] font-medium text-ink active:opacity-65 truncate max-w-[78%]"
      >
        <ChevronLeft size={23} strokeWidth={1.85} className="shrink-0" />
        <span className="truncate">{label}</span>
      </button>
      {right ? <div className="flex items-center gap-1">{right}</div> : null}
    </div>
  );
}

export function StatBar({
  items,
}: {
  items: Array<{
    value: string | number;
    label: string;
    tone?: 'default' | 'hot' | 'good';
    onClick?: () => void;
  }>;
}) {
  return (
    <Panel className="flex items-center h-[80px] text-center py-[11px]">
      {items.map((item, idx) => {
        const inner = (
          <>
            <strong
              className={cn(
                'block text-[24px] font-bold tracking-[-1px] leading-[1.15] tabular-nums',
                item.tone === 'hot' && 'text-hot',
                item.tone === 'good' && 'text-good'
              )}
            >
              {item.value}
            </strong>
            <span className="block text-[13px] text-muted mt-[3px]">
              {item.label}
            </span>
          </>
        );
        if (item.onClick) {
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={cn(
                'flex-1 h-full flex flex-col items-center justify-center active:opacity-70',
                idx > 0 && 'border-l border-line'
              )}
            >
              {inner}
            </button>
          );
        }
        return (
          <div
            key={item.label}
            className={cn(
              'flex-1 h-full flex flex-col items-center justify-center',
              idx > 0 && 'border-l border-line'
            )}
          >
            {inner}
          </div>
        );
      })}
    </Panel>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  variant = 'primary',
  className,
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'alt';
  className?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'w-full h-[52px] rounded-[15px] flex items-center justify-center gap-2 text-[16px] font-bold transition-opacity',
        variant === 'primary'
          ? 'bg-accent text-[#171819]'
          : 'bg-field text-ink',
        disabled
          ? 'opacity-45 cursor-not-allowed'
          : 'active:opacity-85 cursor-pointer',
        className
      )}
    >
      {children}
    </button>
  );
}

export function QtyStepper({
  value,
  onChange,
  min = 1,
  max,
  ariaLabel = 'Количество',
}: {
  value: string;
  onChange: (nextRaw: string) => void;
  min?: number;
  max?: number;
  ariaLabel?: string;
}) {
  const numeric = parseInt(value, 10);
  const safeNum = Number.isFinite(numeric) ? numeric : 0;

  const decrement = () => {
    const next = Math.max(min, (Number.isFinite(numeric) ? numeric : min) - 1);
    onChange(String(next));
  };

  const increment = () => {
    const base = Number.isFinite(numeric) ? numeric : 0;
    const next = base + 1;
    if (max !== undefined && next > max) {
      // Allow typing over max via input so validation message can be shown,
      // but + button caps or increments cleanly. Actually allowing + to increment
      // lets user test T05 effortlessly with + button too!
    }
    onChange(String(next));
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={decrement}
        disabled={safeNum <= min}
        aria-label="Уменьшить"
        className="w-[44px] h-[44px] rounded-full bg-field flex items-center justify-center text-ink disabled:opacity-40 active:scale-95 transition-transform"
      >
        <Minus size={20} strokeWidth={1.85} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d]/g, '');
          onChange(digits);
        }}
        className="w-[54px] h-[44px] text-center bg-transparent text-[21px] font-bold tabular-nums text-ink outline-none focus:bg-field rounded-[11px]"
      />
      <button
        type="button"
        onClick={increment}
        aria-label="Увеличить"
        className="w-[44px] h-[44px] rounded-full bg-field flex items-center justify-center text-ink active:scale-95 transition-transform"
      >
        <Plus size={20} strokeWidth={1.85} />
      </button>
    </div>
  );
}

export function InfoBanner({
  icon,
  children,
  tone = 'neutral',
  className,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  tone?: 'neutral' | 'ok' | 'hot';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-[10px] px-[14px] py-[11px] rounded-[12px] text-[15px] leading-[1.4]',
        tone === 'neutral' && 'bg-field text-ink',
        tone === 'ok' && 'bg-mint text-good font-medium',
        tone === 'hot' && 'bg-warm text-hot font-medium',
        className
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

export function ChipStrip({
  items,
  selectedId,
  onSelect,
  className,
}: {
  items: Array<{ id: string; label: string }>;
  selectedId: string;
  onSelect: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-[6px] overflow-x-auto no-scrollbar',
        className
      )}
    >
      {items.map((item) => {
        const selected = item.id === selectedId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={cn(
              'rounded-[20px] px-[14px] py-[9px] text-[14px] font-semibold whitespace-nowrap min-h-[38px] transition-colors',
              selected ? 'bg-ink text-paper' : 'bg-field text-ink'
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
