# Verification: accounts and invitation cancellation

Recorded December 31, 2026. Local runtime: Node.js 24.24.0 on macOS ARM. The project now specifies Node 24.x; the Firebase CLI emulator toolchain requires Java 25+.

## Local checks

- Clean `npm ci`: completed with the regenerated cross-platform lockfile.
- ESLint, route type generation, TypeScript, and the Node unit suite: passed.
- Unit runner reports 18 tests, all passed, including sender-only cancellation, closed invitations, real account ID support, runtime validation, and browser-storage recovery.
- Production build: compiled successfully and generated `/`, `/demo`, and the not-found page. No production Firebase configuration was needed for the build.
- `npm audit --omit=dev`: reports zero findings after upgrading the inherited runtime dependencies and applying narrowly scoped grpc/source-map overrides. This is an audit result, not a guarantee of security.
- The full dependency audit still reports development-tool advisories (including the Firebase CLI/ESLint dependency trees). They do not appear in the production-only audit. Do not use the local development server as a production server.

## Sandbox limits and CI

The local Firestore emulator downloaded successfully, but its Java HTTP server was denied a listening socket (`Operation not permitted`). Local Chromium was denied macOS Mach-port registration. Therefore the database-rule and browser suites were not successfully executed locally. GitHub Actions is configured to run both on an Ubuntu runner with Node 24 and Java 25. Check the pull request's latest Actions run for their authoritative result; do not treat a configured suite as a passed suite.

The browser suite exercises Google sign-in using the local Firebase Auth emulator, isolated account contexts, shared send/cancel/accept/decline behavior, sign-out, refresh persistence, an unrelated account, and a mobile viewport. The rules suite attempts direct forbidden reads/writes and an accept-versus-cancel race. Neither suite uses real Google credentials or a production Firebase project.

## Live project check still required

The owner has not yet created a Rally Firebase project. Google provider/domain setup, deployed production rules, and a real two-account/two-device smoke check remain outstanding. Follow `docs/FIREBASE_SETUP.md`. No app or cloud rules were deployed by this implementation, and no video submissions were added.
