import {
  AlertTriangle,
  CarFront,
  Download,
  Images,
  Layers,
  Package,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  BackBar,
  IconBox,
  InfoBanner,
  Panel,
  Pill,
  PrimaryButton,
  SectionCaption,
} from '@/components/common/Primitives';
import { useGarage } from '@/store/GarageContext';
import { getPhotoAssetCount } from '@/domain/selectors';

export function BackupScreen() {
  const { state, goBack } = useGarage();

  const photoCount = getPhotoAssetCount(state.data);

  return (
    <AppShell showBottomNav={false}>
      <BackBar label="Настройки" onBack={goBack} />

      <div className="flex items-center justify-between min-h-[55px] gap-2">
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-1.45px]">
          Копия гаража
        </h1>
        <Pill>Демонстрация</Pill>
      </div>

      <div className="h-[10px]" />

      <InfoBanner
        tone="hot"
        icon={<AlertTriangle size={20} strokeWidth={1.85} />}
      >
        Данные пока только на этом устройстве. Сохрани копию ещё в одном месте.
      </InfoBanner>

      <SectionCaption title="В архив войдут" />

      <Panel>
        <div className="sb-row">
          <IconBox>
            <CarFront size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Проекты
          </div>
          <div className="text-[16px] font-bold tabular-nums">
            {state.data.projects.length}
          </div>
        </div>

        <div className="sb-row">
          <IconBox>
            <Layers size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Позиции
          </div>
          <div className="text-[16px] font-bold tabular-nums">
            {state.data.parts.length}
          </div>
        </div>

        <div className="sb-row">
          <IconBox>
            <Images size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Все фотографии
          </div>
          <div className="text-[16px] font-bold tabular-nums">{photoCount}</div>
        </div>

        <div className="sb-row">
          <IconBox>
            <Package size={22} strokeWidth={1.85} />
          </IconBox>
          <div className="flex-1 text-[16px] font-bold tracking-[-0.4px]">
            Адреса и история
          </div>
          <div className="text-[14px] text-muted tabular-nums">
            {state.data.places.length} мест
          </div>
        </div>
      </Panel>

      <div className="h-[16px]" />

      <PrimaryButton disabled>
        <Download size={20} strokeWidth={1.85} />
        Создать архив
      </PrimaryButton>

      <div className="h-[10px]" />

      <PrimaryButton variant="alt" disabled>
        <Upload size={20} strokeWidth={1.85} />
        Восстановить из архива
      </PrimaryButton>

      <p className="text-[14px] leading-[1.45] text-muted px-[3px] pt-[13px]">
        Демонстрация целевого экрана М1: операции экспорта и восстановления
        ZIP-архива отключены в этапе М0.
      </p>
    </AppShell>
  );
}
