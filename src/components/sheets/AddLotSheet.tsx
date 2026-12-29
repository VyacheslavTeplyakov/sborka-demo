import { useEffect, useMemo, useState } from 'react';
import { Camera, Check, CheckCircle2, Info, MapPin } from 'lucide-react';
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
import type { Condition } from '@/domain/types';
import {
  getNeedStats,
  getPartById,
  getPlaceById,
  getPlaceParentPathString,
  isServiceableCondition,
} from '@/domain/selectors';
import {
  conditionLabel,
  formatRub,
  parseRubToKop,
  shortProjectName,
} from '@/domain/format';

const CONDITIONS: Condition[] = ['new', 'used', 'unchecked'];

interface AddLotSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partId: string;
  needId: string | null;
  presetPlaceId?: string | null;
  onSaved?: (result: { completedNow: boolean }) => void;
}

export function AddLotSheet({
  open,
  onOpenChange,
  partId,
  needId,
  presetPlaceId,
  onSaved,
}: AddLotSheetProps) {
  const { state, performAddLot, showToast } = useGarage();
  const part = getPartById(state.data, partId);
  const needStats = useMemo(() => {
    if (!needId) return null;
    try {
      return getNeedStats(state.data, needId);
    } catch {
      return null;
    }
  }, [state.data, needId]);

  const [qtyRaw, setQtyRaw] = useState('1');
  const [priceRaw, setPriceRaw] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [condition, setCondition] = useState<Condition>('new');
  const [showConditionPicker, setShowConditionPicker] = useState(false);
  const [placePickerOpen, setPlacePickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const defaultQty = needStats ? Math.max(1, needStats.deficit) : 1;
    setQtyRaw(String(defaultQty));
    setPriceRaw('');
    setCondition('new');
    setShowConditionPicker(false);
    setSubmitting(false);

    if (presetPlaceId !== undefined) {
      setPlaceId(presetPlaceId);
    } else {
      const existingBox = needStats?.placeSummaries.find((p) => p.placeId);
      setPlaceId(existingBox?.placeId ?? state.recentPlaceIds[0] ?? null);
    }
  }, [open, partId, needId, presetPlaceId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!part) return null;

  const qtyNum = qtyRaw === '' ? 0 : parseInt(qtyRaw, 10);
  const unitPriceKop = parseRubToKop(priceRaw);
  const totalKop =
    unitPriceKop !== null && qtyNum >= 1 ? unitPriceKop * qtyNum : null;

  const selectedPlace = getPlaceById(state.data, placeId);
  const placeParentPath = selectedPlace
    ? getPlaceParentPathString(state.data, selectedPlace.id)
    : 'Можно указать позже';

  const subtitle = needStats
    ? `${shortProjectName(needStats.project)} · ${
        needStats.categoryPath[needStats.categoryPath.length - 1]?.name ?? ''
      }`
    : 'Без проекта';

  const valid = Number.isInteger(qtyNum) && qtyNum >= 1;

  const willAddToKit = isServiceableCondition(condition);
  const nextHave = needStats
    ? needStats.have + (willAddToKit ? Math.max(0, qtyNum) : 0)
    : 0;

  const handleSave = () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    const res = performAddLot({
      partId,
      needId,
      qty: qtyNum,
      priceKop: unitPriceKop,
      placeId,
      condition,
    });
    setSubmitting(false);
    if (!res.ok) {
      showToast(res.error ?? 'Ошибка сохранения');
      return;
    }
    onOpenChange(false);
    onSaved?.({ completedNow: Boolean(res.completedNow) });
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <BottomSheetContent title="Новая партия">
          {/* Part summary */}
          <div className="flex items-center gap-3">
            <PartThumb part={part} />
            <div className="min-w-0 flex-1">
              <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                {part.name}
              </div>
              <div className="text-[14px] text-muted mt-[2px] truncate">
                {subtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                showToast('Фотографии с камеры появятся на этапе М1')
              }
              aria-label="Снять фото"
              className="w-[44px] h-[44px] rounded-full bg-surface flex items-center justify-center text-ink shrink-0 active:scale-95"
            >
              <Camera size={21} strokeWidth={1.85} />
            </button>
          </div>

          <div className="h-[18px]" />

          {/* Qty, unit price, total */}
          <Panel>
            <div className="sb-row min-h-[60px]">
              <div className="text-[16px] font-bold tracking-[-0.4px] flex-1">
                Количество
              </div>
              <QtyStepper
                value={qtyRaw}
                onChange={setQtyRaw}
                min={1}
                ariaLabel="Количество в партии"
              />
            </div>

            <label className="sb-row min-h-[60px] cursor-text">
              <div className="text-[16px] font-bold tracking-[-0.4px] flex-1">
                Цена за штуку
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="decimal"
                  value={priceRaw}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^\d.,]/g, '');
                    setPriceRaw(cleaned);
                  }}
                  placeholder="—"
                  aria-label="Цена за штуку в рублях"
                  className="w-[100px] text-right bg-transparent text-[16px] font-bold tabular-nums text-ink placeholder:text-muted outline-none focus:bg-field rounded-[8px] px-2 py-1"
                />
                {priceRaw.trim() ? (
                  <span className="text-[16px] font-bold text-ink">₽</span>
                ) : null}
              </div>
            </label>

            <div className="sb-row min-h-[60px]">
              <div className="text-[16px] font-bold tracking-[-0.4px] flex-1">
                Сумма покупки
              </div>
              <div className="text-[16px] font-bold tabular-nums">
                {formatRub(totalKop)}
              </div>
            </div>
          </Panel>

          <div className="h-[12px]" />

          {/* Place & condition */}
          <Panel>
            <button
              type="button"
              onClick={() => setPlacePickerOpen(true)}
              className="sb-row sb-row-interactive min-h-[60px]"
            >
              <IconBox>
                <MapPin size={22} strokeWidth={1.85} />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
                  {selectedPlace ? selectedPlace.name : 'Пока без адреса'}
                </div>
                <div className="text-[14px] text-muted mt-[2px] truncate">
                  {placeParentPath}
                </div>
              </div>
              <RowChevron />
            </button>

            <button
              type="button"
              onClick={() => setShowConditionPicker((v) => !v)}
              className="sb-row sb-row-interactive min-h-[60px]"
            >
              <IconBox>
                <CheckCircle2 size={22} strokeWidth={1.85} />
              </IconBox>
              <div className="text-[16px] font-bold tracking-[-0.4px] flex-1">
                Состояние
              </div>
              <div className="text-[16px] font-bold">
                {conditionLabel(condition)}
              </div>
              <RowChevron />
            </button>

            {showConditionPicker ? (
              <div className="px-3 pb-3 pt-1 flex gap-2 bg-paper/60 border-t border-line">
                {CONDITIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCondition(c);
                      setShowConditionPicker(false);
                    }}
                    className={`flex-1 py-2.5 rounded-[11px] text-[14px] font-semibold transition-colors ${
                      condition === c
                        ? 'bg-ink text-paper'
                        : 'bg-surface text-ink border border-line'
                    }`}
                  >
                    {conditionLabel(c)}
                  </button>
                ))}
              </div>
            ) : null}
          </Panel>

          {/* Prediction banner */}
          {needStats && valid ? (
            <div className="mt-[14px]">
              {!willAddToKit ? (
                <InfoBanner
                  tone="neutral"
                  icon={<Info size={19} strokeWidth={1.85} />}
                >
                  Непроверенные детали не засчитываются в комплект до проверки
                </InfoBanner>
              ) : nextHave >= needStats.need.qty ? (
                <InfoBanner
                  tone="ok"
                  icon={<Check size={20} strokeWidth={2} />}
                >
                  После покупки будет {nextHave} из {needStats.need.qty}
                </InfoBanner>
              ) : (
                <InfoBanner
                  tone="neutral"
                  icon={<Info size={19} strokeWidth={1.85} />}
                >
                  После покупки будет {nextHave} из {needStats.need.qty} ·
                  останется докупить {needStats.need.qty - nextHave}
                </InfoBanner>
              )}
            </div>
          ) : null}

          <div className="h-[16px]" />

          <PrimaryButton disabled={!valid || submitting} onClick={handleSave}>
            Сохранить партию
          </PrimaryButton>
        </BottomSheetContent>
      </Sheet>

      <PlacePickerSheet
        open={placePickerOpen}
        onOpenChange={setPlacePickerOpen}
        selectedPlaceId={placeId}
        allowUnplaced
        title="Куда положить?"
        onSelect={(id) => setPlaceId(id)}
      />
    </>
  );
}
