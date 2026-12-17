import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useApp } from '../store';
import { colors } from '../theme';
import { Body, Button, Card, Field, Heading, Screen } from '../components/ui';
import { device, supabase } from './client';

export function VerifyScreen({ navigation, route }) {
  const { enter } = useApp();
  const { requestId, email } = route.params;
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [stopped, setStopped] = useState('');

  const finish = (status) => {
    if (status === 'approved') {
      enter(email);
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } else if (status === 'denied') setStopped('This sign-in was denied.');
    else if (status === 'expired') setStopped('This code has expired. Sign in again.');
  };

  useEffect(() => {
    if (stopped) return undefined;
    const timer = setInterval(async () => finish((await device('status', { requestId })).status), 3000);
    return () => clearInterval(timer);
  }, [stopped]);

  const submit = async () => {
    const result = await device('verify', { requestId, code: code.trim() });
    if (result.error) setError(result.error);
    else finish(result.status);
  };

  const cancel = async () => {
    await supabase.auth.signOut({ scope: 'local' });
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  return (
    <Screen>
      <Heading>Verify this device</Heading>
      <Body muted>Tap Approve on your other device, or enter the 6-digit code sent to {email}.</Body>
      {stopped ? (
        <Body>{stopped}</Body>
      ) : (
        <>
          <Field label="Verification code" value={code} onChangeText={(value) => { setCode(value); setError(''); }} keyboardType="number-pad" placeholder="123456" error={error} />
          <Button label="Verify" onPress={submit} disabled={code.trim().length !== 6} />
        </>
      )}
      <Button label="Back to sign in" variant="secondary" onPress={cancel} />
    </Screen>
  );
}

// Watches for sign-in attempts while you are signed in.
export function LoginApproval({ onRevoked }) {
  const { currentUserId } = useApp();
  const [request, setRequest] = useState(null);

  useEffect(() => {
    if (!currentUserId) return undefined;
    const look = async () => {
      const result = await device('pending');
      if (result.trusted === false) onRevoked();
      else if (!result.error) setRequest(result.request);
    };
    look();
    const timer = setInterval(look, 5000);
    return () => clearInterval(timer);
  }, [currentUserId]);

  const answer = async (approve) => {
    const result = await device('respond', { requestId: request.id, approve });
    if (!result.error) setRequest(null);
  };

  return (
    <Modal visible={Boolean(currentUserId && request)} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Card style={styles.sheet}>
          <Heading size={22}>Is someone you know signing in?</Heading>
          <Body>{request?.device_name} entered your password. Approving lets that device open your account.</Body>
          <Button label="Approve" variant="success" onPress={() => answer(true)} />
          <Button label="This isn't me" variant="danger" onPress={() => answer(false)} />
          <Body muted>If it was not you, deny it, then sign out and use "Forgot password" to set a new one.</Body>
        </Card>
      </View>
    </Modal>
  );
}

export function DeviceList() {
  const [data, setData] = useState({ devices: [], current: '' });
  const load = async () => {
    const result = await device('list');
    if (result.devices) setData(result);
  };
  useEffect(() => { load(); }, []);

  return data.devices.map((item) => (
    <Card key={item.device_id} style={{ backgroundColor: colors.surface }}>
      <Body>{item.name}{item.device_id === data.current ? ' (this device)' : ''}</Body>
      {item.device_id !== data.current ? (
        <Button label="Remove" variant="danger" onPress={async () => { await device('remove', { target: item.device_id }); load(); }} />
      ) : null}
    </Card>
  ));
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(28,15,12,0.6)' },
  sheet: { gap: 12 },
});
