import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { eventStatus, tierForPoints } from '../data';
import { useApp } from '../store';
import { colors, fonts } from '../theme';
import { AppHeader, Avatar, Banner, Body, Button, Card, EmptyState, FilterRow, MetaRow, Screen, StatusBadge, TierChip } from '../components/ui';
import { isReviewer } from '../view';
import { ReasonSheet, findUser, ownerEvents, waitingEvents } from './common';

async function takeProof() {
  const camera = await ImagePicker.requestCameraPermissionsAsync();
  if (!camera.granted) return { error: 'Allow camera access to take the proof photo.' };
  const place = await Location.requestForegroundPermissionsAsync();
  if (!place.granted) return { error: 'Allow location access so the photo can show where you were.' };
  let position;
  try {
    position = await Location.getCurrentPositionAsync({});
  } catch {
    return { error: 'Could not read your location. Turn on location and try again.' };
  }
  const shot = await ImagePicker.launchCameraAsync({ quality: 0.6 });
  if (shot.canceled || !shot.assets?.[0]?.uri) return { cancelled: true };
  return {
    photo: shot.assets[0].uri,
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    takenAt: new Date().toISOString(),
  };
}

function ProofBlock({ application, event, onSend, error }) {
  const proof = application.proof;
  if (application.status !== 'Accepted') return null;
  if (proof?.status === 'Approved') return <Text style={styles.points}>+{event.points} pts added</Text>;
  if (proof?.status === 'Submitted') return <Text style={styles.waiting}>Proof sent. Waiting for review.</Text>;
  return (
    <View style={styles.stack}>
      {proof?.status === 'Rejected' ? <Text style={styles.error}>Proof not accepted: {proof.reason}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.dashed} />
      <Text style={styles.kicker}>After the event, take a photo at the venue to earn {event.points} pts. Location and time are saved with it.</Text>
      <Button label={proof?.status === 'Rejected' ? 'Upload a new photo' : 'Upload geo-tagged photo'} variant="yellow" onPress={onSend} />
    </View>
  );
}

export function ApplicationsBody({ viewer, events, applications, flash, onDismissFlash, onOpenEvent }) {
  const app = useApp();
  const [filter, setFilter] = useState('All');
  const [proofError, setProofError] = useState({});
  const sendProof = async (applicationId) => {
    const shot = await takeProof();
    if (shot.cancelled) return;
    if (shot.error) {
      setProofError((current) => ({ ...current, [applicationId]: shot.error }));
      return;
    }
    setProofError((current) => ({ ...current, [applicationId]: '' }));
    app.submitProof(applicationId, shot);
  };
  const mine = applications
    .filter((item) => item.userId === viewer.id)
    .filter((item) => filter === 'All' || item.status === filter);

  return (
    <View style={styles.wrap}>
      {flash ? <Banner tone={flash.tone} text={flash.text} onClose={onDismissFlash} /> : null}
      <FilterRow options={['All', 'Applied', 'Accepted', 'Rejected']} value={filter} onChange={setFilter} />
      {mine.length === 0 ? (
        <EmptyState title="No applications here" body="When you apply to a live event, it is listed with its status." />
      ) : (
        mine.map((item) => {
          const event = events.find((entry) => entry.id === item.eventId);
          if (!event) return null;
          return (
            <Pressable key={item.id} onPress={() => onOpenEvent(event.id)} style={styles.block} accessibilityRole="button">
              <View style={styles.row}>
                <Text style={styles.kicker}>{event.committee}</Text>
                <StatusBadge status={item.proof?.status === 'Submitted' ? 'Proof sent' : item.status} />
              </View>
              <Text style={styles.title}>{event.title}</Text>
              <MetaRow icon="calendar">Applied {item.appliedOn}</MetaRow>
              <ProofBlock application={item} event={event} error={proofError[item.id]} onSend={() => sendProof(item.id)} />
            </Pressable>
          );
        })
      )}
    </View>
  );
}

