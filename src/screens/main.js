import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../store';
import { colors, fonts } from '../theme';
import { AppHeader, BellButton, Screen, TabBar } from '../components/ui';
import { findUser, tabsFor, waitingEvents } from './common';
import { CreateForm } from './create';
import { FeedBody } from './feed';
import { ProfileBody } from './people';
import { ApplicantsBody, ApplicationsBody, ApprovalsBody } from './work';
import { SearchBody } from './people';

const TITLES = {
  feed: 'CampusHub',
  applications: 'My applications',
  approvals: 'Approvals',
  search: 'Search',
  profile: 'Profile',
  create: 'New event',
  applicants: 'Applicants',
};

export function MainScreen({ navigation }) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const viewer = findUser(app.users, app.currentUserId);
  const tabs = tabsFor(viewer, app.events);
  const [tab, setTab] = useState(tabs[0]?.id || 'feed');

  useEffect(() => {
    if (!app.requestedTab) return;
    if (tabs.some((item) => item.id === app.requestedTab)) setTab(app.requestedTab);
    app.clearRequest();
  }, [app, app.requestedTab, tabs]);

  if (!viewer) return null;

  const unread = app.notifications.filter((item) => item.userId === viewer.id && !item.read).length;
  const showLogo = tab === 'feed' || tab === 'approvals';
  const pending = waitingEvents(viewer, app.events).length;
  const openEvent = (eventId) => navigation.navigate('Event', { eventId });

  let body = null;
  if (tab === 'feed') {
    body = (
      <FeedBody
        viewer={viewer}
        events={app.events}
        applications={app.applications}
        flash={app.flash}
        onDismissFlash={app.clearFlash}
        onOpen={openEvent}
      />
    );
  } else if (tab === 'applications') {
    body = (
      <ApplicationsBody
        viewer={viewer}
        events={app.events}
        applications={app.applications}
        flash={app.flash}
        onDismissFlash={app.clearFlash}
        onOpenEvent={openEvent}
      />
    );
  } else if (tab === 'approvals') {
    body = <ApprovalsBody viewer={viewer} events={app.events} users={app.users} onOpen={openEvent} onDecided={() => {}} />;
  } else if (tab === 'search') {
    body = <SearchBody viewer={viewer} users={app.users} onOpen={(userId) => navigation.navigate('Profile', { userId })} />;
  } else if (tab === 'profile') {
    body = (
      <ProfileBody
        person={viewer}
        self
        onEdit={() => navigation.navigate('EditProfile')}
        onSignOut={() => {
          app.logout();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        }}
      />
    );
  } else if (tab === 'create') {
    body = <CreateForm navigation={navigation} />;
  } else if (tab === 'applicants') {
    body = (
      <ApplicantsBody
        viewer={viewer}
        events={app.events}
        applications={app.applications}
        users={app.users}
        flash={app.flash}
        onDismissFlash={app.clearFlash}
        onOpen={(applicationId) => navigation.navigate('Applicant', { applicationId })}
      />
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }, tab === 'profile' && { backgroundColor: viewer.role === 'student' ? colors.primary : colors.success }]}>
      {tab === 'profile' ? (
        <StatusBar style="light" />
      ) : (
        <AppHeader
          title={TITLES[tab] || 'CampusHub'}
          showLogo={showLogo}
          right={
            tab === 'feed' ? (
              <BellButton count={unread} onPress={() => navigation.navigate('Notifications')} />
            ) : tab === 'approvals' && pending ? (
              <View style={styles.count}><Text style={styles.countText}>{pending}</Text></View>
            ) : null
          }
        />
      )}
      <Screen>{body}</Screen>
      <TabBar tabs={tabs} value={tab} onChange={setTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  countText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  count: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.text },
  root: { flex: 1, backgroundColor: colors.bg },
});
