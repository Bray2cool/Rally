# Connect Rally to Firebase

These steps are for the project owner. The code is ready to configure; a live Firebase project has not been created or deployed for you. No service account is needed for this browser SDK milestone.

## 1. Create a project and web app

1. Open https://console.firebase.google.com/ and create a project for Rally. Analytics is optional for this milestone.
2. Open Project settings > General. Register a Web app and copy its Firebase config values.
3. In the local checkout, copy `.env.example` to `.env.local` and fill in:

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=your-web-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-web-app-id
NEXT_PUBLIC_USE_FIREBASE_EMULATORS=false
```

These are public browser configuration values. Keep `.env.local` out of Git anyway. Never substitute an Admin SDK private key, OAuth client secret, or service-account JSON. You do not need to send any of those in chat.

## 2. Enable Google sign-in

Under Authentication > Sign-in method, enable Google and choose the project's support email. Under Authentication settings > Authorized domains, ensure `localhost` is allowed for local development. Add the real hosting domain when deploying later. Use http://localhost:3000 locally; a popup-blocking browser must permit Rally's sign-in popup.

Rally requires verified email identities. Google sign-in supplies that for ordinary Google accounts. This milestone intentionally has no email/password registration flow to maintain.

## 3. Create and secure Firestore

1. Create the default Cloud Firestore database in Native mode. Choose the region appropriate for your users; region choice is a project-owner decision.
2. Start with locked/production rules, not open test rules.
3. With Node 24.x installed, run:

```bash
npm ci
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
```

Replace `YOUR_PROJECT_ID` with the project ID from the console. The login flow is interactive and should be completed by you. The command deploys the exact `firestore.rules` and `firestore.indexes.json` in this repository; it does not publish the Next.js app. Alternatively, paste `firestore.rules` into Firestore's Rules editor and publish it. No composite index is required for the single `participantIds array-contains` query.

Do not enable Storage or create a paid storage bucket for this milestone. Video submissions will introduce Storage and its access rules separately. Check the Firebase console's current plan and quotas before enabling any paid service.

## 4. Run and check real accounts

```bash
npm run dev
```

1. Sign in as yourself. In a separate browser profile/device, ask Aviel to sign in.
2. Exchange the friend codes displayed in Rally. A code is the account UID; knowing one allows a verified Rally user to look up the display name and send an invitation. It is not an authentication credential.
3. Send a challenge. Verify that Aviel sees it automatically.
4. Cancel a pending invitation as the sender. Verify that the recipient sees Cancelled and cannot accept it.
5. Send another invitation and accept it as the recipient. Both accounts should see Challenge on.
6. Try declining another invitation. Refresh, then sign out and confirm private challenges disappear.
7. Sign in as a third account and confirm it sees neither person's challenges.

The automated rules tests additionally try direct forbidden database requests; this manual check alone does not establish authorization correctness.

## Emulator-only setup (no cloud project or billing)

Install Java 25+ and use Node 24.x. Set these dummy values in `.env.local`:

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=demo-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-rally.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-rally
NEXT_PUBLIC_FIREBASE_APP_ID=demo-app-id
NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true
```

Run `npm run emulators`, then `npm run dev` in another terminal. Use the Google popup's local Add new account action to create test accounts. Emulator mode is restricted by code to localhost URLs and project IDs beginning `demo-`; do not deploy with it enabled. Emulator data is ephemeral unless you deliberately configure an export.

For automated checks, stop running emulators and run `npm run test:rules` or `npm run test:e2e`. Those commands explicitly use `demo-rally`. The browser-test server injects its own dummy configuration, so it does not need your `.env.local`.

## Troubleshooting

| Symptom                        | Check                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| Setup screen                   | All four public config fields are set; restart Next.js after changing them                 |
| Sign-in configuration error    | Google provider enabled, support email selected, correct web API key and authorized domain |
| Popup error                    | Allow popups for localhost and retry                                                       |
| Access denied while connecting | Deploy the repository's Firestore rules to the same project; verify the email identity     |
| Friend code not found          | Friend has signed into this Firebase project at least once; code copied exactly            |
| Emulator Java error            | `java -version` reports 25 or newer                                                        |
| Emulator port already in use   | Stop the manually running emulators before automated tests                                 |
| Request fails offline          | Reconnect; invitation writes use transactions and require a live connection                |
