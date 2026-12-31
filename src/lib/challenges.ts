// Domain rules live here so they can be tested without a browser or React.
export const PEOPLE = {
  braydon: { name: "Braydon", initials: "BR" },
  aviel: { name: "Aviel", initials: "AV" },
} as const;

export type DemoUserId = keyof typeof PEOPLE;
export type UserId = string;
export type ChallengeStatus = "pending" | "active" | "declined" | "cancelled";

export const CUP_TOWER = {
  id: "five-cup-tower",
  title: "The five-cup tower",
  description: "Stack five paper cups into one freestanding tower. Keep it standing for three seconds.",
  evidence: "Future video rule: one continuous clip, with all five cups and the tabletop visible.",
} as const;

export interface Challenge {
  id: string;
  templateId: typeof CUP_TOWER.id;
  challengerId: UserId;
  opponentId: UserId;
  note: string;
  status: ChallengeStatus;
  createdAt: string;
  respondedAt: string | null;
}

export function isUserId(value: unknown): value is UserId {
  return typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/") && value.trim() === value;
}

export function createChallenge(input: {
  challengerId: UserId;
  opponentId: UserId;
  note: string;
}): Challenge {
  if (!isUserId(input.challengerId) || !isUserId(input.opponentId)) {
    throw new Error("Enter a valid friend code.");
  }
  if (input.challengerId === input.opponentId) {
    throw new Error("Invite a friend other than yourself.");
  }
  if (typeof input.note !== "string" || input.note.trim().length > 120) {
    throw new Error("Keep your note to 120 characters or fewer.");
  }

  return {
    id: crypto.randomUUID(),
    templateId: CUP_TOWER.id,
    challengerId: input.challengerId,
    opponentId: input.opponentId,
    note: input.note.trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
    respondedAt: null,
  };
}

export function respondToChallenge(
  challenge: Challenge,
  actorId: UserId,
  response: "accept" | "decline",
): Challenge {
  if (!isUserId(actorId) || actorId !== challenge.opponentId) {
    throw new Error("Only the invited friend can respond to this challenge.");
  }
  if (challenge.status !== "pending") {
    throw new Error("This invitation has already been answered.");
  }
  if (response !== "accept" && response !== "decline") {
    throw new Error("Choose accept or decline.");
  }

  return {
    ...challenge,
    status: response === "accept" ? "active" : "declined",
    respondedAt: new Date().toISOString(),
  };
}

export function cancelChallenge(challenge: Challenge, actorId: UserId): Challenge {
  if (!isUserId(actorId) || actorId !== challenge.challengerId) {
    throw new Error("Only the sender can cancel this invitation.");
  }
  if (challenge.status !== "pending") {
    throw new Error("Only pending invitations can be cancelled.");
  }
  return { ...challenge, status: "cancelled", respondedAt: new Date().toISOString() };
}

function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function isChallenge(value: unknown): value is Challenge {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" && item.id.length > 0 &&
    item.templateId === CUP_TOWER.id &&
    isUserId(item.challengerId) && isUserId(item.opponentId) &&
    item.challengerId !== item.opponentId &&
    typeof item.note === "string" && item.note.length <= 120 &&
    ["pending", "active", "declined", "cancelled"].includes(item.status as string) &&
    isTimestamp(item.createdAt) &&
    (item.status === "pending" ? item.respondedAt === null : isTimestamp(item.respondedAt))
  );
}

// localStorage is untrusted input, even when TypeScript types the rest of the app.
export function parseStoredChallenges(raw: string): Challenge[] {
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== "object") throw new Error("Invalid demo data.");
  const envelope = data as Record<string, unknown>;
  if (
    envelope.version !== 1 ||
    !Array.isArray(envelope.challenges) ||
    !envelope.challenges.every((item) => isChallenge(item) && Object.hasOwn(PEOPLE, item.challengerId) && Object.hasOwn(PEOPLE, item.opponentId)) ||
    new Set(envelope.challenges.map((item) => item.id)).size !== envelope.challenges.length
  ) {
    throw new Error("Invalid demo data.");
  }
  return envelope.challenges;
}

export function createDemoChallenges(): Challenge[] {
  return [{
    ...createChallenge({ challengerId: "aviel", opponentId: "braydon", note: "Think you've got steady hands? You're up." }),
    id: "demo-invitation",
  }];
}
