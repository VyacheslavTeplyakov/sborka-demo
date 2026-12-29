import { useMemo, useState } from 'react';
import {
  Camera,
  CarFront,
  Check,
  Coins,
  Hash,
  Layers,
  MapPin,
  ScanText,
  SlidersHorizontal,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  IconBox,
  Panel,
  PrimaryButton,
  QtyStepper,
  RowChevron,
} from '@/components/common/Primitives';
import { PlacePickerSheet } from '@/components/sheets/PlacePickerSheet';
import { AddLotSheet } from '@/components/sheets/AddLotSheet';
import { SkuScannerSheet } from '@/components/sheets/SkuScannerSheet';
import { useGarage } from '@/store/GarageContext';
import type { Condition, NewPartPrefill } from '@/domain/types';
import {
  getCategoryById,
  getCategoryPath,
  getPlaceById,
  getPlaceParentPathString,
  getProjectById,
} from '@/domain/selectors';
import { findSimilarParts } from '@/domain/search';
import { conditionLabel, parseRubToKop } from '@/domain/format';

const CONDITIONS: Condition[] = ['new', 'used', 'unchecked'];

export function NewPartScreen({ prefill }: { prefill?: NewPartPrefill }) {
  const { state, goBack, replace, performCreatePart, showToast } = useGarage();

  const [name, setName] = useState(prefill?.name ?? '');
  const [qtyRaw, setQtyRaw] = useState('1');
  const [placeId, setPlaceId] = useState<string | null>(
    prefill?.placeId ?? null
  );
  const [projectId, setProjectId] = useState<string | null>(
    prefill?.projectId ?? null
  );
  const [categoryId, setCategoryId] = useState<string | null>(() => {
    if (prefill?.categoryId) return prefill.categoryId;
    if (prefill?.projectId) {
      return (
        state.data.categories.find((c) => c.projectId === prefill.projectId)
          ?.id ?? null
      );
    }
    return null;
  });
  const [requiredQtyRaw, setRequiredQtyRaw] = useState('1');
  const [priceRaw, setPriceRaw] = useState('');
  const [sku, setSku] = useState('');
  const [condition, setCondition] = useState<Condition>('new');
  const [note, setNote] = useState('');

  const [placePickerOpen, setPlacePickerOpen] = useState(false);
  const [projectPickerOpen, setProjectPickerOpen] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [moreFieldsOpen, setMoreFieldsOpen] = useState(false);
  const [skuScannerOpen, setSkuScannerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // If user decides to add a lot to an existing similar part instead
  const [existingLotTarget, setExistingLotTarget] = useState<{
    partId: string;
    needId: string | null;
  } | null>(null);

  const selectedPlace = getPlaceById(state.data, placeId);
  const selectedProject = projectId
    ? getProjectById(state.data, projectId) ?? null
    : null;
  const projectCategories = useMemo(
    () =>
      projectId
        ? state.data.categories.filter((c) => c.projectId === projectId)
        : [],
    [state.data.categories, projectId]
  );
  const selectedCategory = categoryId
    ? getCategoryById(state.data, categoryId) ?? null
    : null;

  const similarParts = useMemo(
    () => findSimilarParts(state.data, name, sku),
    [state.data, name, sku]
  );

  const qtyNum = qtyRaw === '' ? 0 : parseInt(qtyRaw, 10);
  const reqNum = requiredQtyRaw === '' ? qtyNum : parseInt(requiredQtyRaw, 10);
  const canSave =
    name.trim().length > 0 &&
    Number.isInteger(qtyNum) &&
    qtyNum >= 1 &&
    (!projectId || Boolean(categoryId));

  const handleSelectProject = (nextProjId: string | null) => {
    setProjectId(nextProjId);
    setProjectPickerOpen(false);
    if (nextProjId) {
      const firstCat = state.data.categories.find(
        (c) => c.projectId === nextProjId
      );
      setCategoryId(firstCat?.id ?? null);
      setRequiredQtyRaw(qtyRaw || '1');
    } else {
      setCategoryId(null);
    }
  };

  const handleSave = () => {
    if (!canSave || submitting) return;
    setSubmitting(true);
    const res = performCreatePart({
      name,
      qty: qtyNum,
      placeId,
      projectId,
      categoryId,
      requiredQty: projectId ? Math.max(1, reqNum || 1) : undefined,
      priceKop: parseRubToKop(priceRaw),
      sku: sku.trim() || undefined,
      condition,
      note: note.trim() || undefined,
    });
    setSubmitting(false);
    if (!res.ok || !res.partId) {
      showToast(res.error ?? 'Не удалось сохранить');
      return;
    }
    replace({
      kind: 'part',
      partId: res.partId,
      needId: res.needId ?? null,
    });
    showToast('Деталь добавлена');
  };

  return (
    <AppShell
      showBottomNav={false}
      stickyFooter={
        <PrimaryButton
          disabled={!canSave || submitting}
          onClick={handleSave}
        >
          <Check size={20} strokeWidth={2} />
          Сохранить
        </PrimaryButton>
      }
    >
      <BackBar label="Отмена" onBack={goBack} />

      <div className="flex items-center h-[55px]">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Новая деталь
        </h1>
      </div>

      <div className="h-[9px]" />

      <PrimaryButton
        variant="alt"
        onClick={() => showToast('Съёмка и выбор фото доступны на этапе М1')}
      >
        <Camera size={20} strokeWidth={1.85} />
        Снять или выбрать фото
      </PrimaryButton>

      <div className="h-[15px]" />

      {/* Main fields: Name, Qty, Place */}
      <Panel>
        <label className="sb-row !flex-col !items-start !gap-0 cursor-text py-[11px] px-[14px]">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Молдинг двери"
            aria-label="Название детали"
            className="w-full bg-transparent text-[16px] font-bold tracking-[-0.4px] leading-[1.25] text-ink placeholder:text-muted/60 outline-none"
          />
          <div className="text-[14px] text-muted mt-[3px]">Название</div>
        </label>

        <div className="sb-row">
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Количество
          </div>
          <QtyStepper
            value={qtyRaw}
            onChange={(next) => {
              setQtyRaw(next);
              if (projectId && requiredQtyRaw === qtyRaw) {
                setRequiredQtyRaw(next);
              }
            }}
            min={1}
          />
        </div>

        <button
          type="button"
          onClick={() => setPlacePickerOpen(true)}
          className="sb-row sb-row-interactive"
        >
          <IconBox>
            <MapPin size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="min-w-0 flex-1">
            <div className="text-[16px] font-bold tracking-[-0.4px] truncate">
              {selectedPlace ? selectedPlace.name : 'Выбрать место'}
            </div>
            <div className="text-[14px] text-muted mt-[3px] truncate">
              {selectedPlace
                ? getPlaceParentPathString(state.data, selectedPlace.id) ||
                  'Адрес выбран'
                : 'Можно указать позже'}
            </div>
          </div>
          <RowChevron />
        </button>
      </Panel>

      {/* Non-blocking duplicate suggestion (Spec §3) */}
      {similarParts.length > 0 ? (
        <div className="mt-3 rounded-[14px] bg-warm/70 border border-hot/20 p-3">
          <div className="text-[13px] font-semibold text-hot">
            Похожая деталь уже есть в гараже:
          </div>
          <div className="mt-2 space-y-1.5">
            {similarParts.slice(0, 2).map((sp) => {
              const spNeed = state.data.needs.find((n) => n.partId === sp.id);
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() =>
                    setExistingLotTarget({
                      partId: sp.id,
                      needId: spNeed?.id ?? null,
                    })
                  }
                  className="w-full flex items-center justify-between bg-surface rounded-[10px] px-3 py-2 text-left active:opacity-80"
                >
                  <span className="text-[14px] font-semibold truncate">
                    {sp.name}
                  </span>
                  <span className="text-[13px] font-semibold text-hot shrink-0 ml-2">
                    Добавить партию →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="h-[15px]" />

      {/* Project, Price, More fields */}
      <Panel>
        <button
          type="button"
          onClick={() => setProjectPickerOpen((v) => !v)}
          className="sb-row sb-row-interactive"
        >
          <IconBox>
            <CarFront size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Проект
          </div>
          <div className="text-[16px] font-bold truncate max-w-[160px]">
            {selectedProject ? selectedProject.name : 'Без проекта'}
          </div>
          <RowChevron />
        </button>

        {projectPickerOpen ? (
          <div className="px-3 pb-2.5 pt-1 bg-paper/60 border-t border-line">
            <button
              type="button"
              onClick={() => handleSelectProject(null)}
              className="w-full text-left px-3 py-2.5 rounded-[10px] text-[15px] font-semibold active:bg-field"
            >
              <span className={projectId === null ? 'text-hot' : ''}>
                Без проекта
              </span>
            </button>
            {state.data.projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectProject(p.id)}
                className="w-full text-left px-3 py-2.5 rounded-[10px] text-[15px] font-semibold active:bg-field"
              >
                <span className={projectId === p.id ? 'text-hot' : ''}>
                  {p.name}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {/* Category & Needed qty when project is selected */}
        {selectedProject ? (
          <>
            <button
              type="button"
              onClick={() => setCategoryPickerOpen((v) => !v)}
              className="sb-row sb-row-interactive"
            >
              <IconBox>
                <Layers size={22} strokeWidth={1.85} />
              </IconBox>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold tracking-[-0.4px]">
                  Раздел
                </div>
                {selectedCategory ? (
                  <div className="text-[13px] text-muted mt-[2px] truncate">
                    {getCategoryPath(state.data, selectedCategory.id)
                      .map((c) => c.name)
                      .join(' / ')}
                  </div>
                ) : null}
              </div>
              <RowChevron />
            </button>

            {categoryPickerOpen ? (
              <div className="px-3 pb-2.5 pt-1 bg-paper/60 border-t border-line max-h-[200px] overflow-y-auto">
                {projectCategories.map((c) => {
                  const fullPath = getCategoryPath(state.data, c.id)
                    .map((n) => n.name)
                    .join(' / ');
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCategoryId(c.id);
                        setCategoryPickerOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-[10px] text-[14px] font-medium active:bg-field"
                    >
                      <span
                        className={
                          c.id === categoryId ? 'font-bold text-hot' : ''
                        }
                      >
                        {fullPath}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="sb-row">
              <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
                Нужно по плану
              </div>
              <QtyStepper
                value={requiredQtyRaw}
                onChange={setRequiredQtyRaw}
                min={1}
                ariaLabel="Нужно штук для проекта"
              />
            </div>
          </>
        ) : null}

        {/* Price */}
        <label className="sb-row cursor-text">
          <IconBox>
            <Coins size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Цена за штуку
          </div>
          <div className="flex items-center gap-1">
            <input
              type="text"
              inputMode="decimal"
              value={priceRaw}
              onChange={(e) =>
                setPriceRaw(e.target.value.replace(/[^\d.,]/g, ''))
              }
              placeholder="—"
              aria-label="Цена за штуку"
              className="w-[96px] text-right bg-transparent text-[16px] font-bold tabular-nums text-ink placeholder:text-muted outline-none focus:bg-field rounded-[8px] px-2 py-1"
            />
            {priceRaw.trim() ? (
              <span className="text-[16px] font-bold">₽</span>
            ) : null}
          </div>
        </label>

        {/* Part number (SKU) with camera OCR/barcode scan */}
        <div className="sb-row">
          <IconBox>
            <Hash size={21} strokeWidth={1.85} />
          </IconBox>
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Артикул"
              aria-label="Артикул детали"
              className="w-full bg-transparent text-[16px] font-bold tracking-[-0.2px] tabular-nums text-ink placeholder:text-muted/70 outline-none"
            />
            <div className="text-[13px] text-muted mt-[2px]">
              Номер детали или скан с фото
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSkuScannerOpen(true)}
            aria-label="Сканировать артикул камерой"
            title="Сканировать артикул"
            className="w-[44px] h-[44px] rounded-[11px] bg-field flex items-center justify-center text-ink shrink-0 active:scale-95 transition-transform"
          >
            <ScanText size={21} strokeWidth={1.85} />
          </button>
        </div>

        {/* More fields */}
        <button
          type="button"
          onClick={() => setMoreFieldsOpen((v) => !v)}
          className="sb-row sb-row-interactive"
        >
          <IconBox>
            <SlidersHorizontal size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="min-w-0 flex-1">
            <div className="text-[16px] font-bold tracking-[-0.4px]">
              Другие поля
            </div>
            <div className="text-[14px] text-muted mt-[3px]">
              Состояние, заметка
            </div>
          </div>
          <RowChevron />
        </button>

        {moreFieldsOpen ? (
          <div className="px-4 pb-4 pt-2 space-y-3 bg-paper/60 border-t border-line">
            <div>
              <span className="block text-[12px] font-bold uppercase tracking-[0.8px] text-muted mb-1">
                Состояние
              </span>
              <div className="flex gap-2">
                {CONDITIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCondition(c)}
                    className={`flex-1 py-2.5 rounded-[11px] text-[14px] font-semibold ${
                      condition === c
                        ? 'bg-ink text-paper'
                        : 'bg-surface text-ink border border-line'
                    }`}
                  >
                    {conditionLabel(c)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-bold uppercase tracking-[0.8px] text-muted mb-1">
                Заметка
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Сторона, особенности"
                className="w-full h-[44px] rounded-[11px] bg-surface px-3 text-[16px] text-ink outline-none border border-line"
              />
            </div>
          </div>
        ) : null}
      </Panel>

      <p className="text-[14px] leading-[1.45] text-muted px-[3px] pt-[13px]">
        Достаточно названия. Привязать деталь к машине можно в любой момент.
      </p>

      <PlacePickerSheet
        open={placePickerOpen}
        onOpenChange={setPlacePickerOpen}
        selectedPlaceId={placeId}
        allowUnplaced
        title="Куда положить?"
        onSelect={(id) => setPlaceId(id)}
      />

      <SkuScannerSheet
        open={skuScannerOpen}
        onOpenChange={setSkuScannerOpen}
        onApply={(scanned) => {
          setSku(scanned);
          showToast(`Артикул распознан: ${scanned}`);
        }}
      />

      {existingLotTarget ? (
        <AddLotSheet
          open={Boolean(existingLotTarget)}
          onOpenChange={(open) => {
            if (!open) setExistingLotTarget(null);
          }}
          partId={existingLotTarget.partId}
          needId={existingLotTarget.needId}
          presetPlaceId={placeId}
          onSaved={({ completedNow }) => {
            const target = existingLotTarget;
            setExistingLotTarget(null);
            replace({
              kind: 'part',
              partId: target.partId,
              needId: target.needId,
              completedBannerTs: completedNow ? Date.now() : undefined,
            });
          }}
        />
      ) : null}
    </AppShell>
  );
}
