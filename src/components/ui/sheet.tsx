import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

interface BottomSheetContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  title: string;
  onClose?: () => void;
  zIndexClass?: string;
}

export const BottomSheetContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  BottomSheetContentProps
>(({ className, children, title, onClose, zIndexClass = 'z-50', ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay
      className={cn(
        'fixed inset-0 bg-[#121414]/45 backdrop-blur-[1px] transition-opacity',
        zIndexClass
      )}
    />
    <DialogPrimitive.Content
      ref={ref}
      aria-describedby={undefined}
      className={cn(
        'fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] max-h-[90dvh] flex flex-col',
        'bg-paper text-ink rounded-t-[27px] shadow-2xl outline-none animate-sheet-up',
        zIndexClass,
        className
      )}
      {...props}
    >
      <div className="pt-2 pb-1 flex justify-center shrink-0">
        <div className="w-[38px] h-[5px] rounded-full bg-[#babbb8]/80 dark:bg-[#555a5d]" />
      </div>
      <div className="flex items-center justify-between h-[56px] px-[var(--pad)] shrink-0">
        <DialogPrimitive.Title className="text-[26px] font-bold tracking-[-1px] leading-[1.15]">
          {title}
        </DialogPrimitive.Title>
        <DialogPrimitive.Close
          onClick={onClose}
          aria-label="Закрыть"
          className="w-[44px] h-[44px] rounded-full bg-surface flex items-center justify-center text-ink active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
          <X size={21} strokeWidth={1.85} />
        </DialogPrimitive.Close>
      </div>
      <div
        className="overflow-y-auto px-[var(--pad)] pb-[calc(24px+env(safe-area-inset-bottom))]"
      >
        {children}
      </div>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
BottomSheetContent.displayName = 'BottomSheetContent';
