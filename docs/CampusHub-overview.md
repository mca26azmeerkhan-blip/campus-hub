# CampusHub: what has been built so far

A plain-language description of the app as it stands. No IT background needed.

## What CampusHub is

CampusHub is a mobile app for GNIMS where students find college events, volunteer for them, and build a record of everything they have done outside the classroom. It is a mix of a notice board and a job-application site: events are posted, students apply, the people running the event pick volunteers, and every student ends up with a profile showing their work.

The college already tracks attendance and marks well. Sports, cultural and committee work sits in WhatsApp groups and paper sheets. CampusHub keeps it in one searchable place.

## Who uses it

The college decides which kind each person is. Nobody can pick their own role.

| Person | Who they are | What they can do |
| --- | --- | --- |
| Student | Any GNIMS student | Post events, apply, upload proof photos, build a profile |
| Committee student | A normal student with a committee tag on their profile | Everything a student can do, plus a visible committee label. Cannot apply to events run by their own committee |
| Faculty | A teacher | Approve or reject events they are tagged on as coordinator, and review proof photos for those events. Cannot apply |
| Dean | Head of the college | Approve or reject events sent to them, and review proof photos for those events. Cannot apply |

A committee student is not a separate kind of account. They log in like any other student.

## Signing in

Everyone uses the college email ending in @gnims.com. There is no sign-up form.

1. Open the app. A welcome screen with the college logo appears, then the sign-in page.
2. Type the college email and press Continue.
3. If the email does not end in @gnims.com, or the college has no record of it, the app says so and stops.
4. If the college knows the email, a card shows the person's name and role.
5. First time only: create a password (at least 8 characters, typed twice). A photo and a short note are optional.
6. Later visits: email, role card, password.
7. The Profile page has a Sign out button.

The sign-in page lists four sample emails for demonstrations. Remove them before launch.

## What each person sees

| Person | Bottom bar | Purpose |
| --- | --- | --- |
| Student | Feed, Applied, New event, Search, Profile | Feed: live events. Applied: own applications and results. New event: post an event |
| Student who posted or is tagged on an event | Plus Applicants | Applicants and proof photos waiting to be checked |
| Faculty | Approvals, Feed, Search, Profile | Approvals: events waiting for a decision |
| Faculty or dean tagged on a live event | Plus Proofs | Proof photos waiting to be checked |
| Dean | Approvals, Feed, Search, Profile (plus Proofs) | Events sent to the dean wait in Approvals |

## Posting an event

Any student can post. A post cannot be sent without a faculty coordinator.

| Field | What to enter | Required |
| --- | --- | --- |
| Title | Name of the event | Yes |
| Type | Volunteer or Participate | Yes |
| Date and venue | When and where | Yes |
| Apply by | Last date to apply | Yes |
| Points per accepted student | Points earned once the proof photo is approved | Yes |
| Who is doing what | Free text written by the poster, shown to everyone. The app does nothing else with it | No |
| Tag committee members | Search students and add them. Tagged students can review proof photos | No |
| Positions | Jobs on offer: name, places, tier allowed (Silver, Gold, Diamond) | Yes |
| Coordinator | One faculty member | Yes |
| Also send to the dean | Yes or No (default No) | Yes |

After submitting, the event is Pending and hidden from the feed. The label on the event card is the poster's committee, or "Independent" if they have none.

## Approval before an event goes live

The coordinator always approves. The dean approves only if the poster sent it to them.

1. The poster submits. Status: Pending.
2. The coordinator (and dean, if added) are notified and see it under Approvals.
3. Each approver presses Approve, or Reject with a written reason.
4. If everyone approves, the event is Live on every student's feed.
5. If anyone rejects, it is hidden and marked Rejected. The poster sees the reason, fixes it and resubmits.

## Applying to an event

Only students apply, and only to live events. The student opens the event, presses Apply, picks one position, optionally adds a note, and submits.

The app blocks an application when:

- the person is faculty or the dean;
- the student posted the event;
- the student belongs to the committee running the event (a Sports Committee member cannot apply to a Sports Committee event; other committees can);
- the position is for another tier, or it is full;
- the student already applied.

The Applied screen lists all applications with the status Applied, Accepted or Rejected.

## Choosing volunteers

The student who posted the event accepts or rejects applicants from the Applicants screen. They see the applicant's tier, position, note and full profile. The applicant's phone number is shown here only, because the student applied to this event. Accepting does not give points yet.

## Proof photo and points

1. After the event, the accepted student opens Applied and presses Upload proof photo.
2. The app asks for camera and location permission and opens the camera.
3. The photo is saved with the time and GPS position.
4. Everyone tagged on the event is notified: tagged committee members, the coordinator, and the dean if the event was sent to them.
5. Any one of them presses Approve. The post's points are added to the student's account and the event is added to their profile.
6. A reviewer who presses Reject must write a reason. The student can upload a new photo.

## Profiles and the committee tag

Anyone can open anyone's profile through Search. A profile shows photo, name, role label, committee tag, points and tier (students), About, Event contributions, Certificates, Projects, Experience and Contact (college email). Phone numbers are never shown on profiles. Faculty and dean have no phone field.

Students choose the committee tag themselves in Edit profile (Tech, Sports, Cultural or Management, with rank Member, Lead or Head). It stops them applying to their own committee's events.

## Points and tiers

| Tier | Points | Typical position |
| --- | --- | --- |
| Silver | Under 60 | Helper roles such as the registration desk |
| Gold | 60 to 149 | Floor marshals and team leaders |
| Diamond | 150 and above | Heads and technical leads |

## Notifications

The bell lists messages when: someone is tagged on an event; an event waits for the dean; an event is approved, rejected or live; an application is accepted or rejected; a proof photo needs review; a proof photo is approved or rejected.

## Rules at a glance

- Sign in with a college @gnims.com email. The college decides the role.
- Any student can post. A faculty coordinator is mandatory. The dean is optional.
- An event goes live only after every chosen approver approves.
- Only students apply. Students cannot apply to their own event or their own committee's event.
- Only the poster accepts or rejects applicants.
- Points are added only when a proof photo is approved by anyone tagged on the event.
- Phone numbers never appear on profiles.
- Design: formal, crimson, saffron and ivory from the college logo. No violet, blue or navy.

## Not built yet and still undecided

Not built yet:

- A real database. Everything is kept in the phone's memory and is lost when the app closes.
- Safe password storage. Passwords are plain text in this version, fine only for a demonstration.
- Checking a proof photo against the venue. The GPS position is saved but not compared.
- Leaderboards, certificate upload by faculty, tier changes by the college.
- Removing the sample emails before launch.

Undecided:

- Should a committee tag be confirmed by someone before it shows? To discuss with the college.
- Should posts with no committee show "Independent" or the poster's name?

## Sample logins for the demo

| Email | Role |
| --- | --- |
| dean@gnims.com | Dean |
| rao@gnims.com | Faculty |
| kabir.mehta@gnims.com | Committee student, Tech Committee Head |
| meera.iyer@gnims.com | Student, Silver tier |

Demo order: as Meera post an event tagging Dr. Rao; as Dr. Rao approve; as another student apply; as Meera accept; as that student upload a proof photo; as Dr. Rao approve the photo and see the points.
