import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  type DocumentData,
} from "firebase/firestore";
import {
  cancelChallenge,
  createChallenge,
  isChallenge,
  isUserId,
  respondToChallenge,
  type Challenge,
} from "../challenges.ts";
import { getFirebase } from "./client.ts";

export interface SharedChallenge extends Challenge {
  challengerName: string;
  opponentName: string;
}
export type InvitationAction = "accept" | "decline" | "cancel";

function signedInUser() {
  const user = getFirebase().auth.currentUser;
  if (!user) throw new Error("Sign in before changing a challenge.");
  return user;
}

function decodeChallenge(id: string, data: DocumentData): SharedChallenge {
  const value = {
    ...data,
    id,
    createdAt:
      data.createdAt instanceof Timestamp
        ? data.createdAt.toDate().toISOString()
        : "",
    respondedAt:
      data.respondedAt instanceof Timestamp
        ? data.respondedAt.toDate().toISOString()
        : null,
  };
  if (
    !isChallenge(value) ||
    typeof data.challengerName !== "string" ||
    typeof data.opponentName !== "string"
  ) {
    throw new Error(
      "A challenge has an unsupported format. Refresh or contact the project owner.",
    );
  }
  return {
    ...value,
    challengerName: data.challengerName,
    opponentName: data.opponentName,
  };
}

export function watchMyChallenges(
  onChange: (challenges: SharedChallenge[]) => void,
  onError: (error: Error) => void,
) {
  const user = signedInUser();
  const { db } = getFirebase();
  // Security Rules are not filters: the query must constrain the participant.
  const mine = query(
    collection(db, "challenges"),
    where("participantIds", "array-contains", user.uid),
  );
  return onSnapshot(
    mine,
    (snapshot) => {
      try {
        const challenges = snapshot.docs.map((item) =>
          decodeChallenge(item.id, item.data({ serverTimestamps: "estimate" })),
        );
        challenges.sort(
          (a, b) =>
            b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
        );
        onChange(challenges);
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error("Challenge data could not be read."),
        );
      }
    },
    onError,
  );
}

export async function sendSharedChallenge(
  opponentId: string,
  note: string,
): Promise<string> {
  const user = signedInUser();
  const draft = createChallenge({
    challengerId: user.uid,
    opponentId: opponentId.trim(),
    note,
  });
  const { db } = getFirebase();
  // Reading profiles inside this transaction also makes creation fail cleanly
  // offline instead of leaving the Send button waiting on a queued write.
  return runTransaction(db, async (transaction) => {
    const sender = await transaction.get(doc(db, "profiles", user.uid));
    const recipient = await transaction.get(
      doc(db, "profiles", draft.opponentId),
    );
    if (!sender.exists() || !recipient.exists())
      throw new Error(
        "Friend code not found. Your friend needs to sign in to Rally first.",
      );
    const challengerName = sender.data().displayName;
    const opponentName = recipient.data().displayName;
    transaction.set(doc(db, "challenges", draft.id), {
      templateId: draft.templateId,
      challengerId: user.uid,
      opponentId: draft.opponentId,
      participantIds: [user.uid, draft.opponentId],
      challengerName,
      opponentName,
      note: draft.note,
      status: "pending",
      createdAt: serverTimestamp(),
      respondedAt: null,
    });
    return opponentName as string;
  });
}

export async function answerSharedChallenge(
  id: string,
  action: InvitationAction,
): Promise<void> {
  if (!isUserId(id)) throw new Error("Invalid challenge ID.");
  const user = signedInUser();
  const { db } = getFirebase();
  const reference = doc(db, "challenges", id);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists())
      throw new Error("This invitation no longer exists.");
    const challenge = decodeChallenge(snapshot.id, snapshot.data());
    const updated =
      action === "cancel"
        ? cancelChallenge(challenge, user.uid)
        : respondToChallenge(challenge, user.uid, action);
    transaction.update(reference, {
      status: updated.status,
      respondedAt: serverTimestamp(),
    });
  });
}
