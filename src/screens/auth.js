import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { DEFAULT_IDS } from '../data';
import { useApp } from '../store';
import { checkDevice, supabase } from '../auth/client';
import { roleLabel } from '../view';
import { colors, fonts } from '../theme';
import { Avatar, Body, Button, Field, Heading, Logo, Screen, Stripes, TextLink } from '../components/ui';

// Sends a signed-in person on to the app, or to device verification.
async function proceed(navigation, app, email, extra) {
  const result = await checkDevice();
  if (result.error) return result.error;
  if (result.trusted) {
    app.enter(email, extra);
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  } else {
    navigation.reset({ index: 0, routes: [{ name: 'Verify', params: { requestId: result.requestId, email } }] });
  }
  return '';
}

export function SplashScreen({ navigation }) {
  const app = useApp();
  useEffect(() => {
    const timer = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      const email = data.session?.user?.email;
      if (!email || (await proceed(navigation, app, email))) navigation.replace('Login');
    }, 1400);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.splash}>
      <View style={styles.splashBody}>
        <View style={styles.tile}>
          <Logo height={76} align="center" />
        </View>
        <Text style={styles.wordmark}>CampusHub</Text>
        <Text style={styles.tagline}>Events, volunteering and your college record, in one place.</Text>
      </View>
      <Stripes height={44} />
    </View>
  );
}

function roleSentence(user) {
  if (user.role === 'dean') return 'Dean of GNIMS';
  if (user.role === 'faculty') return `${user.designation} · ${user.department}`;
  const base = `${user.stream} · ${user.year} year`;
  return user.committee ? `${user.committee.name} · ${user.committee.rank}` : base;
}

function RoleCard({ user }) {
  return (
    <View style={styles.roleCard}>
      <Avatar name={user.name} photo={user.photo} size={56} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.roleName}>{user.name}</Text>
        <Text style={styles.roleKind}>{roleLabel(user)}</Text>
        <Text style={styles.roleNote}>{roleSentence(user)}</Text>
      </View>
    </View>
  );
}

export function LoginScreen({ navigation }) {
  const app = useApp();
  const { lookupEmail, users } = app;
  const [email, setEmail] = useState('');
  const [found, setFound] = useState(null);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const person = found ? users.find((user) => user.id === found.userId) : null;

  const check = (value = email) => {
    const result = lookupEmail(value);
    if (!result.ok) {
      setError(result.error);
      setFound(null);
      return;
    }
    setError('');
    setFound(result);
  };

  const submit = async () => {
    const address = email.trim().toLowerCase();
    const { error: failed } = await supabase.auth.signInWithPassword({ email: address, password });
    if (failed) {
      setError('The email and password do not match.');
      return;
    }
    const problem = await proceed(navigation, app, address);
    if (problem) setError(problem);
  };

  return (
    <Screen footerBare={<Stripes />}>
      <View style={styles.brand}>
        <Logo height={32} />
        <Text style={styles.brandName}>CampusHub</Text>
      </View>
      <Heading>Sign in</Heading>
      <Body muted>Use the email the college gave you. It ends in @gnims.com.</Body>
      <Field
        label="College email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setFound(null);
          setPassword('');
          setError('');
        }}
        placeholder="name@gnims.com"
        autoCapitalize="none"
        keyboardType="email-address"
        error={found ? '' : error}
      />
      {person ? (
        <>
          <RoleCard user={person} />
          <Field
            label="Password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setError('');
            }}
            placeholder="Your password"
            secure
            revealed={show}
            onToggleSecure={() => setShow((value) => !value)}
            autoCapitalize="none"
            error={error}
          />
          <Button label="Sign in" onPress={submit} />
          <TextLink label="First time, or forgot password?" onPress={() => navigation.navigate('CreatePassword', { email: email.trim().toLowerCase() })} />
        </>
      ) : (
        <Button label="Continue" onPress={() => check()} />
      )}
      <View style={styles.preview}>
        <Text style={styles.previewTitle}>Default college ids</Text>
        <Body muted>Tap one to fill it in. The college has already assigned each a role.</Body>
        {DEFAULT_IDS.map((id) => (
          <Pressable
            key={id}
            style={styles.previewRow}
            onPress={() => {
              setEmail(id);
              setPassword('');
              check(id);
            }}
          >
            <Text style={styles.previewName}>{id}</Text>
            <Text style={styles.previewGo}>Use</Text>
          </Pressable>
        ))}
      </View>
      <TextLink label="Brand guide" onPress={() => navigation.navigate('Guide')} />
    </Screen>
  );
}

