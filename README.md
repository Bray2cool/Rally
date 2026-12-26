# Rally

A learning-first friends-challenge project. Send a clearly defined challenge, switch demo profiles, and respond to the invitation.

**Current status: local prototype, milestone 1.** Braydon and Aviel are simulated profiles, not authenticated accounts. Data lives in this browser's localStorage. There is no server-side authorization, shared database, video upload, AI verification, or rewards system yet. Do not deploy this milestone as a secure multiuser app.

## Run locally

Use Node.js 22.18 or newer.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Dependencies are already installed in the original local checkout, so you can start directly with `npm run dev` there. No API keys or cloud accounts are needed for this milestone.

Dependencies are pinned and a lockfile is included. This setup used cached packages because the development environment could not reach the npm registry; these versions are not a claim of being the latest. **The offline lockfile currently includes the native Next.js compiler for macOS ARM only.** Next.js reports missing entries for other platforms during the build; its automatic repair cannot reach the registry here. The build succeeds on this machine. Regenerate the lockfile with network access before using another platform, and review dependency updates before deployment. See `docs/VERIFICATION.md` for the checks and limitations.

## Try the complete interaction

1. Start as Braydon. Accept Aviel's sample invitation. It becomes active.
2. Add an optional note and send a new challenge to Aviel.
3. Notice that Braydon cannot accept his own invitation.
4. Switch to Aviel with the demo profile control. Accept or decline the invitation.
5. Switch back to Braydon. The response is visible.
6. Refresh. Challenge changes remain saved in this browser.
7. Try the filters and a phone-sized viewport.

The sidebar's reset button restores the original sample invitation after confirmation. Separate browsers and devices do not share data. Multiple tabs receive storage updates, but simultaneous edits use last-write-wins; this is not database concurrency control. Demo changes are not tamper-resistant.

## Verify

```bash
npm run check
```

This runs ESLint, TypeScript, Node's built-in test runner, and a production build. Node's experimental TypeScript stripping may print an informational warning on Node 23. An online dependency audit was not performed in the restricted environment.

## Where to start reading

| File | Responsibility |
| --- | --- |
| `AGENTS.md` | Standing instructions for AI agents and the learning workflow |
| `src/app/page.tsx` | Connects the home URL to the dashboard |
| `src/components/challenge-dashboard.tsx` | Forms, profile switch, filtering, challenge cards |
| `src/lib/challenges.ts` | Data types, challenge creation, response rules, stored-data validation |
| `src/lib/demo-storage.ts` | Browser persistence and React subscriptions |
| `src/lib/challenges.test.ts` | Domain rules and malformed-data checks |
| `src/lib/demo-storage.test.ts` | Persistence, subscription, and storage-failure checks |
| `docs/PROJECT.md` | Scope, decisions, acceptance criteria, roadmap |
| `docs/LEARNING.md` | Code tour and your first ownership exercise |
| `docs/VERIFICATION.md` | What was checked and what the sandbox prevented |

The app uses Next.js App Router, TypeScript, React, Tailwind CSS, and Lucide icons. Most styling is ordinary CSS so the initial visual design is easy to inspect.

## Next milestone

Real accounts and a shared database: Firebase Authentication plus Firestore. Identity and permission checks must be enforced with Security Rules and verified server-side where a privileged backend is used. Browser checks alone are not security. Video storage and evaluated AI-assisted review follow that milestone.

This app is scoped to low-risk challenges and earned badges or points with no cash value. No wagering or payment features are planned.