export function ApprovalsBody({ viewer, events, users, onOpen, onDecided }) {
  const waiting = waitingEvents(viewer, events);
  const [rejectId, setRejectId] = useState(null);
  const [error, setError] = useState('');
  const { decideEvent } = useApp();

  if (waiting.length === 0) {
    return <EmptyState title="No events waiting" body="When a committee tags you, or a post reaches the dean, it appears here." />;
  }

  return (
    <View style={styles.wrap}>
      {error ? <Banner tone="error" text={error} onClose={() => setError('')} /> : null}
      {waiting.map((event) => {
        const owner = findUser(users, event.ownerId);
        return (
          <Card key={event.id}>
            <Text style={styles.kicker}>{event.committee}</Text>
            <Text style={styles.title}>{event.title}</Text>
            <Body muted>
              {event.type} · {event.points} points · {event.positions.length} positions
            </Body>
            <Body muted>{event.date} · {event.venue}</Body>
            {owner ? <Body muted>Posted by {owner.name}</Body> : null}
            <Button label="Read the post" variant="secondary" onPress={() => onOpen(event.id)} />
            <View style={styles.pair}>
              <Button
                label="Approve"
                variant="success"
                style={styles.flex}
                onPress={() => {
                  const result = decideEvent(event.id, 'approved', '');
                  if (!result.ok) setError(result.error);
                  else onDecided();
                }}
              />
              <Button label="Reject" variant="danger" style={styles.flex} onPress={() => setRejectId(event.id)} />
            </View>
          </Card>
        );
      })}
      <ReasonSheet
        visible={Boolean(rejectId)}
        onClose={() => setRejectId(null)}
        onSubmit={(reason) => {
          const result = decideEvent(rejectId, 'rejected', reason);
          if (!result.ok) setError(result.error);
          setRejectId(null);
          if (result.ok) onDecided();
        }}
      />
    </View>
  );
}

export function ApplicantsBody({ viewer, events, applications, users, flash, onDismissFlash, onOpen }) {
  const owned = ownerEvents(viewer, events).filter((event) => eventStatus(event) === 'Live');
  const rows = owned.flatMap((event) =>
    applications
      .filter((item) => item.eventId === event.id)
      .map((item) => ({ item, event, person: findUser(users, item.userId) }))
      .filter((row) => row.person)
  );

  return (
    <View style={styles.wrap}>
      {flash ? <Banner tone={flash.tone} text={flash.text} onClose={onDismissFlash} /> : null}
      {rows.length === 0 ? (
        <EmptyState title="No applicants yet" body="Students appear here after they apply to an event you posted." />
      ) : (
        rows.map(({ item, event, person }) => (
          <Pressable key={item.id} style={styles.person} onPress={() => onOpen(item.id)} accessibilityRole="button">
            <Avatar name={person.name} photo={person.photo} />
            <View style={styles.flex}>
              <Text style={styles.name}>{person.name}</Text>
              <Text style={styles.kicker}>
                {event.title} · {tierForPoints(person.points)}{item.proof?.status === 'Submitted' ? ' · Proof to review' : ''}
              </Text>
            </View>
            <StatusBadge status={item.status} />
          </Pressable>
        ))
      )}
    </View>
  );
}

