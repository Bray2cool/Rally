import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  Timestamp,
} from "firebase/firestore";

if (!process.env.FIRESTORE_EMULATOR_HOST)
  throw new Error(
    "Use npm run test:rules. Never run these tests against a live project.",
  );
let environment;
let alice, bob, outsider, guest, unverified;
const path = (db, id = "invitation") => doc(db, "challenges", id);
const payload = (changes = {}) => ({
  templateId: "five-cup-tower",
  challengerId: "alice",
  opponentId: "bob",
  participantIds: ["alice", "bob"],
  challengerName: "Alice",
  opponentName: "Bob",
  note: "You're on",
  status: "pending",
  createdAt: serverTimestamp(),
  respondedAt: null,
  ...changes,
});

before(async () => {
  environment = await initializeTestEnvironment({
    projectId: "demo-rally",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  const user = (uid) =>
    environment.authenticatedContext(uid, { email_verified: true }).firestore();
  alice = user("alice");
  bob = user("bob");
  outsider = user("outsider");
  guest = environment.unauthenticatedContext().firestore();
  unverified = environment
    .authenticatedContext("unverified", { email_verified: false })
    .firestore();
});
beforeEach(async () => {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "profiles", "alice"), {
      displayName: "Alice",
    });
    await setDoc(doc(context.firestore(), "profiles", "bob"), {
      displayName: "Bob",
    });
  });
});
after(async () => {
  await environment?.cleanup();
});

test("profiles expose only an exact-code display name lookup to verified accounts", async () => {
  await assertSucceeds(getDoc(doc(alice, "profiles", "bob")));
  await assertFails(getDocs(collection(alice, "profiles")));
  await assertFails(getDoc(doc(guest, "profiles", "bob")));
  await assertFails(getDoc(doc(unverified, "profiles", "bob")));
  await assertSucceeds(
    setDoc(doc(alice, "profiles", "alice"), { displayName: "Alice renamed" }),
  );
  await assertFails(
    setDoc(doc(bob, "profiles", "alice"), { displayName: "Imposter" }),
  );
  await assertFails(
    setDoc(doc(alice, "profiles", "alice"), {
      displayName: "Alice",
      email: "private@example.com",
    }),
  );
  await assertFails(deleteDoc(doc(alice, "profiles", "alice")));
});

test("only participants can read a challenge or query their own invitations", async () => {
  await assertSucceeds(setDoc(path(alice), payload()));
  await assertSucceeds(getDoc(path(alice)));
  await assertSucceeds(getDoc(path(bob)));
  await assertFails(getDoc(path(outsider)));
  await assertFails(getDoc(path(guest)));
  await assertFails(getDoc(path(unverified)));
  assert.equal(
    (
      await assertSucceeds(
        getDocs(
          query(
            collection(bob, "challenges"),
            where("participantIds", "array-contains", "bob"),
          ),
        ),
      )
    ).size,
    1,
  );
  await assertFails(getDocs(collection(bob, "challenges")));
  await assertFails(
    getDocs(
      query(
        collection(outsider, "challenges"),
        where("participantIds", "array-contains", "alice"),
      ),
    ),
  );
});

test("creation rejects forged identity, participants, names, statuses, times, and fields", async () => {
  for (const changes of [
    { challengerId: "bob" },
    { opponentId: "alice" },
    { opponentId: "missing", participantIds: ["alice", "missing"] },
    { participantIds: ["alice", "bob", "outsider"] },
    { challengerName: "Imposter" },
    { opponentName: "Imposter" },
    { status: "active" },
    { createdAt: Timestamp.fromMillis(0) },
    { respondedAt: serverTimestamp() },
    { templateId: "unsupported" },
    { note: "x".repeat(121) },
    { extra: true },
  ])
    await assertFails(setDoc(path(alice), payload(changes)));
  await assertFails(setDoc(path(guest), payload()));
  await assertFails(
    setDoc(path(unverified), payload({ challengerId: "unverified" })),
  );
});

test("invitation IDs must be safe for the client response path", async () => {
  for (const id of [" ", "x".repeat(129)]) {
    await assertFails(setDoc(path(alice, id), payload()));
  }
});

test("only the sender can cancel, and cancellation closes the invitation", async () => {
  await setDoc(path(alice), payload());
  const cancel = { status: "cancelled", respondedAt: serverTimestamp() };
  await assertFails(updateDoc(path(bob), cancel));
  await assertFails(updateDoc(path(outsider), cancel));
  await assertSucceeds(updateDoc(path(alice), cancel));
  await assertFails(
    updateDoc(path(bob), { status: "active", respondedAt: serverTimestamp() }),
  );
  await assertFails(
    updateDoc(path(bob), {
      status: "declined",
      respondedAt: serverTimestamp(),
    }),
  );
  await assertFails(updateDoc(path(alice), cancel));
});

test("only the recipient can accept or decline; answered invitations are immutable", async () => {
  for (const status of ["active", "declined"]) {
    const id = status;
    await setDoc(path(alice, id), payload());
    const response = { status, respondedAt: serverTimestamp() };
    await assertFails(updateDoc(path(alice, id), response));
    await assertFails(updateDoc(path(outsider, id), response));
    await assertSucceeds(updateDoc(path(bob, id), response));
    await assertFails(
      updateDoc(path(alice, id), {
        status: "cancelled",
        respondedAt: serverTimestamp(),
      }),
    );
    await assertFails(updateDoc(path(bob, id), response));
    await assertFails(deleteDoc(path(bob, id)));
  }
});

test("responses cannot rewrite challenge details or forge timestamps", async () => {
  await setDoc(path(alice), payload());
  for (const changes of [
    { note: "changed" },
    { opponentId: "outsider" },
    { participantIds: ["alice", "bob", "outsider"] },
    { createdAt: serverTimestamp() },
    { respondedAt: Timestamp.fromMillis(0) },
  ]) {
    await assertFails(
      updateDoc(path(bob), {
        status: "active",
        respondedAt: serverTimestamp(),
        ...changes,
      }),
    );
  }
});

test("concurrent accept and cancel transactions produce exactly one successful response", async () => {
  await setDoc(path(alice), payload());
  const transition = (db, status) =>
    runTransaction(db, async (transaction) => {
      const reference = path(db);
      const invitation = await transaction.get(reference);
      if (invitation.data().status !== "pending")
        throw new Error("Invitation already closed");
      transaction.update(reference, { status, respondedAt: serverTimestamp() });
    });
  const results = await Promise.allSettled([
    transition(alice, "cancelled"),
    transition(bob, "active"),
  ]);
  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.ok(
    ["cancelled", "active"].includes((await getDoc(path(alice))).data().status),
  );
});
