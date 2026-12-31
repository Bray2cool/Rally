"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, runTransaction } from "firebase/firestore";
import {
  ArrowRight,
  Flag,
  Layers3,
  LogOut,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { CUP_TOWER } from "@/lib/challenges";
import { firebaseConfigured, getFirebase } from "@/lib/firebase/client";
import {
  answerSharedChallenge,
  sendSharedChallenge,
  watchMyChallenges,
  type InvitationAction,
  type SharedChallenge,
} from "@/lib/firebase/challenges";
import {
  explainError,
  signInToRally,
  signOutOfRally,
} from "@/lib/firebase/session";

interface Session {
  user: User | null;
  loading: boolean;
  error: string;
}

function useRallySession(): Session {
  const [session, setSession] = useState<Session>({
    user: null,
    loading: firebaseConfigured,
    error: "",
  });
  useEffect(() => {
    if (!firebaseConfigured) return;
    let disposed = false;
    let generation = 0;
    try {
      const { auth, db } = getFirebase();
      const unsubscribe = onAuthStateChanged(
        auth,
        async (user) => {
          const version = ++generation;
          // Immediately unmount the previous user's arena, including its listener.
          setSession({ user: null, loading: Boolean(user), error: "" });
          if (!user) return;
          try {
            if (!user.emailVerified)
              throw new Error(
                "Use a Google account with a verified email address.",
              );
            await runTransaction(db, async (transaction) => {
              const profile = doc(db, "profiles", user.uid);
              await transaction.get(profile);
              transaction.set(profile, {
                displayName:
                  user.displayName?.trim().slice(0, 60) || "Rally player",
              });
            });
            if (!disposed && version === generation)
              setSession({ user, loading: false, error: "" });
          } catch (error) {
            if (!disposed && version === generation)
              setSession({
                user: null,
                loading: false,
                error: explainError(error),
              });
          }
        },
        (error) => {
          if (!disposed)
            setSession({
              user: null,
              loading: false,
              error: explainError(error),
            });
        },
      );
      return () => {
        disposed = true;
        generation++;
        unsubscribe();
      };
    } catch (error) {
      // Keep initialisation errors visible without throwing during rendering.
      queueMicrotask(() => {
        if (!disposed)
          setSession({
            user: null,
            loading: false,
            error: explainError(error),
          });
      });
      return () => {
        disposed = true;
      };
    }
  }, []);
  return session;
}

export default function SharedDashboard() {
  const session = useRallySession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function login() {
    setBusy(true);
    setError("");
    try {
      await signInToRally();
    } catch (cause) {
      setError(explainError(cause));
    } finally {
      setBusy(false);
    }
  }

  if (session.user)
    return <SharedArena key={session.user.uid} user={session.user} />;
  return (
    <main className="account-page">
      <Link href="/" className="brand">
        <span className="brand-mark">
          <Flag size={22} />
        </span>
        rally.
      </Link>
      <section className="account-card" aria-labelledby="account-heading">
        <span className="eyebrow">YOUR CIRCLE. YOUR CHALLENGES.</span>
        <h1 id="account-heading">
          Good friends.
          <br />
          Great rivalries.
        </h1>
        {!firebaseConfigured ? (
          <>
            <p>
              Rally needs its account service connected before you can invite
              real friends.
            </p>
            <p>
              The project owner can follow{" "}
              <a
                className="text-button"
                href="https://github.com/Bray2cool/Rally/blob/main/docs/FIREBASE_SETUP.md"
              >
                the setup guide
              </a>
              .
            </p>
          </>
        ) : session.loading ? (
          <p role="status">Connecting your account…</p>
        ) : (
          <>
            <p>
              Sign in to send private challenges and keep up with your friends
              across devices.
            </p>
            <button className="primary-button" disabled={busy} onClick={login}>
              {busy ? "Opening Google…" : "Continue with Google"}
              <ArrowRight size={17} />
            </button>
          </>
        )}
        {(error || session.error) && (
          <p role="alert" className="error-message">
            {error || session.error}
          </p>
        )}
        <p className="account-footnote">
          <ShieldCheck size={15} /> Challenge details are visible to their two
          participants.
        </p>
        <Link className="text-button" href="/demo">
          Explore the separate local demo <ArrowRight size={15} />
        </Link>
      </section>
    </main>
  );
}

function SharedArena({ user }: { user: User }) {
  const [challenges, setChallenges] = useState<SharedChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [friendCode, setFriendCode] = useState("");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<"all" | "your-turn" | "active">("all");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(
    () =>
      watchMyChallenges(
        (items) => {
          setChallenges(items);
          setLoading(false);
          setLoadError("");
        },
        (cause) => {
          setLoadError(explainError(cause));
          setLoading(false);
        },
      ),
    [],
  );

  const invited = challenges.filter(
    (item) => item.opponentId === user.uid && item.status === "pending",
  );
  const active = challenges.filter((item) => item.status === "active");
  const visible =
    filter === "your-turn"
      ? invited
      : filter === "active"
        ? active
        : challenges;
  const people = new Set(
    challenges.map((item) =>
      item.opponentId === user.uid ? item.challengerId : item.opponentId,
    ),
  );

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy("send");
    setError("");
    setNotice("");
    try {
      const name = await sendSharedChallenge(friendCode, note);
      setNotice(`Invitation sent to ${name}.`);
      setNote("");
      setFilter("all");
    } catch (cause) {
      setError(explainError(cause));
    } finally {
      setBusy(null);
    }
  }

  async function answer(id: string, action: InvitationAction) {
    if (busy) return;
    setBusy(id);
    setError("");
    setNotice("");
    try {
      await answerSharedChallenge(id, action);
      setNotice(
        action === "cancel"
          ? "Invitation cancelled."
          : action === "accept"
            ? "Challenge accepted. You're both in!"
            : "Invitation declined.",
      );
    } catch (cause) {
      setError(explainError(cause));
    } finally {
      setBusy(null);
    }
  }

  async function logout() {
    if (busy) return;
    setBusy("logout");
    setError("");
    try {
      await signOutOfRally();
    } catch (cause) {
      setError(explainError(cause));
      setBusy(null);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(user.uid);
      setNotice("Friend code copied. Share it directly with a friend.");
    } catch {
      setNotice("Select the displayed friend code and copy it manually.");
    }
  }

  return (
    <div className="shared-shell">
      <a className="skip-link" href="#main">
        Skip to challenges
      </a>
      <header className="topbar shared-topbar">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <Flag size={22} />
          </span>
          rally.
        </Link>
        <div className="profile-control">
          <span className="signed-in-name">
            {user.displayName || "Rally player"}
          </span>
          <button
            className="text-button"
            disabled={Boolean(busy)}
            onClick={logout}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>
      <main id="main" className="main-content">
        <section className="hero">
          <div>
            <div className="eyebrow">A LITTLE FRIENDLY COMPETITION</div>
            <h1>
              Your circle.
              <br />
              Your next challenge.
            </h1>
            <p>A friendly invitation is all it takes to get started.</p>
          </div>
          <span className="live-label">
            <ShieldCheck size={16} /> Real accounts · Shared challenges
          </span>
        </section>
        <div className="stats-strip" aria-label="Challenge overview">
          <Summary label="Active challenges" value={active.length} />
          <Summary label="Invites for you" value={invited.length} />
          <Summary label="People challenged" value={people.size} />
        </div>
        <div className="message-slot" aria-live="polite">
          <p className="success-message">{notice}</p>
        </div>
        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}
        {loadError && (
          <p role="alert" className="error-message">
            {loadError} Refresh after resolving the issue.
          </p>
        )}
        <div className="dashboard-grid">
          <section aria-labelledby="challenges-heading">
            <div className="section-heading">
              <h2 id="challenges-heading">
                Your challenges <span>{challenges.length}</span>
              </h2>
            </div>
            <div
              className="filter-row"
              role="group"
              aria-label="Filter challenges"
            >
              {(
                [
                  ["all", "All challenges"],
                  ["your-turn", "Your turn"],
                  ["active", "Active"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  className={`filter ${filter === value ? "active-filter" : ""}`}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {loading ? (
              <p role="status">Loading your challenges…</p>
            ) : visible.length === 0 ? (
              <div className="empty-state">
                <Users size={26} />
                <h3>
                  {loadError
                    ? "Challenges couldn't load."
                    : "Your next rivalry starts here."}
                </h3>
                <p>
                  {loadError
                    ? "Check the error above before sending an invitation."
                    : "Share friend codes, then send an invitation. Responses will appear here automatically."}
                </p>
              </div>
            ) : (
              <div className="challenge-list">
                {visible.map((item) => (
                  <SharedCard
                    key={item.id}
                    challenge={item}
                    userId={user.uid}
                    disabled={Boolean(busy)}
                    saving={busy === item.id}
                    onAnswer={answer}
                  />
                ))}
              </div>
            )}
          </section>
          <aside className="right-column">
            <section className="composer" aria-labelledby="composer-heading">
              <div className="composer-heading">
                <Plus size={20} />
                <span className="tiny-label">MAKE THE FIRST MOVE</span>
              </div>
              <h2 id="composer-heading">Invite a friend.</h2>
              <p className="composer-intro">
                Ask your friend to sign in, then share codes directly.
              </p>
              <form onSubmit={send}>
                <label className="field-label" htmlFor="friend-code">
                  FRIEND&apos;S CODE
                </label>
                <input
                  id="friend-code"
                  className="account-input"
                  required
                  maxLength={128}
                  autoComplete="off"
                  spellCheck={false}
                  value={friendCode}
                  onChange={(event) => setFriendCode(event.target.value)}
                  placeholder="Paste your friend's code"
                />
                <div className="template-picker">
                  <Layers3 size={23} />
                  <div>
                    <strong>{CUP_TOWER.title}</strong>
                    <span>{CUP_TOWER.description}</span>
                  </div>
                </div>
                <label className="field-label" htmlFor="shared-note">
                  FRIENDLY NOTE · OPTIONAL
                </label>
                <textarea
                  id="shared-note"
                  maxLength={120}
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Think you can beat me at this?"
                />
                <button
                  className="primary-button send-button"
                  type="submit"
                  disabled={Boolean(busy) || loading || Boolean(loadError)}
                >
                  {busy === "send" ? "Sending…" : "Send invitation"}
                  <ArrowRight size={16} />
                </button>
              </form>
            </section>
            <section
              className="friend-code-card"
              aria-labelledby="code-heading"
            >
              <h3 id="code-heading">Your friend code</h3>
              <p>
                Anyone you share this with can find your display name and invite
                you. Your email stays private.
              </p>
              <label className="sr-only" htmlFor="my-code">
                Your friend code
              </label>
              <input
                id="my-code"
                className="account-input"
                readOnly
                value={user.uid}
                onFocus={(event) => event.target.select()}
              />
              <button className="text-button" onClick={copyCode}>
                Copy friend code
              </button>
            </section>
            <section className="how-card">
              <span className="tiny-label">COMING NEXT</span>
              <h3>Show the proof.</h3>
              <p>
                Private video submissions will follow this milestone. For now,
                active challenges record acceptance only.
              </p>
            </section>
          </aside>
        </div>
        <footer className="page-footer">
          <span>Made for your circle.</span>
          <Link href="/demo">Open local demo</Link>
        </footer>
      </main>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat">
      <span className="stat-icon">
        <Flag size={18} />
      </span>
      <div>
        <strong>{value.toString().padStart(2, "0")}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function SharedCard({
  challenge,
  userId,
  disabled,
  saving,
  onAnswer,
}: {
  challenge: SharedChallenge;
  userId: string;
  disabled: boolean;
  saving: boolean;
  onAnswer: (id: string, action: InvitationAction) => Promise<void>;
}) {
  const incoming = challenge.opponentId === userId;
  const friendName = incoming
    ? challenge.challengerName
    : challenge.opponentName;
  const labels = {
    pending: incoming ? "Your move" : "Invite sent",
    active: "Challenge on",
    declined: "Declined",
    cancelled: "Cancelled",
  };
  return (
    <article className="challenge-card">
      <div className="card-topline">
        <strong>
          {incoming
            ? `${friendName} challenged you`
            : `You challenged ${friendName}`}
        </strong>
        <span className={`status-badge status-${challenge.status}`}>
          {labels[challenge.status]}
        </span>
      </div>
      <div className="challenge-card-body">
        <span className="challenge-illustration">
          <Layers3 size={32} />
        </span>
        <div>
          <h3>{CUP_TOWER.title}</h3>
          <p>{CUP_TOWER.description}</p>
        </div>
      </div>
      {challenge.note && <blockquote>“{challenge.note}”</blockquote>}
      <div className="card-bottomline">
        {challenge.status === "pending" ? (
          <>
            <span>
              {saving
                ? "Saving response…"
                : incoming
                  ? "Ready to take the challenge?"
                  : "Waiting for your friend."}
            </span>
            <div className="response-buttons">
              {incoming ? (
                <>
                  <button
                    className="decline-button"
                    disabled={disabled}
                    onClick={() => onAnswer(challenge.id, "decline")}
                  >
                    Decline
                  </button>
                  <button
                    className="primary-button accept-button"
                    disabled={disabled}
                    onClick={() => onAnswer(challenge.id, "accept")}
                  >
                    Accept challenge
                  </button>
                </>
              ) : (
                <button
                  className="decline-button"
                  disabled={disabled}
                  onClick={() => onAnswer(challenge.id, "cancel")}
                >
                  Cancel invitation
                </button>
              )}
            </div>
          </>
        ) : (
          <p>
            {challenge.status === "active"
              ? "You're both in. Private video submissions are the next milestone."
              : "This invitation is closed. You can always send a new one."}
          </p>
        )}
      </div>
    </article>
  );
}
