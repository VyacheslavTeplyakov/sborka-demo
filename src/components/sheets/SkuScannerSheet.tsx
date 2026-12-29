import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  RotateCcw,
  ScanText,
} from 'lucide-react';
import { Sheet, BottomSheetContent } from '@/components/ui/sheet';
import {
  Panel,
  Pill,
  PrimaryButton,
} from '@/components/common/Primitives';
import {
  captureVideoReticleToCanvas,
  fileToCanvas,
  recognizeSkuFromCanvas,
  tryDecodeBarcodeFromCanvas,
  type ScanOutcome,
} from '@/lib/skuScanner';
import { extractSkuCandidates } from '@/domain/skuParser';

interface SkuScannerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (sku: string) => void;
}

type CameraState = 'starting' | 'active' | 'unavailable';

export function SkuScannerSheet({
  open,
  onOpenChange,
  onApply,
}: SkuScannerSheetProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<CameraState>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [editedSku, setEditedSku] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);
    setCameraState('starting');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraState('unavailable');
      setCameraError('Камера недоступна в этом браузере — можно загрузить фото');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('active');
    } catch {
      setCameraState('unavailable');
      setCameraError(
        'Нет доступа к камере — снимите или выберите фото кнопкой ниже'
      );
    }
  }, [stopCamera]);

  useEffect(() => {
    if (open && !outcome) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [open, outcome, startCamera, stopCamera]);

  // Passive live barcode check every 450ms while camera preview is running
  useEffect(() => {
    if (!open || cameraState !== 'active' || busy || outcome) return;
    let cancelled = false;

    const timer = window.setInterval(async () => {
      if (cancelled || !videoRef.current) return;
      const canvas = captureVideoReticleToCanvas(videoRef.current);
      if (!canvas) return;
      const code = await tryDecodeBarcodeFromCanvas(canvas);
      if (code && !cancelled) {
        const parsed = extractSkuCandidates(code);
        const best = parsed.best || code;
        const candidates = Array.from(
          new Set([best, code, ...parsed.candidates])
        ).filter(Boolean);
        stopCamera();
        setOutcome({
          source: 'barcode',
          best,
          candidates,
          rawText: code,
          previewDataUrl: canvas.toDataURL('image/jpeg', 0.85),
        });
        setEditedSku(best);
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open, cameraState, busy, outcome, stopCamera]);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      stopCamera();
      setOutcome(null);
      setEditedSku('');
      setBusy(false);
    }
    onOpenChange(next);
  };

  const runRecognition = async (canvas: HTMLCanvasElement) => {
    setBusy(true);
    setProgressLabel('Подготовка…');
    setProgressPct(10);
    try {
      const res = await recognizeSkuFromCanvas(canvas, (status, pct) => {
        setProgressLabel(status);
        setProgressPct(pct);
      });
      stopCamera();
      setOutcome(res);
      setEditedSku(res.best);
    } catch {
      setOutcome({
        source: 'none',
        best: '',
        candidates: [],
        rawText: '',
        previewDataUrl: canvas.toDataURL('image/jpeg', 0.8),
      });
      setEditedSku('');
    } finally {
      setBusy(false);
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current || busy) return;
    const canvas = captureVideoReticleToCanvas(videoRef.current);
    if (!canvas) return;
    await runRecognition(canvas);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const canvas = await fileToCanvas(file);
      await runRecognition(canvas);
    } catch {
      setCameraError('Не удалось открыть выбранное фото');
    }
  };

  const handleRetry = () => {
    setOutcome(null);
    setEditedSku('');
  };

  const handleConfirm = () => {
    const clean = editedSku.trim();
    if (!clean) return;
    onApply(clean);
    handleOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <BottomSheetContent title="Сканер артикула" zIndexClass="z-[60]">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {outcome ? (
          /* Result review state */
          <div>
            <div className="relative rounded-[16px] overflow-hidden bg-[#17191b] border border-line">
              <img
                src={outcome.previewDataUrl}
                alt="Фрагмент с артикулом"
                className="w-full max-h-[150px] object-contain mx-auto"
              />
              <div className="absolute top-2.5 left-2.5">
                {outcome.source === 'barcode' ? (
                  <Pill tone="ok">Штрихкод</Pill>
                ) : outcome.source === 'ocr' ? (
                  <Pill>Текст с фото</Pill>
                ) : (
                  <Pill tone="hot">Не распознано</Pill>
                )}
              </div>
            </div>

            <div className="h-[14px]" />

            <Panel>
              <label className="sb-row !flex-col !items-start !gap-0 cursor-text py-[11px] px-[14px]">
                <input
                  type="text"
                  value={editedSku}
                  onChange={(e) => setEditedSku(e.target.value)}
                  placeholder="Введите или поправьте номер"
                  aria-label="Распознанный артикул"
                  className="w-full bg-transparent text-[19px] font-bold tracking-[0.2px] tabular-nums text-ink placeholder:text-muted/60 outline-none"
                />
                <div className="text-[13px] text-muted mt-[3px]">
                  {outcome.source === 'none'
                    ? 'Не удалось уверенно прочитать номер — попробуйте ближе или при лучшем свете'
                    : 'Проверьте символы перед вставкой'}
                </div>
              </label>
            </Panel>

            {outcome.candidates.length > 1 ? (
              <div className="mt-3">
                <div className="text-[12px] font-bold uppercase tracking-[1px] text-muted mb-2 px-0.5">
                  Другие варианты с фото
                </div>
                <div className="flex flex-wrap gap-2">
                  {outcome.candidates.map((cand) => (
                    <button
                      key={cand}
                      type="button"
                      onClick={() => setEditedSku(cand)}
                      className={`px-3 py-1.5 rounded-[10px] text-[14px] font-semibold tabular-nums transition-colors ${
                        editedSku === cand
                          ? 'bg-ink text-paper'
                          : 'bg-field text-ink'
                      }`}
                    >
                      {cand}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="h-[16px]" />

            <PrimaryButton
              disabled={!editedSku.trim()}
              onClick={handleConfirm}
            >
              <Check size={20} strokeWidth={2} />
              Вставить артикул
            </PrimaryButton>

            <div className="h-[10px]" />

            <PrimaryButton variant="alt" onClick={handleRetry}>
              <RotateCcw size={18} strokeWidth={1.85} />
              Снять ещё раз
            </PrimaryButton>
          </div>
        ) : (
          /* Live viewfinder + photo fallback */
          <div>
            <div className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden bg-[#17191b] flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`w-full h-full object-cover ${
                  cameraState === 'active' ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Targeting reticle overlay */}
              {cameraState === 'active' ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <div className="w-[86%] h-[34%] rounded-[12px] border-2 border-accent shadow-[0_0_0_999px_rgba(0,0,0,0.45)] relative">
                    <div className="absolute -bottom-7 left-0 right-0 text-center text-[12px] font-semibold text-white/90 drop-shadow">
                      Наведите рамку на номер или штрихкод
                    </div>
                  </div>
                </div>
              ) : null}

              {cameraState === 'starting' ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80 text-[14px]">
                  <Loader2 size={24} className="animate-spin" />
                  <span>Запуск камеры…</span>
                </div>
              ) : null}

              {cameraState === 'unavailable' ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white/85 gap-2">
                  <div className="w-[48px] h-[48px] rounded-[14px] bg-white/10 flex items-center justify-center">
                    <Camera size={24} strokeWidth={1.85} />
                  </div>
                  <div className="text-[15px] font-semibold">
                    {cameraError ?? 'Камера недоступна'}
                  </div>
                </div>
              ) : null}

              {busy ? (
                <div className="absolute inset-0 bg-[#121414]/75 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-white px-6 text-center">
                  <Loader2 size={28} className="animate-spin text-accent" />
                  <div className="text-[15px] font-semibold">
                    {progressLabel || 'Распознаём…'}
                  </div>
                  {progressPct > 0 ? (
                    <div className="w-[160px] h-1.5 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full bg-accent transition-all duration-150"
                        style={{ width: `${Math.min(100, progressPct)}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="h-[14px]" />

            {cameraState === 'active' ? (
              <>
                <PrimaryButton disabled={busy} onClick={handleCapture}>
                  <ScanText size={20} strokeWidth={1.85} />
                  Распознать номер
                </PrimaryButton>
                <div className="h-[10px]" />
                <PrimaryButton
                  variant="alt"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={19} strokeWidth={1.85} />
                  Загрузить фото
                </PrimaryButton>
              </>
            ) : (
              <PrimaryButton
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={20} strokeWidth={1.85} />
                Снять или выбрать фото
              </PrimaryButton>
            )}

            <p className="text-[13px] leading-[1.45] text-muted px-1 pt-3">
              Работает прямо на телефоне: автоматически ловит штрихкоды и читает
              номер с этикетки. На iPhone также можно нажать на поле артикула и
              выбрать системное «Сканировать текст».
            </p>
          </div>
        )}
      </BottomSheetContent>
    </Sheet>
  );
}
