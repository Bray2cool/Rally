# Milestone 2: trusted identity and shared state

## Cancellation in plain language

`cancelChallenge` returns a new cancelled record only when the actor is the sender and the current status is pending. It leaves the original object unchanged. The demo uses this function directly. The shared implementation uses it inside a transaction, then asks Firestore to update only status and response time.

`firestore.rules` repeats the important permission boundary. A modified browser that skips `cancelChallenge` still cannot cancel another person's invitation or change an accepted challenge.

## Trace a shared invitation

1. Google sign-in gives Firebase a verified identity. The UI writes a minimal profile with only the display name, then mounts the account's arena.
2. Sending reads the two profiles in a transaction and creates a pending invitation with immutable participants and names. The rules compare the sender to `request.auth.uid`, verify the schema, and require a server creation timestamp.
3. A participant-constrained `onSnapshot` query delivers the shared change to both accounts.
4. Answering reads the latest record in a transaction. The domain function checks the intended transition, and the database rules enforce it independently.
5. If the other person answers at the same time, Firestore retries the transaction against current data. The second response finds a closed invitation and fails.
6. Signing out unmounts the arena and its subscription. Account changes create a new component instance; another user's cards are not retained in the new account view.

## Files to read first

1. `src/lib/challenges.ts`: `cancelChallenge`.
2. `src/lib/firebase/challenges.ts`: `answerSharedChallenge`.
3. `firestore.rules`: the challenge update permission.
4. `tests/firestore.rules.test.mjs`: the concurrent accept/cancel test.

## Understanding check

Which checks make the interface pleasant, and which checks actually prevent a modified browser from cancelling another user's invitation? Explain what happens if the UI check is deleted.

## Ownership exercise

Add a Closed filter that shows declined and cancelled invitations. Write the acceptance criteria first, derive it from existing challenge state, and ensure accepting an invitation while that filter is selected does not make unrelated cards disappear unexpectedly. Keep the shared and demo screens' labels clear. Try it yourself before asking for a full solution.

## Directing an agent

Give the agent the desired behavior, files to inspect, boundaries, acceptance criteria, and verification commands. Ask it to identify actual test evidence and any unverified assumptions. Review the diff yourself and be able to explain one important function and one failure case before merging.