export function CreatePasswordScreen({ navigation, route }) {
  const app = useApp();
  const { lookupEmail, users } = app;
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const email = route.params?.email || '';
  const lookup = lookupEmail(email);
  const person = lookup.ok ? users.find((user) => user.id === lookup.userId) : null;
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [about, setAbout] = useState('');
  const [photo, setPhoto] = useState(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]?.uri) setPhoto(result.assets[0].uri);
  };

  const finish = async () => {
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Those passwords do not match.');
      return;
    }
    // A code works once, so don't verify it again if the password step fails.
    if (!verified) {
      const { error: wrong } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
      if (wrong) {
        setError('That code is wrong or has expired.');
        return;
      }
      setVerified(true);
    }
    const { error: failed } = await supabase.auth.updateUser({ password });
    if (failed && failed.code !== 'same_password') {
      setError(failed.message);
      return;
    }
    const problem = await proceed(navigation, app, email, { about, photo });
    if (problem) setError(problem);
  };

  const sendCode = async () => {
    const { error: failed } = await supabase.auth.signInWithOtp({ email });
    if (failed) setError(failed.message);
    else {
      setError('');
      setSent(true);
    }
  };

  if (!person) {
    return (
      <Screen>
        <Heading>Create your password</Heading>
        <Body muted>This email is not in the college records.</Body>
        <Button label="Back to sign in" onPress={() => navigation.goBack()} />
      </Screen>
    );
  }

  return (
    <Screen footerBare={<Stripes />}>
      <View style={styles.brand}>
        <Logo height={32} />
        <Text style={styles.brandName}>CampusHub</Text>
      </View>
      <Heading>Create your password</Heading>
      <Body muted>The college found this email. Choose a password for CampusHub.</Body>
      <RoleCard user={person} />
      <Text style={styles.choiceLabel}>{email}</Text>
      <Button label={sent ? 'Send the code again' : 'Email me a code'} variant="yellow" onPress={sendCode} />
      {sent ? <Field label="Code from your email" value={code} onChangeText={setCode} keyboardType="number-pad" placeholder="123456" /> : null}
      <Field
        label="New password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        secure
        revealed={show}
        onToggleSecure={() => setShow((value) => !value)}
        autoCapitalize="none"
      />
      <Field
        label="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Repeat the password"
        secure
        revealed={show}
        autoCapitalize="none"
        error={error}
      />
      <Text style={styles.choiceLabel}>Profile picture · optional</Text>
      <View style={styles.photoRow}>
        <Avatar name={person.name} photo={photo} size={64} />
        <Button label={photo ? 'Change picture' : 'Add a picture'} variant="secondary" onPress={pick} />
      </View>
      <Field label="About · optional" value={about} onChangeText={setAbout} placeholder="A short note about your college work" />
      <Button label="Create password and sign in" onPress={finish} disabled={!sent} />
      <TextLink label="Back" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandName: { fontFamily: fonts.serif, fontSize: 20, color: colors.text },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  tagline: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center' },
  tile: { padding: 20, borderRadius: 28, backgroundColor: colors.yellow, boxShadow: '5px 6px 0px #1C0F0C', borderWidth: 2, borderColor: colors.text },
  splashBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  splash: { flex: 1, backgroundColor: colors.bg },
  wordmark: { fontFamily: fonts.serif, fontSize: 38, color: colors.text },
  rule: { width: 48, height: 2, backgroundColor: colors.accent, marginTop: 8 },
  roleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: colors.yellow, boxShadow: '3px 4px 0px #1C0F0C', borderWidth: 2, borderColor: colors.text },
  roleName: { fontFamily: fonts.serif, fontSize: 18, color: colors.text },
  roleKind: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
  roleNote: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  loginLogo: { alignItems: 'center', marginBottom: 8 },
  note: { textAlign: 'center' },
  preview: { gap: 8, marginTop: 8, padding: 14, borderRadius: 18, backgroundColor: colors.yellow, boxShadow: '3px 4px 0px #1C0F0C', borderWidth: 2, borderColor: colors.text },
  previewTitle: { fontFamily: fonts.serif, fontSize: 18, color: colors.text },
  previewRow: { minHeight: 44, borderWidth: 2, borderColor: colors.text, borderRadius: 12, backgroundColor: colors.surface, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  previewName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  previewNote: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  previewGo: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  choiceLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  choiceTextOn: { color: '#FFFFFF' },
  inlineError: { fontFamily: fonts.medium, fontSize: 13, color: colors.error },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
