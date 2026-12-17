import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { COMMITTEES, COMMITTEE_RANKS, pointsToNext, tierForPoints } from '../data';
import { useApp } from '../store';
import { colors, fonts } from '../theme';
import { Icon } from '../components/Icons';
import { roleLabel, roleLine } from '../view';
import { AppHeader, Avatar, Body, Button, Chip, EmptyState, Field, Screen, TierChip } from '../components/ui';
import { DeviceList } from '../auth/screens';
import { findUser, SectionLabel } from './common';

export function SearchBody({ viewer, users, onOpen }) {
  const [query, setQuery] = useState('');
  const text = query.trim().toLowerCase();
  const results = text
    ? users.filter((person) => {
        const hay = `${person.name} ${person.email} ${person.stream} ${person.department} ${person.designation} ${person.committee ? person.committee.name : ''}`.toLowerCase();
        return hay.includes(text);
      })
    : [];

  return (
    <View style={styles.wrap}>
      <Field icon="search" value={query} onChangeText={setQuery} placeholder="Name, stream, or department" autoCapitalize="none" />
      {!text ? (
        <EmptyState title="Search the college" body="Find a student, a faculty member, or the dean and open their profile." />
      ) : results.length === 0 ? (
        <EmptyState title="No one matches that name" body="Try a stream such as MCA, or a department." />
      ) : (
        results.map((person) => (
          <PersonLine key={person.id} person={person} self={person.id === viewer.id} onPress={() => onOpen(person.id)} />
        ))
      )}
    </View>
  );
}

