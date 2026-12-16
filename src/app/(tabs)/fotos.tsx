import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AddPhotoSheet } from '@/components/add-photo-sheet';
import { PhotoMosaic } from '@/components/photo-mosaic';
import { SyncStatus } from '@/components/sync-status';
import { Button, Empty, Heading, IconButton, Reveal, Screen } from '@/components/ui';
import { usePhotos } from '@/data';

export default function Fotos() {
  const { photos, add } = usePhotos();
  const { add: addParam } = useLocalSearchParams<{ add?: string }>();
  const [open, setOpen] = useState(false);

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
        <PhotoMosaic photos={photos} />
      )}

      <AddPhotoSheet visible={visible} onClose={close} onPicked={add} />
    </Screen>
  );
}
