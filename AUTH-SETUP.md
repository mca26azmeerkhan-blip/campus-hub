# Sign-in setup

1. Install:
   `npm install`
   `npx expo install @expo-google-fonts/fraunces @expo-google-fonts/dm-sans @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill expo-notifications expo-device expo-crypto expo-constants`
2. Create a Supabase project. Put its URL and publishable key in `src/config.js`.
3. SQL Editor: run `supabase/schema.sql`. Add every real college email to `allowed_users` AND to the records in `src/data.js`.
4. Authentication:
   - Hooks > Before User Created: choose `public.only_college`.
   - Sign In / Providers > Email: keep "Confirm email" on, code length 6, minimum password 8.
   - Email Templates: in both "Confirm signup" and "Magic Link", show the code with `{{ .Token }}`.
   - SMTP: host `smtp.gmail.com`, port 465, a college Gmail address and its app password
     (needs 2-Step Verification; your college admin may have to allow app passwords).
5. Deploy the function:
   `npx supabase login`
   `npx supabase link --project-ref YOUR-REF`
   `npx supabase secrets set SMTP_HOST=smtp.gmail.com SMTP_USER=you@gnims.com SMTP_PASS=your-app-password`
   `npx supabase functions deploy device --no-verify-jwt`
   (The function checks the user's token itself.)
6. Run: `npx expo start -c`

## Push notifications
They need an EAS project ID (`npx eas init`) and a development build (`npx expo run:android`);
Android also needs FCM credentials. Without them, the email and the in-app Approve prompt still work
(the prompt appears while the app is open).

## Test
1. Device A: "First time, or forgot password?", email code, set a password.
2. Device B (or a private browser window): sign in with the same password.
3. Device A shows Approve; the inbox gets the code. Try each, then "This isn't me".