export function ProfileBody({ person, self, onEdit, onSignOut }) {
  if (!person) return <EmptyState title="Profile unavailable" body="This account could not be opened." />;
  const student = person.role === 'student';
  const tier = student ? tierForPoints(person.points) : null;
  const left = student ? pointsToNext(person.points) : 0;
  const nextTier = tier === 'Silver' ? 'Gold' : 'Diamond';
  const contributions = person.contributions.map((item) => ({ id: item.id, title: item.event, detail: item.committee, pill: item.role }));
  const certificates = person.certificates.map((item) => ({ id: item.id, title: item.title, detail: `${item.issuer} · ${item.year}` }));
  const projects = person.projects.map((item) => ({ id: item.id, title: item.title, detail: item.detail }));
  const experience = person.experience.map((item) => ({ id: item.id, title: item.role, detail: `${item.org} · ${item.year}` }));

  return (
    <View style={styles.wrap}>
      <View style={[styles.hero, { backgroundColor: student ? colors.primary : colors.success }]}>
        <Avatar name={person.name} photo={person.photo} size={84} />
        <View style={styles.flex}>
          <Text style={styles.name}>{person.name}</Text>
          <Text style={styles.roleLine}>{roleLine(person)}</Text>
          <View style={styles.pills}>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>{roleLabel(person)}</Text>
            </View>
            {person.committee ? (
              <View style={[styles.rolePill, { backgroundColor: colors.surface }]}>
                <Text style={styles.rolePillText}>{person.committee.name} · {person.committee.rank}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      {student ? (
        <View style={styles.stats}>
          <Stat value={String(person.points)} label="POINTS" color={colors.yellow} />
          <Stat value={tier} label="TIER" color={colors.orange} />
          <Stat value={String(person.contributions.length)} label="EVENTS" color={colors.success} light />
        </View>
      ) : null}
      {student ? <Text style={styles.kicker}>{left ? `${left} points to ${nextTier}` : 'Highest tier reached'}</Text> : null}
      {self ? <Button label="Edit profile" variant="secondary" onPress={onEdit} /> : null}

      <Section icon="user" title="About">
        <Text style={styles.about}>{person.about || (self ? 'Add a short note from Edit profile.' : 'No note added yet.')}</Text>
      </Section>
      {student ? (
        <Section icon="award" title="Event contributions" hide={!self && !contributions.length}>
          <Rows rows={contributions} empty="Events you volunteer or lead at will be listed here." />
        </Section>
      ) : null}
      <Section icon="book" title="Certificates" hide={!self && !certificates.length}>
        <Rows rows={certificates} empty="Add certificates from Edit profile." />
      </Section>
      <Section icon="clipboard" title="Projects" hide={!self && !projects.length}>
        <Rows rows={projects} empty="Add projects from Edit profile." />
      </Section>
      <Section icon="briefcase" title="Experience" hide={!self && !experience.length}>
        <Rows rows={experience} empty="Add experience from Edit profile." />
      </Section>
      <Section icon="mail" title="Contact">
        <View style={styles.contactRow}>
          <Icon name="mail" size={16} color={colors.muted} />
          <Text style={styles.contactText}>{person.email}</Text>
        </View>
        {self && student && person.enrollment ? (
          <View style={styles.contactRow}>
            <Icon name="clipboard" size={16} color={colors.muted} />
            <Text style={styles.contactText}>Enrollment {person.enrollment}</Text>
          </View>
        ) : null}
        {student ? <Text style={styles.kicker}>Your phone number is hidden. A committee sees it only if you apply to its event.</Text> : null}
      </Section>
      {self && onSignOut ? <Button label="Sign out" variant="danger" onPress={onSignOut} /> : null}
    </View>
  );
}

function Stat({ value, label, color, light }) {
  const ink = light ? { color: '#FFFFFF' } : null;
  return (
    <View style={[styles.stat, { backgroundColor: color }]}>
      <Text style={[styles.statValue, ink]}>{value}</Text>
      <Text style={[styles.statLabel, ink]}>{label}</Text>
    </View>
  );
}

function Section({ title, children, hide }) {
  if (hide) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Rows({ rows, empty }) {
  if (!rows.length) return <Text style={styles.kicker}>{empty}</Text>;
  return rows.map((row) => (
    <View key={row.id} style={styles.record}>
      <View style={styles.flex}>
        <Text style={styles.itemTitle}>{row.title}</Text>
        {row.detail ? <Text style={styles.kicker}>{row.detail}</Text> : null}
      </View>
      {row.pill ? (
        <View style={styles.rolePill}>
          <Text style={styles.rolePillText}>{row.pill}</Text>
        </View>
      ) : null}
    </View>
  ));
}

export function ProfileScreen({ navigation, route }) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const person = findUser(app.users, route.params?.userId);
  const self = person?.id === app.currentUserId;
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader title="Profile" onBack={() => navigation.goBack()} showLogo />
      <Screen>
        <ProfileBody
          person={person}
          self={self}
          onEdit={() => navigation.navigate('EditProfile')}
        />
      </Screen>
    </View>
  );
}

export function EditProfileScreen({ navigation }) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const person = findUser(app.users, app.currentUserId);
  const [about, setAbout] = useState(person?.about || '');
  const [photo, setPhoto] = useState(person?.photo || null);
  const [committee, setCommittee] = useState(person?.committee || null);
  const [certificate, setCertificate] = useState({ title: '', issuer: '', year: '' });
  const [project, setProject] = useState({ title: '', detail: '' });
  const [experience, setExperience] = useState({ role: '', org: '', year: '' });
  const [message, setMessage] = useState('');

  if (!person) return null;

  const pick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]?.uri) setPhoto(result.assets[0].uri);
  };

  const saveAbout = () => {
    app.updateProfile(person.id, { about: about.trim(), photo, ...(person.role === 'student' ? { committee } : {}) });
    setMessage('Profile saved.');
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader title="Edit profile" onBack={() => navigation.goBack()} />
      <Screen>
        <View style={styles.identity}>
          <Avatar name={person.name} photo={photo} size={72} />
          <Button label={photo ? 'Change picture' : 'Add a picture'} variant="secondary" onPress={pick} />
        </View>
        <Field label="About" value={about} onChangeText={setAbout} placeholder="A short note about your college work" multiline />
        {person.role === 'student' ? (
          <View style={styles.tagBox}>
            <Text style={styles.itemTitle}>Committee tag · optional</Text>
            <Text style={styles.kicker}>Choose the committee you belong to. It shows on your profile as a committee member.</Text>
            <View style={styles.pills}>
              <Chip label="None" selected={!committee} accent={colors.primary} onPress={() => setCommittee(null)} />
              {COMMITTEES.map((name) => (
                <Chip key={name} label={name} selected={committee?.name === name} accent={colors.primary} onPress={() => setCommittee({ name, rank: committee?.rank || 'Member' })} />
              ))}
            </View>
            {committee ? (
              <View style={styles.pills}>
                {COMMITTEE_RANKS.map((rank) => (
                  <Chip key={rank} label={rank} selected={committee.rank === rank} accent={colors.primary} onPress={() => setCommittee({ ...committee, rank })} />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
        <Button label="Save profile" onPress={saveAbout} />
        {message ? <Body muted>{message}</Body> : null}
        <SectionLabel>Your devices</SectionLabel>
        <DeviceList />
        <SectionLabel>Add a certificate</SectionLabel>
        <Field label="Title" value={certificate.title} onChangeText={(title) => setCertificate((item) => ({ ...item, title }))} placeholder="Certificate name" />
        <Field label="Issuer" value={certificate.issuer} onChangeText={(issuer) => setCertificate((item) => ({ ...item, issuer }))} placeholder="Who issued it" />
        <Field label="Year" value={certificate.year} onChangeText={(year) => setCertificate((item) => ({ ...item, year }))} placeholder="2026" keyboardType="number-pad" />
        <Button
          label="Add certificate"
          variant="secondary"
          onPress={() => {
            if (!certificate.title.trim()) return;
            app.addProfileItem(person.id, 'certificates', {
              title: certificate.title.trim(),
              issuer: certificate.issuer.trim() || 'GNIMS',
              year: certificate.year.trim() || '2026',
            });
            setCertificate({ title: '', issuer: '', year: '' });
            setMessage('Certificate added.');
          }}
        />
        <SectionLabel>Add a project</SectionLabel>
        <Field label="Title" value={project.title} onChangeText={(title) => setProject((item) => ({ ...item, title }))} placeholder="Project name" />
        <Field label="Detail" value={project.detail} onChangeText={(detail) => setProject((item) => ({ ...item, detail }))} placeholder="What you did" multiline />
        <Button
          label="Add project"
          variant="secondary"
          onPress={() => {
            if (!project.title.trim()) return;
            app.addProfileItem(person.id, 'projects', { title: project.title.trim(), detail: project.detail.trim() });
            setProject({ title: '', detail: '' });
            setMessage('Project added.');
          }}
        />
        <SectionLabel>Add experience</SectionLabel>
        <Field label="Role" value={experience.role} onChangeText={(role) => setExperience((item) => ({ ...item, role }))} placeholder="Volunteer" />
        <Field label="Organisation" value={experience.org} onChangeText={(org) => setExperience((item) => ({ ...item, org }))} placeholder="College society" />
        <Field label="Year" value={experience.year} onChangeText={(year) => setExperience((item) => ({ ...item, year }))} placeholder="2025" />
        <Button
          label="Add experience"
          variant="secondary"
          onPress={() => {
            if (!experience.role.trim()) return;
            app.addProfileItem(person.id, 'experience', {
              role: experience.role.trim(),
              org: experience.org.trim() || 'GNIMS',
              year: experience.year.trim() || '2026',
            });
            setExperience({ role: '', org: '', year: '' });
            setMessage('Experience added.');
          }}
        />
      </Screen>
    </View>
  );
}

function PersonLine({ person, self, onPress }) {
  const tier = person.role === 'student' ? tierForPoints(person.points) : null;
  return (
    <Pressable onPress={onPress} style={styles.line} accessibilityRole="button">
      <Avatar name={person.name} photo={person.photo} />
      <View style={styles.flex}>
        <Text style={styles.itemTitle}>{self ? `${person.name} · You` : person.name}</Text>
        <Text style={styles.kicker}>{roleLine(person)}</Text>
      </View>
      {tier ? <TierChip tier={tier} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tagBox: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.yellow, borderWidth: 2, borderColor: colors.text },
  section: { gap: 10, paddingBottom: 14, borderBottomWidth: 2, borderColor: colors.text },
  root: { flex: 1, backgroundColor: colors.bg },
  wrap: { gap: 10 },
  flex: { flex: 1, gap: 4 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: fonts.serif, fontSize: 24, color: '#FFFFFF' },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  kicker: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, marginHorizontal: -20, marginTop: -20, borderBottomWidth: 2, borderColor: colors.text },
  roleLine: { fontFamily: fonts.body, fontSize: 13, color: '#FFFFFF' },
  rule: { width: 40, height: 2, backgroundColor: colors.accent },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rolePill: { alignSelf: 'flex-start', backgroundColor: colors.yellow, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  rolePillText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  outPill: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: colors.surface },
  outPillText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
    padding: 16,
    gap: 10,
  },
  stats: { flexDirection: 'row', marginHorizontal: -20, marginTop: -12, borderBottomWidth: 2, borderColor: colors.text },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRightWidth: 1, borderColor: colors.text },
  statValue: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  statLabel: { fontFamily: fonts.semibold, fontSize: 11, color: colors.text },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.border },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 20, color: colors.primary },
  about: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contactText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  line: { borderWidth: 2, borderColor: colors.text, borderRadius: 16, backgroundColor: colors.surface, padding: 14, gap: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  record: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: colors.text, borderRadius: 16, backgroundColor: colors.surface, padding: 14, paddingVertical: 10 },
});
