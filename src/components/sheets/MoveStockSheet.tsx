import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  PackageMinus,
  PackagePlus,
} from 'lucide-react';
import { Sheet, BottomSheetContent } from '@/components/ui/sheet';
import {
  IconBox,
  InfoBanner,
  Panel,
  PrimaryButton,
  QtyStepper,
  RowChevron,
} from '@/components/common/Primitives';
import { PartThumb } from '@/components/media/ItemIcons';
import { PlacePickerSheet } from './PlacePickerSheet';
import { useGarage } from '@/store/GarageContext';
import {
  getMovableSources,
  getPartById,
  getPlaceById,
  getPlaceParentPathString,
} from '@/domain/selectors';
import { validateMoveStock } from '@/domain/operations';

interface MoveStockSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partId: string;
  needId: string | null;
}

export function MoveStockSheet({
  open,
  onOpenChange,
  partId,
  needId,
}: MoveStockSheetProps) {
  const { state, performMoveStock, showToast } = useGarage();
  const part = getPartById(state.data, partId);
  const sources = useMemo(
    () => getMovableSources(state.data, partId, needId),
    [state.data, partId, needId]
  );

  const [sourceKey, setSourceKey] = useState<string>('');
  const [targetPlaceId, setTargetPlaceId] = useState<string | null>(null);
  const [qtyRaw, setQtyRaw] = useState<string>('1');
  const [showSourceList, setShowSourceList] = useState(false);
  const [placePickerOpen, setPlacePickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Initialize defaults whenever sheet opens
  useEffect(() => {
    if (!open || sources.length === 0) return;
    const initialSource = sources[0];
    setSourceKey(initialSource.key);
    setShowSourceList(false);
    setSubmitting(false);

    // Pick a sensible default destination box different from source
    const otherBox =
      state.recentPlaceIds
        .map((id) => getPlaceById(state.data, id))
        .find((p) => p && p.id !== initialSource.placeId) ??
      state.data.places.find((p) => p.code && p.id !== initialSource.placeId) ??
      null;
    setTargetPlaceId(otherBox ? otherBox.id : null);
    setQtyRaw(initialSource.qty >= 2 ? '2' : '1');
  }, [open, partId, needId]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSource =
    sources.find((s) => s.key === sourceKey) ?? sources[0] ?? null;
  const targetPlace = getPlaceById(state.data, targetPlaceId);
  const targetParentPath = targetPlace
    ? getPlaceParentPathString(state.data, targetPlace.id)
    : 'Место не указано';

  const qtyNum = qtyRaw === '' ? 0 : parseInt(qtyRaw, 10);

  const validation = useMemo(() => {
    if (!activeSource) return { ok: false, error: 'Нет остатков для переноса' };
    return validateMoveStock(state.data, {
      partId,
      needId,
      sourceGroupKey: activeSource.key,
      targetPlaceId,
      qty: qtyNum,
    });
  }, [state.data, partId, needId, activeSource, targetPlaceId, qtyNum]);

  if (!part || !activeSource) return null;

  const handleConfirm = () => {
    if (!validation.ok || submitting) return;
    setSubmitting(true);
    const res = performMoveStock({
      partId,
      needId,
      sourceGroupKey: activeSource.key,
      targetPlaceId,
      qty: qtyNum,
    });
    setSubmitting(false);
    if (!res.ok) {
      showToast(res.error ?? 'Не удалось переместить');
      return;
    }
    onOpenChange(false);
    showToast(`Перемещено ${qtyNum} шт.`);
  };

  const sourceHeading = activeSource.place
    ? `Из ${activeSource.place.code ?? activeSource.place.name}`
    : 'Из «Без адреса»';
  const targetHeading = targetPlace
    ? `В ${targetPlace.code ?? targetPlace.name}`
    : 'В «Без адреса»';
  const sourceCaption = activeSource.place
    ? `В коробке ${activeSource.place.code ?? activeSource.place.name} лежит ${activeSource.qty} шт.`
    : `Без адреса лежит ${activeSource.qty} шт.`;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <BottomSheetContent title="Переместить">
          {/* Part summary */}
          <div className="flex items-center gap-3">
            <PartThumb part={part} />
            <div className="min-w-0">
              <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                {part.name}
              </div>
              <div className="text-[14px] text-muted mt-[2px] tabular-nums">
                {sourceCaption}
              </div>
            </div>
          </div>

          <div className="h-[18px]" />

          {/* From / To */}
          <Panel>
            <button
              type="button"
              onClick={() => {
                if (sources.length > 1) setShowSourceList((v) => !v);
              }}
              className="sb-row sb-row-interactive min-h-[60px]"
            >
              <IconBox>
                <PackageMinus size={22} strokeWidth={1.85} />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                  {sourceHeading}
                </div>
                <div className="text-[14px] text-muted mt-[2px] truncate">
                  {activeSource.subtitle}
                </div>
              </div>
              {sources.length > 1 ? <RowChevron /> : null}
            </button>

            {showSourceList && sources.length > 1 ? (
              <div className="px-3 pb-2 bg-paper/60 border-t border-line">
                {sources.map((src) => {
                  const selected = src.key === activeSource.key;
                  return (
                    <button
                      key={src.key}
                      type="button"
                      onClick={() => {
                        setSourceKey(src.key);
                        setShowSourceList(false);
                        if (qtyNum > src.qty) {
                          setQtyRaw(String(Math.max(1, src.qty)));
                        }
                      }}
                      className="w-full flex items-center justify-between py-2.5 px-2 rounded-[10px] text-[14px] active:bg-field"
                    >
                      <span className="font-semibold">
                        {src.place ? src.place.name : 'Без адреса'}
                        {src.askingKop !== undefined ? ' (к продаже)' : ''}
                      </span>
                      <span
                        className={
                          selected
                            ? 'font-bold text-hot tabular-nums'
                            : 'text-muted tabular-nums'
                        }
                      >
                        {src.qty} шт.
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setPlacePickerOpen(true)}
              className="sb-row sb-row-interactive min-h-[60px]"
            >
              <IconBox>
                <PackagePlus size={22} strokeWidth={1.85} />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                  {targetHeading}
                </div>
                <div className="text-[14px] text-muted mt-[2px] truncate">
                  {targetParentPath}
                </div>
              </div>
              <RowChevron />
            </button>
          </Panel>

          <div className="h-[12px]" />

          {/* Quantity */}
          <Panel>
            <div className="sb-row min-h-[60px]">
              <div className="text-[16px] font-bold tracking-[-0.4px] flex-1">
                Количество
              </div>
              <QtyStepper
                value={qtyRaw}
                onChange={setQtyRaw}
                min={1}
                ariaLabel="Количество для переноса"
              />
            </div>
          </Panel>

          {/* Preview or error */}
          <div className="mt-[14px]">
            {validation.ok ? (
              <InfoBanner
                tone="neutral"
                icon={<ArrowLeftRight size={20} strokeWidth={1.85} />}
              >
                {validation.sourceAfter === validation.targetAfter
                  ? `После переноса в ${validation.sourceLabel} и ${validation.targetLabel} будет по ${validation.sourceAfter} шт. Всего останется ${validation.totalQty} шт.`
                  : `После переноса в ${validation.sourceLabel} будет ${validation.sourceAfter} шт., в ${validation.targetLabel} — ${validation.targetAfter} шт. Всего останется ${validation.totalQty} шт.`}
              </InfoBanner>
            ) : (
              <InfoBanner
                tone="hot"
                icon={<AlertTriangle size={20} strokeWidth={1.85} />}
              >
                {validation.error}
              </InfoBanner>
            )}
          </div>

          <div className="h-[14px]" />

          <PrimaryButton
            disabled={!validation.ok || submitting}
            onClick={handleConfirm}
          >
            {qtyNum >= 1 ? `Переместить ${qtyNum} шт.` : 'Переместить'}
          </PrimaryButton>
        </BottomSheetContent>
      </Sheet>

      <PlacePickerSheet
        open={placePickerOpen}
        onOpenChange={setPlacePickerOpen}
        selectedPlaceId={targetPlaceId}
        excludePlaceId={activeSource.placeId}
        allowUnplaced
        title="Куда положить?"
        onSelect={(id) => setTargetPlaceId(id)}
      />
    </>
  );
}
