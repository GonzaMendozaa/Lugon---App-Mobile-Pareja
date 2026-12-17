import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Share, View } from 'react-native';

import { ConfirmEmailSheet } from '@/components/confirm-email-sheet';
import { DatePickerField } from '@/components/date-time-fields';
import { Button, Card, Chip, Field, Heading, IconButton, Loading, Screen, showToast, Text } from '@/components/ui';
import { type AccountState, createSpace, joinSpace, loadAccount, newInvite, setMyName, signIn, signOut, signUp } from '@/data/account';
import { requestPhotoSync } from '@/data/photo-sync';
import { requestSharedSync } from '@/data/shared-sync';
import { syncNow } from '@/data/sync-now';
import { accountError } from '@/lib/account-errors';
import { parseCoupleForm } from '@/lib/couple-form';
import { maskTime, toDateInput, toTimeInput } from '@/lib/date';
import { PARTNER_PLACEHOLDER, parseName } from '@/lib/names';
import { goBack } from '@/lib/nav';
import { supabase } from '@/lib/supabase';
import { useStore } from '@/store/store';
import { space } from '@/theme/tokens';

/** Cuenta propia y emparejado con la pareja. */
export default function Cuenta() {
  const local = useStore((s) => s.couple);
  const [account, setAccount] = useState<AccountState | null>(null);
  /** Qué acción está en curso, para animar solo ese botón */
  const [pending, setPending] = useState<string | null>(null);
  const busy = pending !== null;
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  /** Email al que se mandó la confirmación; vacío = aviso cerrado */
  const [confirming, setConfirming] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  /** Si el dispositivo ya tenía una fecha cargada, se usa de entrada */
  const [startDate, setStartDate] = useState(() => (local ? toDateInput(new Date(local.startDate)) : ''));
  const [startTime, setStartTime] = useState(() => (local ? toTimeInput(new Date(local.startDate)) : ''));
  const [editingName, setEditingName] = useState(false);

  /** Sin sesión o sin espacio todavía no hay adónde volver. */
  const locked = !!supabase && (account?.status === 'signed-out' || !local);

  /** Deja el dispositivo con los nombres y la fecha del espacio compartido. */
  const apply = useCallback((next: AccountState) => {
    setAccount(next);
    if (next.status === 'no-space' || next.status === 'paired') {
      // Las cuentas anteriores no tienen nombre guardado: se parte del que figura en el espacio.
      const shown = next.status === 'paired' ? (next.space.me === 'a' ? next.space.couple.nameA : next.space.couple.nameB) : '';
      setFirst(next.name.first || shown);
      setLast(next.name.last);
    }
    if (next.status === 'paired') useStore.setState({ couple: next.space.couple, me: next.space.me });
  }, []);

  useEffect(() => {
    let alive = true;
    loadAccount()
      .then((next) => alive && apply(next))
      .catch((e) => alive && setMessage(accountError(e)));
    return () => {
      alive = false;
    };
  }, [apply]);

  /** Ejecuta una acción y vuelve a leer el estado de la cuenta. */
  const run = async (key: string, action: () => Promise<string | void>, done?: string) => {
    setPending(key);
    setMessage('');
    try {
      const note = await action();
      const next = await loadAccount();
      apply(next);
      requestPhotoSync();
      requestSharedSync();
      if (note) setMessage(note);
      if (done) showToast(done);
      // Recién ingresado (o emparejado): directo al inicio.
      if (next.status === 'paired' && (key === 'submit' || key === 'join')) router.replace('/');
    } catch (e) {
      setMessage(accountError(e));
    } finally {
      setPending(null);
    }
  };

  const submit = () => {
    if (!email.trim() || password.length < 6) {
      setMessage('Escribí tu email y una contraseña de al menos 6 caracteres.');
      return;
    }
    void run('submit', async () => {
      if (mode === 'in') return signIn(email, password);
      const name = parseName(first, last);
      if ('error' in name) return name.error;
      const { needsConfirmation } = await signUp(email, password, name);
      if (needsConfirmation) setConfirming(email.trim());
    });
  };

  /** Crea el espacio con tu nombre; el de tu pareja se completa cuando se une. */
  const create = () => {
    const name = parseName(first, last);
    if ('error' in name) return setMessage(name.error);
    const result = parseCoupleForm({ nameA: name.first, nameB: PARTNER_PLACEHOLDER, date: startDate, time: startTime });
    if ('error' in result) return setMessage(result.error);
    void run('create', async () => {
      await createSpace(result.couple, 'a');
      await setMyName(name);
    }, 'Espacio creado');
  };

  const join = () => {
    const name = parseName(first, last);
    if ('error' in name) return setMessage(name.error);
    void run('join', async () => {
      await joinSpace(code);
      await setMyName(name);
    }, '¡Ya están juntos!');
  };

  const saveName = () => {
    const name = parseName(first, last);
    if ('error' in name) return setMessage(name.error);
    void run('name', async () => {
      await setMyName(name);
      setEditingName(false);
    }, 'Nombre guardado');
  };

  const nameFields = (
    <>
      <Field label="Tu nombre" value={first} onChangeText={setFirst} autoCapitalize="words" autoComplete="given-name" maxLength={40} />
      <Field label="Tu apellido" value={last} onChangeText={setLast} autoCapitalize="words" autoComplete="family-name" maxLength={40} />
    </>
  );

  const joinCard = (title: string) => (
    <Card style={{ gap: space.md }}>
      <Text variant="heading">{title}</Text>
      <Field label="Código de invitación" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={10} />
      <Button variant="secondary" label="Unirme" loading={pending === 'join'} disabled={busy || code.trim().length < 10} onPress={join} />
    </Card>
  );

  return (
    <Screen clearTabBar={false}>
      <View style={{ alignItems: 'flex-start', paddingTop: space.lg }}>
        {locked ? null : <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/')} />}
      </View>
      {locked ? (
        <Heading title="Luzalo" subtitle="Su rincón privado. Ingresá para entrar." />
      ) : (
        <Heading title="Cuenta" subtitle="Para compartir su espacio entre los dos" />
      )}

      <View style={{ gap: space.md }}>
        {account === null ? (
          message ? null : <Loading label="Cargando tu cuenta…" />
        ) : account.status === 'off' ? (
          <Card>
            <Text variant="body">Las cuentas todavía no están configuradas en esta versión. Todo se guarda en este dispositivo.</Text>
          </Card>
        ) : account.status === 'signed-out' ? (
          <>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Chip label="Ingresar" active={mode === 'in'} onPress={() => setMode('in')} />
              <Chip label="Crear cuenta" active={mode === 'up'} onPress={() => setMode('up')} />
            </View>
            {mode === 'up' ? nameFields : null}
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
            />
            <Field
              label="Contraseña"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              onSubmitEditing={submit}
            />
            <Button label={mode === 'in' ? 'Ingresar' : 'Crear cuenta'} loading={pending === 'submit'} disabled={busy} onPress={submit} />
          </>
        ) : account.status === 'no-space' ? (
          <>
            <Text variant="label" tone="muted">
              Entraste como {account.email}
            </Text>
            <Text variant="label" tone="muted">
              Uno de los dos crea el espacio y le pasa el código al otro.
            </Text>
            {account.name.first ? null : <Card style={{ gap: space.md }}>{nameFields}</Card>}
            <Card style={{ gap: space.md }}>
              <Text variant="heading">Crear su espacio</Text>
              <DatePickerField
                label="Día en que empezaron"
                value={startDate}
                onChange={setStartDate}
                disableFuture
              />
              <Field label="Hora (opcional)" value={startTime} onChangeText={(t) => setStartTime(maskTime(t))} placeholder="HH:MM" keyboardType="number-pad" maxLength={5} />
              <Button label="Crear y generar código" icon="heart-outline" loading={pending === 'create'} disabled={busy} onPress={create} />
            </Card>
            {joinCard('Tengo un código')}
            <Button variant="ghost" label="Cerrar sesión" loading={pending === 'out'} disabled={busy} onPress={() => run('out', signOut)} />
          </>
        ) : (
          <>
            <Card>
              <Text variant="heading">
                {account.space.couple.nameA} y {account.space.couple.nameB}
              </Text>
              <Text variant="label" tone="muted">
                Entraste como {account.email}
              </Text>
              <Text variant="label" tone="muted">
                {account.space.partnerJoined ? 'Ya están emparejados.' : 'Falta que se sume tu pareja.'}
              </Text>
            </Card>

            <Button
              variant="secondary"
              icon="sync-outline"
              label="Sincronizar ahora"
              loading={pending === 'sync'}
              disabled={busy}
              onPress={async () => {
                setPending('sync');
                showToast(await syncNow());
                setPending(null);
              }}
            />

            {editingName ? (
              <Card style={{ gap: space.md }}>
                {nameFields}
                <Button label="Guardar mi nombre" loading={pending === 'name'} disabled={busy} onPress={saveName} />
              </Card>
            ) : (
              <Button variant="ghost" icon="create-outline" label="Cambiar mi nombre" onPress={() => setEditingName(true)} />
            )}

            {!account.space.partnerJoined ? (
              <Card style={{ gap: space.md }}>
                {account.space.inviteCode ? (
                  <>
                    <Text variant="label" tone="muted">
                      Pasale este código. Sirve una vez y vence en 7 días.
                    </Text>
                    <Text variant="title" selectable>
                      {account.space.inviteCode}
                    </Text>
                    <Button
                      variant="secondary"
                      icon="share-outline"
                      label="Compartir código"
                      onPress={() =>
                        void Share.share({ message: `Mi código de Luzalo: ${account.space.inviteCode}` }).catch(() =>
                          setMessage('Copiá el código y mandalo por donde quieras.'),
                        )
                      }
                    />
                    <Button variant="ghost" label="Ya se sumó" loading={pending === 'check'} disabled={busy} onPress={() => run('check', async () => {})} />
                  </>
                ) : (
                  <Button label="Generar código nuevo" loading={pending === 'code'} disabled={busy} onPress={() => run('code', newInvite)} />
                )}
              </Card>
            ) : null}

            {!account.space.partnerJoined ? joinCard('¿Tu pareja ya creó el espacio?') : null}

            <Text variant="caption" tone="muted">
              Por ahora las fotos, notas y citas siguen guardadas en cada dispositivo. Compartirlas es el próximo paso.
            </Text>
            <Button variant="ghost" label="Cerrar sesión" loading={pending === 'out'} disabled={busy} onPress={() => run('out', signOut)} />
          </>
        )}

        {message ? (
          <Text variant="label" tone="danger" accessibilityRole="alert">
            {message}
          </Text>
        ) : null}
      </View>
      <ConfirmEmailSheet
        email={confirming}
        visible={!!confirming}
        onClose={() => {
          setConfirming('');
          setMode('in');
        }}
      />
    </Screen>
  );
}
