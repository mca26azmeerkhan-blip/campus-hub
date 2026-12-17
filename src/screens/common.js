import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { eventStatus, tierForPoints } from '../data';
import { colors, fonts } from '../theme';
import { canApply, isReviewer, openForTier, positionSummary, roleLine, userById } from '../view';
import { Avatar, Body, Button, Card, Chip, Field, MetaRow, StatusBadge, TierChip } from '../components/ui';
import { Icon } from '../components/Icons';

export function tabsFor(user, events = []) {
  if (!user) return [];
  const reviewer = events.some((event) => eventStatus(event) === 'Live' && isReviewer(user, event));
  if (user.role === 'dean' || user.role === 'faculty') {
    const staff = [
      { id: 'approvals', label: 'Approvals', icon: 'clipboard' },
      { id: 'feed', label: 'Feed', icon: 'home' },
      { id: 'search', label: 'Search', icon: 'search' },
      { id: 'profile', label: 'Profile', icon: 'user' },
    ];
    if (reviewer) staff.splice(2, 0, { id: 'applicants', label: 'Proofs', icon: 'users' });
    return staff;
  }
  const tabs = [
    { id: 'feed', label: 'Feed', icon: 'home' },
    { id: 'applications', label: 'Applied', icon: 'clipboard' },
    { id: 'search', label: 'Search', icon: 'search' },
    { id: 'profile', label: 'Profile', icon: 'user' },
  ];
  const extra = [{ id: 'create', label: 'New', icon: 'plus' }];
  if (reviewer || events.some((event) => event.ownerId === user.id)) extra.push({ id: 'applicants', label: 'Applicants', icon: 'users' });
  tabs.splice(2, 0, ...extra);
  return tabs;
}

export function SectionLabel({ children }) {
  return <Text style={styles.section}>{children}</Text>;
}

const CARD_TONES = {
  'Tech Committee': [colors.primary, '#FFFFFF'],
  'Sports Committee': [colors.orange, colors.text],
  'Cultural Committee': [colors.yellow, colors.text],
  'Management Committee': [colors.success, '#FFFFFF'],
};

export function EventCard({ event, viewer, applications, onPress }) {
  const student = canApply(viewer, event);
  const tier = student ? tierForPoints(viewer.points) : null;
  const closed = student && !openForTier(event, tier, applications).length;
  const [bg, fg] = CARD_TONES[event.committee] || [colors.surface, colors.text];
  const date = String(event.date).match(/(\d{1,2})\s+([A-Za-z]{3})/);
  const ink = { color: fg };
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.eventCard, { backgroundColor: bg }]}>
      {date ? (
        <View style={[styles.dateBlock, { borderColor: fg }]}>
          <Text style={[styles.day, ink]}>{date[1].padStart(2, '0')}</Text>
          <Text style={[styles.month, ink]}>{date[2].toUpperCase()}</Text>
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text style={[styles.eventKicker, ink]}>{event.committee.toUpperCase()}</Text>
        <Text style={[styles.eventTitle, ink]}>{event.title}</Text>
        <Text style={[styles.eventMeta, ink]}>{date ? '' : `${event.date} · `}{event.venue} · {event.points} pts</Text>
        {closed ? <Text style={[styles.eventMeta, ink]}>No positions open for {tier}</Text> : null}
      </View>
    </Pressable>
  );
}

export function PersonRow({ person, onPress, extra }) {
  const tier = person.role === 'student' ? tierForPoints(person.points) : null;
  return (
    <Pressable onPress={onPress} style={styles.person} accessibilityRole="button">
      <Avatar name={person.name} photo={person.photo} />
      <View style={styles.flex}>
        <Text style={styles.personName}>{person.name}</Text>
        <Text style={styles.personNote}>{extra || roleLine(person)}</Text>
      </View>
      {tier ? <TierChip tier={tier} /> : null}
      <Icon name="chevronRight" size={18} color={colors.muted} />
    </Pressable>
  );
}

export function PositionBlock({ position, applications, eventId, muted, note }) {
  return (
    <View style={[styles.position, muted && styles.positionMuted]}>
      <View style={styles.rowBetween}>
        <Text style={styles.personName}>{position.name}</Text>
        <Chip label={position.tier} tone={position.tier} />
      </View>
      <Text style={styles.personNote}>
        {position.role} · {positionSummary(position, applications, eventId)}
      </Text>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

export function canDecide(user, event) {
  if (!user || !event || eventStatus(event) === 'Rejected') return false;
  if (user.role === 'dean') return event.needsDean !== false && !event.deanDecision;
  if (user.role === 'faculty') return event.coordinatorId === user.id && !event.coordinatorDecision;
  return false;
}

export function waitingEvents(user, events) {
  if (!user) return [];
  return events.filter((event) => canDecide(user, event));
}

export function ownerEvents(user, events) {
  if (!user) return [];
  return events.filter((event) => isReviewer(user, event));
}

export function ReasonSheet({ visible, title, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    if (!reason.trim()) {
      setError('Write a reason so the committee can fix the post.');
      return;
    }
    setReason('');
    setError('');
    onSubmit(reason.trim());
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.sheet}>
          <Text style={styles.cardTitle}>{title || 'Reject this event'}</Text>
          <Body muted>The committee receives this reason and can fix the post.</Body>
          <Field
            label="Reason"
            value={reason}
            onChangeText={(value) => {
              setReason(value);
              setError('');
            }}
            placeholder="What should the committee change?"
            multiline
            error={error}
          />
          <Button label="Send back" onPress={submit} />
          <Button
            label="Cancel"
            variant="ghost"
            onPress={() => {
              setReason('');
              setError('');
              onClose();
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

export function findUser(users, id) {
  return userById(users, id);
}

const styles = StyleSheet.create({
  eventMeta: { fontFamily: fonts.body, fontSize: 13, marginTop: 3 },
  eventTitle: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 23 },
  eventKicker: { fontFamily: fonts.semibold, fontSize: 11 },
  month: { fontFamily: fonts.semibold, fontSize: 12 },
  day: { fontFamily: fonts.serif, fontSize: 28 },
  dateBlock: { width: 58, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center', borderRightWidth: 1 },
  eventCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, boxShadow: '3px 4px 0px #1C0F0C', borderWidth: 2, borderColor: colors.text },
  flex: { flex: 1 },
  section: { fontFamily: fonts.serif, fontSize: 20, color: colors.primary, marginTop: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  kicker: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, flex: 1 },
  cardTitle: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26, color: colors.text },
  meta: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  person: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  personName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  personNote: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  position: { borderWidth: 2, borderColor: colors.text, borderRadius: 16, backgroundColor: colors.surface, padding: 14, gap: 8, gap: 2 },
  positionMuted: { opacity: 0.55 },
  note: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(26,26,26,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    gap: 12,
  },
});
