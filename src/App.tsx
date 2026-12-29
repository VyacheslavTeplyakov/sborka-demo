import { GarageProvider, useGarage } from '@/store/GarageContext';
import { GarageScreen } from '@/screens/GarageScreen';
import { UnassignedScreen } from '@/screens/UnassignedScreen';
import { ProjectScreen } from '@/screens/ProjectScreen';
import { CategoryNodeScreen } from '@/screens/CategoryNodeScreen';
import { SearchScreen } from '@/screens/SearchScreen';
import { PartDetailScreen } from '@/screens/PartDetailScreen';
import { StorageScreen } from '@/screens/StorageScreen';
import { PlaceScreen } from '@/screens/PlaceScreen';
import { ListsScreen } from '@/screens/ListsScreen';
import { NewPartScreen } from '@/screens/NewPartScreen';
import { BackupScreen } from '@/screens/BackupScreen';

function RouterView() {
  const { currentRoute } = useGarage();

  switch (currentRoute.kind) {
    case 'garage':
      return <GarageScreen />;
    case 'unassigned':
      return <UnassignedScreen />;
    case 'project':
      return <ProjectScreen projectId={currentRoute.projectId} />;
    case 'category':
      return (
        <CategoryNodeScreen
          projectId={currentRoute.projectId}
          categoryId={currentRoute.categoryId}
        />
      );
    case 'search':
      return <SearchScreen />;
    case 'part':
      return (
        <PartDetailScreen
          partId={currentRoute.partId}
          needId={currentRoute.needId}
          completedBannerTs={currentRoute.completedBannerTs}
        />
      );
    case 'storage':
      return <StorageScreen />;
    case 'place':
      return <PlaceScreen placeId={currentRoute.placeId} />;
    case 'lists':
      return (
        <ListsScreen
          projectId={currentRoute.projectId}
          subtab={currentRoute.subtab}
        />
      );
    case 'newPart':
      return <NewPartScreen prefill={currentRoute.prefill} />;
    case 'backup':
      return <BackupScreen />;
  }
}

export function App() {
  return (
    <GarageProvider>
      <RouterView />
    </GarageProvider>
  );
}
