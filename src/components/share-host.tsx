import { router } from 'expo-router';
import { useIncomingShare } from 'expo-sharing';
import { useEffect, useRef } from 'react';

import { showToast } from '@/components/ui';
import { useSongs } from '@/data';
import { spotifyLink } from '@/lib/shared-link';
import { trackFromLink } from '@/lib/spotify-search';
import { useStore } from '@/store/store';

/**
 * Recibe lo que se comparte desde Spotify y lo agrega a Música.
 * Si todavía no se inició sesión, queda esperando hasta que se entre.
 */
export function ShareHost({ ready }: { ready: boolean }) {
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();
  const { add } = useSongs();
  const hasCouple = useStore((s) => s.couple !== null);
  const busy = useRef(false);

  useEffect(() => {
    if (!ready || !hasCouple || busy.current || sharedPayloads.length === 0) return;
    busy.current = true;
    const link = spotifyLink(sharedPayloads.map((p) => p.value ?? '').join(' '));
    clearSharedPayloads();

    const receive = async () => {
      if (!link) return showToast('Compartí una canción desde Spotify');
      try {
        const track = await trackFromLink(link);
        if (useStore.getState().songs.some((s) => s.url === track.url)) showToast(`“${track.title}” ya estaba en la lista`);
        else {
          add({ title: track.title, artist: track.artist, url: track.url, note: '', coverUri: track.cover || undefined });
          showToast(`Agregada: ${track.title}`);
        }
        router.navigate('/musica');
      } catch (e) {
        showToast((e as Error).message);
      }
    };
    void receive().finally(() => {
      busy.current = false;
    });
  }, [ready, hasCouple, sharedPayloads, clearSharedPayloads, add]);

  return null;
}
