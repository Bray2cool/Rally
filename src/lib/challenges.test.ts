import assert from "node:assert/strict";
import test from "node:test";
import { createChallenge, parseStoredChallenges, respondToChallenge, type UserId } from "./challenges.ts";

const invitation = () => createChallenge({ challengerId: "braydon", opponentId: "aviel", note: "  You're on!  " });

test("creating an invitation trims its note and starts pending", () => {
  const challenge = invitation();
  assert.equal(challenge.status, "pending");
  assert.equal(challenge.note, "You're on!");
  assert.equal(challenge.respondedAt, null);
});

test("a person cannot challenge themselves or an unknown identity", () => {
  assert.throws(() => createChallenge({ challengerId: "braydon", opponentId: "braydon", note: "" }), /other than yourself/);
  assert.throws(() => createChallenge({ challengerId: "braydon", opponentId: "stranger" as UserId, note: "" }), /demo circle/);
});

test("overlong notes fail validation", () => {
  assert.throws(() => createChallenge({ challengerId: "braydon", opponentId: "aviel", note: "x".repeat(121) }), /120/);
});

test("the recipient can accept without mutating the original invitation", () => {
  const before = invitation();
  const after = respondToChallenge(before, "aviel", "accept");
  assert.equal(before.status, "pending");
  assert.equal(after.status, "active");
  assert.ok(after.respondedAt);
  assert.equal(after.id, before.id);
});

test("the sender and unknown identities cannot accept or decline", () => {
  for (const response of ["accept", "decline"] as const) {
    assert.throws(() => respondToChallenge(invitation(), "braydon", response), /Only the invited/);
    assert.throws(() => respondToChallenge(invitation(), "stranger" as UserId, response), /Only the invited/);
  }
});

test("accepting or declining closes the invitation to further responses", () => {
  for (const response of ["accept", "decline"] as const) {
    const answered = respondToChallenge(invitation(), "aviel", response);
    assert.equal(answered.status, response === "accept" ? "active" : "declined");
    assert.throws(() => respondToChallenge(answered, "aviel", "accept"), /already been answered/);
    assert.throws(() => respondToChallenge(answered, "aviel", "decline"), /already been answered/);
  }
});

test("saved data round-trips, including an intentionally empty challenge list", () => {
  for (const challenges of [[], [invitation()], [respondToChallenge(invitation(), "aviel", "accept")]]) {
    assert.deepEqual(parseStoredChallenges(JSON.stringify({ version: 1, challenges })), challenges);
  }
});

test("malformed, incompatible, and forged storage data is rejected", () => {
  const item = invitation();
  const invalid = [
    "not JSON", "null", "{}",
    JSON.stringify({ version: 2, challenges: [item] }),
    JSON.stringify({ version: 1, challenges: [item, item] }),
    ...[
      { status: "won" }, { challengerId: "stranger" }, { opponentId: item.challengerId },
      { templateId: "unknown-template" }, { note: 123 }, { note: "x".repeat(121) },
      { createdAt: "not a date" }, { status: "active", respondedAt: null },
    ].map((change) => JSON.stringify({ version: 1, challenges: [{ ...item, ...change }] })),
  ];
  invalid.forEach((raw) => assert.throws(() => parseStoredChallenges(raw)));
});
