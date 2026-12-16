import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AddPhotoSheet } from '@/components/add-photo-sheet';
import { MemoriesStrip, MonthSections, PlaceCards } from '@/components/gallery-views';
import { PhotoMosaic } from '@/components/photo-mosaic';
import { SyncStatus } from '@/components/sync-status';
import { Button, Chip, Empty, Heading, IconButton, Reveal, Screen } from '@/components/ui';
import { useDates, usePhotos, useReviews } from '@/data';
import { groupByMonth, memoriesFor, placeGroups } from '@/lib/gallery';
import { space } from '@/theme/tokens';

type View_ = 'all' | 'months' | 'places';

export default function Fotos() {
  const { photos, add } = usePhotos();
  const { add: addParam } = useLocalSearchParams<{ add?: string }>();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View_>('all');
  const { dates } = useDates();
  const { reviews } = useReviews();
  const months = useMemo(() => groupByMonth(photos), [photos]);
  const places = useMemo(() => placeGroups(dates, photos, reviews), [dates, photos, reviews]);
  const memories = useMemo(() => memoriesFor(photos, new Date()), [photos]);

  // El menú "+" abre esta pantalla con ?add=1 para ir directo a elegir fotos.
  const visible = open || addParam === '1';
  const close = () => {
    setOpen(false);
    if (addParam) router.setParams({ add: undefined });
  };

  const subtitle =
    photos.length === 0 ? undefined : `${photos.length} ${photos.length === 1 ? 'momento' : 'momentos'}`;

  return (
    <Screen>
      <Heading
        title="Recuerdos"
        subtitle={subtitle}
        right={<IconButton icon="add" label="Agregar fotos" filled onPress={() => setOpen(true)} />}
      />

      <SyncStatus />

      {photos.length === 0 ? (
        <Reveal index={1}>
          <Empty
            icon="images-outline"
            art="photos"
            title="Su primer momento"
            text="Guarden las fotos que quieran recordar. Las ven los dos."
          />
          <Button label="Agregar fotos" icon="add" onPress={() => setOpen(true)} />
        </Reveal>
      ) : (
        <View style={{ gap: space.lg }}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Chip label="Todas" active={view === 'all'} onPress={() => setView('all')} />
            <Chip label="Por mes" active={view === 'months'} onPress={() => setView('months')} />
            <Chip label="Lugares" active={view === 'places'} onPress={() => setView('places')} />
          </View>
          {view === 'all' ? (
            <>
              <MemoriesStrip memories={memories} />
              <PhotoMosaic photos={photos} />
            </>
          ) : view === 'months' ? (
            <MonthSections groups={months} />
          ) : (
            <PlaceCards groups={places} />
          )}
        </View>
      )}

      <AddPhotoSheet visible={visible} onClose={close} onPicked={add} />
    </Screen>
  );
}
