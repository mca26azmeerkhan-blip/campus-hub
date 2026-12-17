import { createContext, useContext, useMemo, useReducer, useRef } from 'react';
import {
  COLLEGE_DOMAIN,
  COLLEGE_EMAIL,
  createSeed,
  eventStatus,
  formatDay,
  nextId,
  slotsOpen,
  tierForPoints,
} from './data';
import { supabase } from './auth/client';
import { applyBlockReason, isReviewer } from './view';

const AppContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'PATCH':
      return { ...state, ...action.patch };
    case 'ADD_NOTES':
      return { ...state, notifications: [...action.notes, ...state.notifications] };
    default:
      return state;
  }
}

function personName(users, id) {
  return users.find((user) => user.id === id)?.name || 'A faculty member';
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, createSeed);
  const stateRef = useRef(state);
  stateRef.current = state;

  const api = useMemo(() => {
    const patch = (partial) => dispatch({ type: 'PATCH', patch: partial });
    const get = () => stateRef.current;

    const note = (userId, kind, title, body) => ({
      id: nextId('n'),
      userId,
      kind,
      title,
      body,
      time: 'Just now',
      read: false,
    });
    const addNotes = (notes) => dispatch({ type: 'ADD_NOTES', notes });

    return {
      lookupEmail(email) {
        const value = email.trim().toLowerCase();
        if (!COLLEGE_EMAIL.test(value)) {
          return { ok: false, error: `Use your college email ending in ${COLLEGE_DOMAIN}.` };
        }
        const user = get().users.find((item) => item.email.toLowerCase() === value);
        if (!user) {
          return { ok: false, error: 'This email is not in the college records. Check it or ask the office.' };
        }
        return { ok: true, userId: user.id };
      },
      // Call only after Supabase has signed in and the device is verified.
      enter(email, extra = {}) {
        const value = email.trim().toLowerCase();
        const current = get();
        const user = current.users.find((item) => item.email.toLowerCase() === value);
        if (!user) return;
        patch({
          users: current.users.map((item) =>
            item.id === user.id ? { ...item, about: extra.about?.trim() || item.about, photo: extra.photo || item.photo } : item
          ),
          currentUserId: user.id,
          flash: null,
        });
      },
      logout() {
        supabase.auth.signOut({ scope: 'local' });
        patch({ currentUserId: null, requestedTab: null, flash: null });
      },
      updateProfile(userId, changes) {
        const current = get();
        patch({
          users: current.users.map((user) => (user.id === userId ? { ...user, ...changes } : user)),
        });
      },
      addProfileItem(userId, key, item) {
        const current = get();
        patch({
          users: current.users.map((user) =>
            user.id === userId ? { ...user, [key]: [...user[key], { ...item, id: nextId(key) }] } : user
          ),
        });
      },
      requestTab(tab) {
        patch({ requestedTab: tab });
      },
      clearRequest() {
        patch({ requestedTab: null });
      },
      clearFlash() {
        patch({ flash: null });
      },
      markNotificationsRead() {
        const current = get();
        const userId = current.currentUserId;
        if (!current.notifications.some((item) => item.userId === userId && !item.read)) return;
        patch({
          notifications: current.notifications.map((item) =>
            item.userId === userId ? { ...item, read: true } : item
          ),
        });
      },
      createEvent(draft) {
        const current = get();
        const owner = current.users.find((user) => user.id === current.currentUserId);
        const event = {
          id: nextId('e'),
          ownerId: owner.id,
          title: draft.title.trim(),
          type: draft.type,
          date: draft.date.trim(),
          venue: draft.venue.trim(),
          applyBy: draft.applyBy.trim(),
          points: Number(draft.points),
          committee: owner.committee?.name || 'Independent',
          needsDean: draft.needsDean !== false,
          team: (draft.team || '').trim(),
          reviewerIds: draft.reviewerIds || [],
          coordinatorId: draft.coordinatorId,
          coordinatorDecision: null,
          deanDecision: null,
          rejectReason: '',
          rejectedBy: '',
          positions: draft.positions.map((position) => ({
            ...position,
            id: nextId('p'),
            slots: Number(position.slots),
          })),
        };
        patch({ events: [event, ...current.events] });
        const coordinator = personName(current.users, draft.coordinatorId);
        const dean = current.users.find((user) => user.role === 'dean');
        const from = owner.committee?.name || owner.name;
        const notes = [note(draft.coordinatorId, 'tagged', 'You were tagged', `${from} tagged you as coordinator for ${event.title}.`)];
        if (event.needsDean && dean) notes.push(note(dean.id, 'tagged', 'Event waiting', `${event.title} was submitted by ${from} and is waiting for approval.`));
        (draft.reviewerIds || []).forEach((id) =>
          notes.push(note(id, 'tagged', 'You were tagged', `${from} tagged you on ${event.title}. You can review volunteer proof photos for it.`))
        );
        addNotes(notes);
        return { ok: true, eventId: event.id, coordinator };
      },
      resubmitEvent(eventId, draft) {
        const current = get();
        const owner = current.users.find((user) => user.id === current.currentUserId);
        const events = current.events.map((event) =>
          event.id === eventId
            ? {
                ...event,
                title: draft.title.trim(),
                type: draft.type,
                date: draft.date.trim(),
                venue: draft.venue.trim(),
                applyBy: draft.applyBy.trim(),
                points: Number(draft.points),
                coordinatorId: draft.coordinatorId,
                needsDean: draft.needsDean !== false,
                team: (draft.team || '').trim(),
                reviewerIds: draft.reviewerIds || [],
                committee: owner.committee?.name || 'Independent',
                coordinatorDecision: null,
                deanDecision: null,
                rejectReason: '',
                rejectedBy: '',
                positions: draft.positions.map((position) => ({
                  ...position,
                  id: position.id || nextId('p'),
                  slots: Number(position.slots),
                })),
              }
            : event
        );
        patch({ events });
        const notes = [
          note(draft.coordinatorId, 'tagged', 'You were tagged', `${owner.committee?.name || owner.name} resubmitted ${draft.title.trim()} for approval.`),
        ];
        const dean = current.users.find((user) => user.role === 'dean');
        if (draft.needsDean !== false && dean) {
          notes.push(note(dean.id, 'tagged', 'Event waiting', `${draft.title.trim()} was resubmitted and is waiting for approval.`));
        }
        addNotes(notes);
        return { ok: true, eventId };
      },
      decideEvent(eventId, decision, reason) {
        const current = get();
        const actor = current.users.find((user) => user.id === current.currentUserId);
        const event = current.events.find((item) => item.id === eventId);
        if (!event || !actor) return { ok: false, error: 'This event is no longer available.' };
        const isDean = actor.role === 'dean';
        const isCoordinator = event.coordinatorId === actor.id;
        if ((isDean && event.needsDean === false) || (!isDean && !isCoordinator)) {
          return { ok: false, error: 'You are not asked to decide this event.' };
        }
        if (decision === 'rejected' && !reason.trim()) {
          return { ok: false, error: 'Write a reason so the committee can fix the post.' };
        }
        const next = { ...event };
        if (isDean) {
          next.deanDecision = decision;
        } else {
          next.coordinatorDecision = decision;
        }
        if (decision === 'rejected') {
          next.rejectReason = reason.trim();
          next.rejectedBy = actor.id;
        }
        const events = current.events.map((item) => (item.id === eventId ? next : item));
        patch({ events });
        const status = eventStatus(next);
        if (status === 'Rejected') {
          addNotes([note(next.ownerId, 'rejected', 'Event sent back', `${actor.name} rejected ${next.title}. ${next.rejectReason}`)]);
        } else if (status === 'Live') {
          addNotes([note(next.ownerId, 'approved', 'Event approved', `${next.title} is live on the feed.`)]);
        } else if (decision === 'approved') {
          const waiting = isDean ? 'the coordinator' : 'the dean';
          addNotes([
            note(next.ownerId, 'approved', 'Approval recorded', `${actor.name} approved ${next.title}. It stays hidden until ${waiting} approves.`),
          ]);
        }
        return { ok: true };
      },
      apply(eventId, positionId, note) {
        const current = get();
        const user = current.users.find((item) => item.id === current.currentUserId);
        const event = current.events.find((item) => item.id === eventId);
        if (!user || user.role !== 'student') {
          return { ok: false, error: 'Only students can apply.' };
        }
        if (!event || eventStatus(event) !== 'Live') {
          return { ok: false, error: 'This event is not open for applications.' };
        }
        const blocked = applyBlockReason(user, event);
        if (blocked) return { ok: false, error: blocked };
        if (current.applications.some((item) => item.eventId === eventId && item.userId === user.id)) {
          return { ok: false, error: 'You have already applied to this event.' };
        }
        const position = event.positions.find((item) => item.id === positionId);
        if (!position || position.tier !== tierForPoints(user.points)) {
          return { ok: false, error: 'That position is not open to your tier.' };
        }
        if (slotsOpen(position, current.applications, eventId) < 1) {
          return { ok: false, error: 'That position is full.' };
        }
        const application = {
          id: nextId('a'),
          eventId,
          userId: user.id,
          positionId,
          note: note.trim(),
          status: 'Applied',
          appliedOn: formatDay(),
        };
        patch({
          applications: [application, ...current.applications],
          requestedTab: 'applications',
          flash: {
            tone: 'success',
            text: `Application sent to ${event.committee}.`,
          },
        });
        return { ok: true };
      },
      submitProof(applicationId, shot) {
        const current = get();
        const user = current.users.find((item) => item.id === current.currentUserId);
        const application = current.applications.find((item) => item.id === applicationId);
        if (!user || !application || application.userId !== user.id || application.status !== 'Accepted') {
          return { ok: false, error: 'Only an accepted volunteer can upload proof.' };
        }
        if (application.proof && application.proof.status !== 'Rejected') {
          return { ok: false, error: 'Proof was already sent for review.' };
        }
        const event = current.events.find((item) => item.id === application.eventId);
        const proof = { status: 'Submitted', photo: shot.photo, lat: shot.lat, lng: shot.lng, takenAt: shot.takenAt, reason: '' };
        patch({
          applications: current.applications.map((item) => (item.id === applicationId ? { ...item, proof } : item)),
          flash: { tone: 'success', text: 'Proof sent. You get the points after it is approved.' },
        });
        addNotes([note(event.ownerId, 'tagged', 'Proof to review', `${user.name} sent a photo proof for ${event.title}.`)]);
        return { ok: true };
      },
      reviewProof(applicationId, decision, reason = '') {
        const current = get();
        const actor = current.users.find((item) => item.id === current.currentUserId);
        const application = current.applications.find((item) => item.id === applicationId);
        const event = application ? current.events.find((item) => item.id === application.eventId) : null;
        if (!application || !event || !actor || !isReviewer(actor, event)) {
          return { ok: false, error: 'Only people tagged on this post can review proof.' };
        }
        if (!application.proof || application.proof.status !== 'Submitted') {
          return { ok: false, error: 'There is no proof waiting for review.' };
        }
        if (decision === 'Rejected' && !reason.trim()) return { ok: false, error: 'Write a reason so the student can retry.' };
        const status = decision === 'Approved' ? 'Approved' : 'Rejected';
        const applications = current.applications.map((item) =>
          item.id === applicationId ? { ...item, proof: { ...item.proof, status, reason: reason.trim() } } : item
        );
        if (status === 'Approved') {
          const position = event.positions.find((item) => item.id === application.positionId);
          const users = current.users.map((user) =>
            user.id === application.userId
              ? {
                  ...user,
                  points: user.points + event.points,
                  contributions: [
                    { id: nextId('k'), event: event.title, committee: event.committee, role: position?.role || 'Volunteer' },
                    ...user.contributions,
                  ],
                }
              : user
          );
          patch({ applications, users, flash: { tone: 'success', text: `Approved. +${event.points} pts added.` } });
          addNotes([note(application.userId, 'approved', 'Proof approved', `+${event.points} pts added for ${event.title}.`)]);
        } else {
          patch({ applications });
          addNotes([note(application.userId, 'rejected', 'Proof not accepted', `${event.title}: ${reason.trim()} You can upload a new photo.`)]);
        }
        return { ok: true };
      },
      decideApplication(applicationId, decision) {
        const current = get();
        const actor = current.users.find((item) => item.id === current.currentUserId);
        const application = current.applications.find((item) => item.id === applicationId);
        if (!application || application.status !== 'Applied') {
          return { ok: false, error: 'This application has already been decided.' };
        }
        const event = current.events.find((item) => item.id === application.eventId);
        if (!event || !actor || event.ownerId !== actor.id) {
          return { ok: false, error: 'Only the student who posted this event can decide it.' };
        }
        const position = event.positions.find((item) => item.id === application.positionId);
        if (decision === 'Accepted' && slotsOpen(position, current.applications, event.id) < 1) {
          return { ok: false, error: 'This position is full.' };
        }
        const applications = current.applications.map((item) =>
          item.id === applicationId ? { ...item, status: decision } : item
        );
        if (decision === 'Accepted') {
          addNotes([
            note(
              application.userId,
              'accepted',
              'Application accepted',
              `${event.committee} accepted you for ${event.title}. After the event, upload a photo proof to earn +${event.points} pts.`
            ),
          ]);
          patch({
            applications,
            flash: {
              tone: 'success',
              text: `${personName(current.users, application.userId)} accepted. Points are added once the proof photo is approved.`,
            },
          });
          return { ok: true };
        }
        addNotes([
          note(
            application.userId,
            'rejected',
            'Application not accepted',
            `${event.committee} did not accept your application for ${event.title}.`
          ),
        ]);
        patch({
          applications,
          flash: { tone: 'success', text: 'Application marked as rejected.' },
        });
        return { ok: true };
      },
    };
  }, []);

  const value = useMemo(() => ({ ...state, ...api }), [state, api]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
