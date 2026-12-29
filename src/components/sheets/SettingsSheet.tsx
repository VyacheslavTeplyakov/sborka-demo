import { useState } from 'react';
import { Archive, Moon, RotateCcw, Sun } from 'lucide-react';
import { Sheet, BottomSheetContent } from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  IconBox,
  Panel,
  Pill,
  RowChevron,
  SectionCaption,
} from '@/components/common/Primitives';
import { useGarage } from '@/store/GarageContext';

export function SettingsSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state, setTheme, navigate, resetDemo } = useGarage();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <BottomSheetContent title="Настройки">
          <SectionCaption title="Оформление" />
          <Panel>
            <div className="sb-row min-h-[60px]">
              <IconBox>
                {state.theme === 'dark' ? (
                  <Moon size={21} strokeWidth={1.85} />
                ) : (
                  <Sun size={21} strokeWidth={1.85} />
                )}
              </IconBox>
              <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
                Тема
              </div>
              <div className="flex bg-field rounded-[12px] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`px-3 py-1.5 rounded-[9px] text-[13px] font-semibold transition-colors ${
                    state.theme === 'light'
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  Светлая
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`px-3 py-1.5 rounded-[9px] text-[13px] font-semibold transition-colors ${
                    state.theme === 'dark'
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  Тёмная
                </button>
              </div>
            </div>
          </Panel>

          <SectionCaption title="Данные гаража" />
          <Panel>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                navigate({ kind: 'backup' });
              }}
              className="sb-row sb-row-interactive min-h-[60px]"
            >
              <IconBox>
                <Archive size={21} strokeWidth={1.85} />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px]">
                  Копия гаража
                </div>
                <div className="text-[14px] text-muted mt-[2px]">
                  Резервный архив и перенос
                </div>
              </div>
              <Pill>М1</Pill>
              <RowChevron />
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="sb-row sb-row-interactive min-h-[60px]"
            >
              <IconBox>
                <RotateCcw size={21} strokeWidth={1.85} className="text-hot" />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px] text-hot">
                  Сбросить демо
                </div>
                <div className="text-[14px] text-muted mt-[2px]">
                  Вернуть исходные данные из seed.json
                </div>
              </div>
            </button>
          </Panel>

          <p className="text-[13px] leading-[1.45] text-muted px-1 pt-4">
            Этап М0 · учебная база в памяти устройства. Все изменения
            применяются сразу и сбрасываются после перезагрузки страницы или
            нажатия «Сбросить демо».
          </p>
        </BottomSheetContent>
      </Sheet>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Сбросить демо-данные?</AlertDialogTitle>
          <AlertDialogDescription>
            Все добавленные партии, перемещения и новые детали будут удалены.
            Откроется исходный гараж с начальными данными.
          </AlertDialogDescription>
          <div className="mt-5 flex gap-2.5">
            <AlertDialogCancel className="flex-1 h-[46px] rounded-[13px] bg-field text-ink font-semibold text-[15px]">
              Отмена
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmOpen(false);
                onOpenChange(false);
                resetDemo();
              }}
              className="flex-1 h-[46px] rounded-[13px] bg-accent text-[#171819] font-bold text-[15px]"
            >
              Сбросить
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
