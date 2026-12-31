# Rally project brief

Purpose: build practical engineering and AI-agent skills through a friends-challenge app, with a project the owner can explain in an internship interview. Work in small, reviewable milestones and evaluate claims with tests.

## Current implementation

- `/`: real Google identities, Firestore-backed challenge invitations, and friend-code sharing.
- `/demo`: clearly separate simulated profiles with browser storage. These records are never uploaded to real accounts.
- Fixed, low-risk template: five paper cups in a freestanding tower for three seconds.
- Pending invitations can be accepted or declined by their recipient, or cancelled by their sender.
- Active records currently mean accepted, not verified completion.

| Current state               | Action                            | Actor     | Result    |
| --------------------------- | --------------------------------- | --------- | --------- |
| pending                     | accept                            | recipient | active    |
| pending                     | decline                           | recipient | declined  |
| pending                     | cancel                            | sender    | cancelled |
| pending                     | any other role/action combination | anyone    | rejected  |
| active, declined, cancelled | any response or cancellation      | anyone    | rejected  |

## Architecture decisions

1. Firebase Authentication establishes identity. There is no real-account profile switcher. Profile documents contain only a shareable display name, not email addresses.
2. Cloud Firestore Security Rules enforce authorization and data shape. Client-side domain functions provide readable checks and feedback but do not establish trust.
3. The participant-constrained live query matches the rules. Firestore rules are not data filters.
4. Creation and response use transactions. Server timestamps establish record times, and simultaneous accept/cancel attempts resolve to one transition.
5. Firebase configuration is optional at build time, so setup and the local demo remain usable without credentials. No fallback silently stores real challenges in localStorage.
6. Node 24.x and Java 25+ match the current testing toolchain. Runtime packages and the formerly offline lockfile were refreshed; targeted transitive overrides address reported grpc/source-map advisories.

## Next milestone: private video evidence

After two real accounts work in the owner's Firebase project, design storage paths and participant authorization before uploading clips. Define file size, type, duration, retention, retry, and deletion behavior. Keep submissions private and tied to an active challenge. No model should finalize completion before successful, unsuccessful, and ambiguous clips have been evaluated against explicit criteria.

Later work: completion disputes, participant blocking, pagination, rate limits/App Check, deployment, and measured model quality. Rewards may be earned badges or points with no cash value. No wagering, payments, or dangerous challenges.