export function ApplicantScreen({ navigation, route }) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const viewer = findUser(app.users, app.currentUserId);
  const application = app.applications.find((item) => item.id === route.params?.applicationId);
  const event = application ? app.events.find((item) => item.id === application.eventId) : null;
  const person = application ? findUser(app.users, application.userId) : null;
  const position = event?.positions.find((item) => item.id === application?.positionId);
  const [error, setError] = useState('');
  const [rejectingProof, setRejectingProof] = useState(false);

  if (!viewer || !application || !event || !person) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <AppHeader title="Applicant" onBack={() => navigation.goBack()} />
        <Screen>
          <Body>This application is no longer available.</Body>
        </Screen>
      </View>
    );
  }

  const committeeOwner = event.ownerId === viewer.id;
  const canReview = isReviewer(viewer, event);
  const showPhone = committeeOwner && person.role === 'student';

  const decide = (decision) => {
    const result = app.decideApplication(application.id, decision);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigation.goBack();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader title="Applicant" onBack={() => navigation.goBack()} />
      <Screen
        footer={
          committeeOwner && application.status === 'Applied' ? (
            <View style={styles.stack}>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button label="Accept" variant="success" onPress={() => decide('Accepted')} />
              <Button label="Reject" variant="danger" onPress={() => decide('Rejected')} />
            </View>
          ) : canReview && application.proof?.status === 'Submitted' && application.proof.photo ? (
            <View style={styles.stack}>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button
                label={`Approve and give ${event.points} pts`}
                variant="success"
                onPress={() => {
                  const result = app.reviewProof(application.id, 'Approved');
                  if (!result.ok) setError(result.error);
                }}
              />
              <Button label="Reject photo" variant="danger" onPress={() => setRejectingProof(true)} />
            </View>
          ) : null
        }
      >
        <View style={styles.identity}>
          <Avatar name={person.name} photo={person.photo} size={64} />
          <View style={styles.flex}>
            <Text style={styles.title}>{person.name}</Text>
            {person.role === 'student' ? <TierChip tier={tierForPoints(person.points)} /> : null}
          </View>
        </View>
        <StatusBadge status={application.status} />
        <Body muted>{event.title}</Body>
        {position ? (
          <Body>
            {position.name} · {position.tier}
          </Body>
        ) : null}
        {application.note ? <Card><Body>{application.note}</Body></Card> : <Body muted>No note was added.</Body>}
        {showPhone ? (
          <Card style={{ backgroundColor: colors.yellow }}>
            <Text style={styles.kicker}>Phone number</Text>
            <Text style={styles.name}>{person.phone}</Text>
            <Body muted>Visible only because this student applied to your event.</Body>
          </Card>
        ) : null}
        {application.status === 'Accepted' && !application.proof ? <Body muted>Waiting for the volunteer to upload a proof photo after the event.</Body> : null}
        {application.proof && application.proof.status !== 'Approved' && application.proof.photo ? (
          <Card>
            <Text style={styles.kicker}>Proof photo</Text>
            <Image source={{ uri: application.proof.photo }} style={styles.proofImage} />
            <Body muted>
              Taken {new Date(application.proof.takenAt).toLocaleString()} at {application.proof.lat.toFixed(5)}, {application.proof.lng.toFixed(5)}
            </Body>
            <Body muted>Venue: {event.venue}</Body>
            {application.proof.status === 'Rejected' ? <Text style={styles.error}>Rejected: {application.proof.reason}</Text> : null}
          </Card>
        ) : null}
        {application.proof?.status === 'Approved' ? <Text style={styles.points}>Proof approved. +{event.points} pts added to the profile.</Text> : null}
        <Button label="Open profile" variant="secondary" onPress={() => navigation.navigate('Profile', { userId: person.id })} />
      </Screen>
      <ReasonSheet
        visible={rejectingProof}
        title="Why is this photo not accepted?"
        onClose={() => setRejectingProof(false)}
        onSubmit={(reason) => {
          const result = app.reviewProof(application.id, 'Rejected', reason);
          setRejectingProof(false);
          if (!result.ok) setError(result.error);
        }}
      />
    </View>
  );
}

export function NotificationsScreen({ navigation }) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const notes = app.notifications.filter((item) => item.userId === app.currentUserId);

  useEffect(() => {
    app.markNotificationsRead();
  }, [app.markNotificationsRead]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader title="Notifications" onBack={() => navigation.goBack()} />
      <Screen>
        {notes.length === 0 ? (
          <EmptyState title="No notifications" body="Approvals, tags, and application results show up here." />
        ) : (
          notes.map((item) => (
            <View key={item.id} style={[styles.block, item.kind === 'rejected' && { backgroundColor: colors.errorBg }, !item.read && item.kind !== 'rejected' && { backgroundColor: colors.successBg }]}>
              <Text style={styles.name}>{item.title}</Text>
              <Body>{item.body}</Body>
              <Text style={styles.kicker}>{item.time}</Text>
            </View>
          ))
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  dashed: { borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.text },
  pair: { flexDirection: 'row', gap: 10 },
  root: { flex: 1, backgroundColor: colors.bg },
  wrap: { gap: 12 },
  flex: { flex: 1 },
  block: { borderWidth: 2, borderColor: colors.text, borderRadius: 16, backgroundColor: colors.surface, padding: 14, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  kicker: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, flex: 1 },
  title: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26, color: colors.text },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  points: { fontFamily: fonts.semibold, fontSize: 14, color: colors.success },
  person: { borderWidth: 2, borderColor: colors.text, borderRadius: 16, backgroundColor: colors.surface, padding: 14, gap: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stack: { gap: 8 },
  waiting: { fontFamily: fonts.semibold, fontSize: 14, color: colors.warning },
  proofImage: { width: '100%', height: 220, borderRadius: 12, backgroundColor: colors.peach, borderWidth: 2, borderColor: colors.text },
  error: { fontFamily: fonts.medium, fontSize: 13, color: colors.error },
});
