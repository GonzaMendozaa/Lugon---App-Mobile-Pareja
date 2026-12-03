import { useCallback, useEffect, useState } from 'react';
import { Share, View } from 'react-native';

import { CoupleFields } from '@/components/couple-fields';
import { Button, Card, Chip, Field, Heading, IconButton, Screen, Text } from '@/components/ui';
import { type AccountState, createSpace, joinSpace, loadAccount, newInvite, signIn, signOut, signUp } from '@/data/account';
import { accountError } from '@/lib/account-errors';
import { emptyCoupleForm, parseCoupleForm } from '@/lib/couple-form';
import { goBack } from '@/lib/nav';
import { useStore } from '@/store/store';
import { space } from '@/theme/tokens';

/** Cuenta propia y emparejado con la pareja. */
export default function Cuenta() {
  const local = useStore((s) => s.couple);
  const [account, setAccount] = useState<AccountState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mySlot, setMySlot] = useState<'a' | 'b'>('a');
  const [form, setForm] = useState(emptyCoupleForm);

  /** Deja el dispositivo con los nombres y la fecha del espacio compartido. */
  const apply = useCallback((next: AccountState) => {
    setAccount(next);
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
  const run = async (action: () => Promise<string | void>) => {
    setBusy(true);
    setMessage('');
    try {
      const note = await action();
      apply(await loadAccount());
      if (note) setMessage(note);
    } catch (e) {
      setMessage(accountError(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (!email.trim() || password.length < 6) {
      setMessage('Escribí tu email y una contraseña de al menos 6 caracteres.');
      return;
    }
    void run(async () => {
      if (mode === 'in') return signIn(email, password);
      const { needsConfirmation } = await signUp(email, password);
      if (needsConfirmation) return 'Cuenta creada. Confirmá el correo que te enviamos y después ingresá.';
    });
  };

  /** Crea el espacio con los datos del dispositivo o, si no hay, con los del formulario. */
  const create = () => {
    if (local) return void run(() => createSpace(local, mySlot));
    const result = parseCoupleForm(form);
    if ('error' in result) return setMessage(result.error);
    // En el formulario "Tu nombre" va primero: quien lo completa es la persona 'a'.
    void run(() => createSpace(result.couple, 'a'));
  };

  const joinCard = (title: string) => (
    <Card style={{ gap: space.md }}>
      <Text variant="heading">{title}</Text>
      <Field label="Código de invitación" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={10} />
      <Button variant="secondary" label="Unirme" disabled={busy || code.trim().length < 10} onPress={() => run(() => joinSpace(code))} />
    </Card>
  );

  return (
    <Screen clearTabBar={false}>
      <View style={{ alignItems: 'flex-start', paddingTop: space.lg }}>
        <IconButton icon="arrow-back" label="Volver" filled onPress={() => goBack('/')} />
      </View>
      <Heading title="Cuenta" subtitle="Para compartir su espacio entre los dos" />

      <View style={{ gap: space.md }}>
        {account === null ? (
          <Text variant="label" tone="muted">
            {message ? '' : 'Cargando…'}
          </Text>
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
            <Button label={busy ? 'Un momento…' : mode === 'in' ? 'Ingresar' : 'Crear cuenta'} disabled={busy} onPress={submit} />
          </>
        ) : account.status === 'no-space' ? (
          <>
            <Text variant="label" tone="muted">
              Entraste como {account.email}
            </Text>
            <Text variant="label" tone="muted">
              Uno de los dos crea el espacio y le pasa el código al otro.
            </Text>
            <Card style={{ gap: space.md }}>
              <Text variant="heading">Crear su espacio</Text>
              {local ? (
                <>
                  <Text variant="label" tone="muted">
                    ¿Quién sos vos?
                  </Text>
                  <View style={{ flexDirection: 'row', gap: space.sm }}>
                    <Chip label={local.nameA} active={mySlot === 'a'} onPress={() => setMySlot('a')} />
                    <Chip label={local.nameB} active={mySlot === 'b'} onPress={() => setMySlot('b')} />
                  </View>
                </>
              ) : (
                <CoupleFields value={form} onChange={setForm} />
              )}
              <Button label="Crear y generar código" icon="heart-outline" disabled={busy} onPress={create} />
            </Card>
            {joinCard('Tengo un código')}
            <Button variant="ghost" label="Cerrar sesión" disabled={busy} onPress={() => run(signOut)} />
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
                    <Button variant="ghost" label="Ya se sumó" disabled={busy} onPress={() => run(async () => {})} />
                  </>
                ) : (
                  <Button label="Generar código nuevo" disabled={busy} onPress={() => run(newInvite)} />
                )}
              </Card>
            ) : null}

            {!account.space.partnerJoined ? joinCard('¿Tu pareja ya creó el espacio?') : null}

            <Text variant="caption" tone="muted">
              Por ahora las fotos, notas y citas siguen guardadas en cada dispositivo. Compartirlas es el próximo paso.
            </Text>
            <Button variant="ghost" label="Cerrar sesión" disabled={busy} onPress={() => run(signOut)} />
          </>
        )}

        {message ? (
          <Text variant="label" tone="danger" accessibilityRole="alert">
            {message}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
