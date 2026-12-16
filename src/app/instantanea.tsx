import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Avatar, Button, Card, Empty, Field, Icon, IconButton, Loading, PressableScale, Reveal, Screen, SectionLabel, Text, showToast } from '@/components/ui';
import { SLOT_TINT } from '@/components/sparkles';
import { useCouple } from '@/data';
import { deleteSnap, listSnaps, markSeen, MAX_CAPTION, sendSnap, SNAP_HOURS, type SnapWithUrl } from '@/data/snaps';
import { confirmAsync } from '@/lib/confirm';
import { timeAgo } from '@/lib/continue-notes';
import { haptic } from '@/lib/haptics';
import { goBack } from '@/lib/nav';
import { supabase } from '@/lib/supabase';
import { useMinuteClock } from '@/lib/use-clock';
import { pinSnapWidget, refreshSnapWidget } from '@/widget/refresh';
import { useTheme } from '@/theme/theme-context';
import { onPhoto, radius, space } from '@/theme/tokens';

/** Instantánea: una foto rápida para la otra persona, que además se ve en el widget de su pantalla de inicio. */
export default function Instantanea() {
  const { color } = useTheme();
  const { names, nameOf } = useCouple();
  const now = useMinuteClock();
  const [data, setData] = useState<{ me: 'a' | 'b'; snaps: SnapWithUrl[] } | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);

  /** Cada cambio de este número vuelve a pedir las instantáneas */
  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    listSnaps().then(
      (result) => {
        if (!active) return;
        setData(result);
        setError('');
      },
      () => {
        if (!active) return;
        setError('No pudimos cargar las instantáneas ahora.');
        setData((d) => d ?? null);
      },
    );
    return () => {
      active = false;
    };
  }, [tick]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const channel = client.channel('snaps-screen').on('postgres_changes', { event: '*', schema: 'public', table: 'snaps' }, load).subscribe();
    return () => void client.removeChannel(channel);
  }, [load]);

  const take = async (camera: boolean) => {
    setError('');
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setError('Necesitamos permiso de la cámara. Podés activarlo en los ajustes del teléfono.');
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled && result.assets[0]) setPicked(result.assets[0].uri);
  };

  const send = async () => {
    if (!picked) return;
    setSending(true);
    setError('');
    try {
      await sendSnap({ uri: picked, caption });
      haptic.success();
      showToast(`Enviada. ${partnerName} la ve en su widget`);
      setPicked(null);
      setCaption('');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos enviarla.');
    } finally {
      setSending(false);
    }
  };

  const remove = async (snap: SnapWithUrl) => {
    if (await confirmAsync('Borrar instantánea', 'Se borra también para la otra persona.')) {
      try {
        await deleteSnap(snap);
        load();
        void refreshSnapWidget();
      } catch {
        showToast('No pudimos borrarla. Probá de nuevo.');
      }
    }
  };

  const seen = async (snap: SnapWithUrl) => {
    haptic.success();
    try {
      await markSeen(snap.id);
      load();
      void refreshSnapWidget();
    } catch {
      showToast('No pudimos marcarla. Probá de nuevo.');
    }
  };

  const me = data?.me;
  const partner = me === 'a' ? 'b' : 'a';
  const partnerName = me ? nameOf(partner) : names.partner;
  const fromPartner = data?.snaps.filter((s) => s.by === partner) ?? [];
  const mine = data?.snaps.filter((s) => s.by === me) ?? [];
  const latest = fromPartner[0];

  return (
    <Screen clearTabBar={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.lg, paddingBottom: space.md }}>
        <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/')} />
        {Platform.OS === 'android' ? (
          <IconButton
            icon="apps-outline"
            label="Agregar el widget a la pantalla de inicio"
            filled
            onPress={async () => {
              if (!(await pinSnapWidget())) showToast('Mantené apretada la pantalla de inicio y elegí Widgets > Luzalo');
            }}
          />
        ) : null}
      </View>

      <Reveal style={{ gap: space.xs }}>
        <Text variant="display">Instantánea</Text>
        <Text variant="label" tone="muted">
          Una foto rápida para {partnerName}. La ve una vez en su widget y dura {SNAP_HOURS} horas como máximo.
        </Text>
      </Reveal>

      {data === undefined ? (
        <Loading label="Cargando…" />
      ) : data === null ? (
        <Reveal index={1} style={{ paddingTop: space.xl }}>
          <Empty
            icon="camera-outline"
            title="Falta vincular la cuenta"
            text="Las instantáneas viajan por la nube: los dos tienen que haber iniciado sesión y estar emparejados."
          />
          <Button label="Ir a la cuenta" variant="secondary" onPress={() => goBack('/cuenta')} />
          {error ? (
            <Text variant="label" tone="danger">
              {error}
            </Text>
          ) : null}
        </Reveal>
      ) : (
        <View style={{ gap: space.lg, paddingTop: space.xl }}>
          <Reveal index={1}>
            <SectionLabel>{`De ${partnerName}`}</SectionLabel>
            {latest ? (
              <View style={{ gap: space.md }}>
                <View style={[styles.frame, { backgroundColor: color.surfaceMuted }]}>
                  <Image source={{ uri: latest.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
                  <View style={styles.cap}>
                    <Text variant="label" style={{ color: onPhoto.ink }}>
                      {latest.caption ? `${latest.caption} · ` : ''}
                      {timeAgo(latest.createdAt, now)}
                    </Text>
                  </View>
                </View>
                <Button variant="secondary" icon="eye-outline" label="Visto" onPress={() => void seen(latest)} />
              </View>
            ) : (
              <Card>
                <Text variant="label" tone="muted">
                  {partnerName} todavía no te mandó ninguna. Cuando lo haga, aparece acá y en tu widget.
                </Text>
              </Card>
            )}
          </Reveal>

          <Reveal index={2} style={{ gap: space.md }}>
            <SectionLabel>{`Mandale una a ${partnerName}`}</SectionLabel>
            {picked ? (
              <Animated.View entering={FadeIn} style={{ gap: space.md }}>
                <View style={[styles.frame, { backgroundColor: color.surfaceMuted }]}>
                  <Image source={{ uri: picked }} style={StyleSheet.absoluteFill} contentFit="cover" />
                </View>
                <Field label="Un mensaje corto (opcional)" value={caption} onChangeText={setCaption} placeholder="Te extraño" maxLength={MAX_CAPTION} />
                <Button label={`Enviar a ${partnerName}`} icon="paper-plane-outline" loading={sending} disabled={sending} onPress={send} />
                <Button variant="ghost" label="Elegir otra foto" disabled={sending} onPress={() => setPicked(null)} />
              </Animated.View>
            ) : (
              <View style={{ gap: space.sm }}>
                {Platform.OS !== 'web' ? <Button icon="camera-outline" label="Sacar una foto" onPress={() => void take(true)} /> : null}
                <Button variant="secondary" icon="images-outline" label="Elegir de la galería" onPress={() => void take(false)} />
              </View>
            )}
            {error ? (
              <Text variant="label" tone="danger" accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
          </Reveal>

          {mine.length > 0 ? (
            <Reveal index={3}>
              <SectionLabel>Todavía sin ver</SectionLabel>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {mine.map((s) => (
                  <PressableScale key={s.id} accessibilityRole="button" accessibilityLabel={`Instantánea ${timeAgo(s.createdAt, now)}. Tocá para borrar`} scaleTo={0.96} onPress={() => void remove(s)}>
                    <Image source={{ uri: s.url }} style={[styles.thumb, { backgroundColor: color.surfaceMuted }]} contentFit="cover" />
                    <Text variant="caption" tone="muted" style={{ paddingTop: 4 }}>
                      {timeAgo(s.createdAt, now)}
                    </Text>
                  </PressableScale>
                ))}
              </ScrollView>
            </Reveal>
          ) : null}

          {Platform.OS === 'android' ? (
            <Reveal index={4}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Avatar name={names.partner} tint={SLOT_TINT[partner]} size={32} />
                <Text variant="caption" tone="muted" style={{ flex: 1 }}>
                  Para ver sus fotos sin abrir la app, agregá el widget Luzalo a tu pantalla de inicio (el botón de arriba a la derecha).
                </Text>
                <Icon name="apps-outline" size={20} color={color.inkSubtle} />
              </Card>
            </Reveal>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 1, borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end' },
  cap: { padding: space.md, backgroundColor: onPhoto.scrim },
  thumb: { width: 96, height: 96, borderRadius: radius.md },
});
