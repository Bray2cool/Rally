# Rally

A friends-challenge app built as a learning-first engineering project. Sign in, exchange friend codes, and send a low-risk challenge. Invitations can be accepted, declined, or cancelled by the correct participant.

## What is implemented

- Google sign-in and sign-out through Firebase Authentication.
- Shared invitations in Firestore, updated live on both accounts and across devices.
- Sender-only cancellation of pending invitations. Cancelled, accepted, and declined invitations cannot be answered again.
- Friend codes instead of an email-search directory. Profiles contain only a display name; challenge details are participant-only.
- Firestore rules that enforce identity, data shape, participant access, immutable invitation details, and permitted status transitions.
- Transactions for sending and responding, so concurrent accept/cancel requests cannot both succeed.
- An isolated browser-only demo at `/demo`, including cancellation. Demo data is never migrated into real accounts.

**Video uploads and AI review are the next milestone.** An active challenge currently records acceptance, not verified completion. Rewards, payments, and wagering are not implemented.

## Run locally

Use Node.js **24.12 or newer in the 24.x line** (`nvm use` reads `.nvmrc`).

```bash
npm ci
cp .env.example .env.local
```

Follow [the Firebase setup guide](docs/FIREBASE_SETUP.md) to fill in `.env.local`, enable Google sign-in, create Firestore, and deploy the included rules. Then:

```bash
npm run dev
```

Open http://localhost:3000. Without configuration, the home page explains setup; `/demo` still works without Firebase. Changes to public Firebase environment variables require restarting development or rebuilding production.

Do not put service-account files, Admin SDK keys, passwords, or tokens in this repository. Browser Firebase config is public app identification, not authorization; the deployed Firestore rules protect the data.

## Local emulator development

The Firebase CLI included in this project requires Java **25+** for emulators. See the setup guide for emulator-only public configuration using project ID `demo-rally`.

```bash
npm run emulators
# In another terminal, with emulator-only .env.local values:
npm run dev
```

Emulated Google sign-in uses a local account picker and test identities. It does not contact a real Google account. Production still requires Firebase provider/domain setup and a manual two-device smoke check.

## Verify

```bash
npm run check
npm run test:rules
npx playwright install chromium
npm run test:e2e
```

`check` runs lint, TypeScript, unit tests, and a production build. Rules tests require Java 25+ and start their own Firestore emulator. Browser tests start Auth/Firestore emulators and a separate Next.js server with dummy configuration; stop manually running emulators before executing them. They use no production credentials. GitHub Actions runs all these checks on a normal runner.

See [verification notes](docs/VERIFICATION.md) for checks actually completed and environment limitations.

## Code tour

| File                                     | Responsibility                                                      |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `AGENTS.md`                              | Engineering and tutoring instructions                               |
| `src/lib/challenges.ts`                  | Pure invitation types and transition rules                          |
| `src/lib/firebase/client.ts`             | Public config, browser initialization, guarded emulator connections |
| `src/lib/firebase/challenges.ts`         | Participant query, validated decoding, transactions                 |
| `src/components/shared-dashboard.tsx`    | Authentication lifecycle and shared arena UI                        |
| `src/components/challenge-dashboard.tsx` | Original local demo, including cancellation                         |
| `firestore.rules`                        | Actual database authorization and schema validation                 |
| `tests/firestore.rules.test.mjs`         | Database access, forged requests, and concurrency checks            |
| `tests/invitations.spec.ts`              | Browser flows with isolated emulator accounts                       |
| `docs/LEARNING.md`                       | Request walkthrough and a small understanding exercise              |

## Current boundaries

Profile display names are visible to any verified signed-in user who knows the exact friend code. Profile listing is denied. There is no persistent friendship graph or blocking system yet. Names in invitations are snapshots taken at creation. Listing all invitations is currently unpaginated and intended for a small prototype; pagination belongs before broader use.

A real Firebase project is not bundled or automatically created. Live rules deployment, Google OAuth verification, and production data behavior must be checked in your own project before deployment. Video storage, completion adjudication, moderation, rate limiting/App Check, and a production retention policy are future work.
