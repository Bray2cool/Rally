"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Clock3, Flag, FlaskConical, Layers3, LayoutGrid, Plus, RotateCcw, Users } from "lucide-react";
import { CUP_TOWER, PEOPLE, createChallenge, createDemoChallenges, respondToChallenge, cancelChallenge, type Challenge, type DemoUserId as UserId } from "@/lib/challenges";
import { readDemoSnapshot, readServerSnapshot, saveDemoChallenges, subscribeToDemo } from "@/lib/demo-storage";
type Filter = "all" | "your-turn" | "active";
export default function ChallengeDashboard() {
  const demo = useSyncExternalStore(subscribeToDemo, readDemoSnapshot, readServerSnapshot);
  const [userId, setUserId] = useState<UserId>("braydon");
  const [filter, setFilter] = useState<Filter>("all");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const noteInput = useRef<HTMLTextAreaElement>(null);
  const friendId: UserId = userId === "braydon" ? "aviel" : "braydon";
  const challenges = demo?.challenges ?? [];
  const myChallenges = challenges.filter(item => item.challengerId === userId || item.opponentId === userId);
  const invitations = myChallenges.filter(item => item.status === "pending" && item.opponentId === userId);
  const active = myChallenges.filter(item => item.status === "active");
  const visible = filter === "your-turn" ? invitations : filter === "active" ? active : myChallenges;
  function sendChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const challenge = createChallenge({
        challengerId: userId,
        opponentId: friendId,
        note
      });
      saveDemoChallenges([challenge, ...readDemoSnapshot().challenges]);
      setNote("");
      setFilter("all");
      setNotice(`Challenge sent to ${PEOPLE[friendId].name}. Switch demo profiles to respond.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The challenge could not be sent.");
    }
  }
  function respond(id: string, response: "accept" | "decline" | "cancel") {
    setError("");
    try {
      const current = readDemoSnapshot().challenges;
      const target = current.find(item => item.id === id);
      if (!target) throw new Error("This invitation could not be found. Refresh and try again.");
      const updated = response === "cancel" ? cancelChallenge(target, userId) : respondToChallenge(target, userId, response);
      saveDemoChallenges(current.map(item => item.id === id ? updated : item));
      setNotice(response === "cancel" ? "Invitation cancelled." : response === "accept" ? "Challenge accepted. You're both in!" : "Invitation declined.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The response could not be saved.");
    }
  }
  function focusComposer() {
    noteInput.current?.focus();
    noteInput.current?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
  function switchProfile(id: UserId) {
    setUserId(id);
    setFilter("all");
    setNote("");
    setError("");
    setNotice(`Viewing the demo as ${PEOPLE[id].name}.`);
  }
  function resetDemo() {
    if (!window.confirm("Reset all challenges in this local demo?")) return;
    saveDemoChallenges(createDemoChallenges());
    setFilter("all");
    setError("");
    setNotice("Demo reset. Aviel's sample invitation is ready.");
  }
  return <div className="app-shell">
    <a className="skip-link" href="#main">Skip to challenges</a>
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="Rally home"><span className="brand-mark">
          <Flag size={22} strokeWidth={2.5} />
        </span>rally<span className="brand-period">.</span></Link>
      <p className="nav-caption">YOUR PLAYGROUND</p>
      <nav aria-label="Main navigation">
        <a className="nav-item selected" href="#main" aria-current="page"><LayoutGrid size={19} />The arena<ArrowUpRight size={16} className="nav-arrow" /></a>
        <a className="nav-item" href="#how-it-works"><FlaskConical size={19} />Inside the demo</a>
      </nav>
      <div className="circle-section">
        <p className="nav-caption">YOUR DEMO CIRCLE <span>02</span></p>
        {(Object.keys(PEOPLE) as UserId[]).map(id => <div className="circle-person" key={id}>
          <Avatar id={id} />
          <div>
            <strong>
              {PEOPLE[id].name}
            </strong>
            <span>
              {id === userId ? "Current demo profile" : "Demo friend"}
            </span>
          </div>
        </div>)}
      </div>
      <div className="sidebar-bottom">
        <div className="milestone-note">
          <span className="tiny-label">MILESTONE 01</span>
          <strong>Small start.<br />Something real.</strong>
          <p>Create an invitation.<br />See both sides of it.</p>
          <div className="progress-track" aria-hidden="true">
            <span />
          </div>
        </div>
        <button className="reset-button" onClick={resetDemo} disabled={!demo}><RotateCcw size={14} /> Reset local demo</button>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <span className="breadcrumb">YOUR CIRCLE <span>/</span> <strong>THE ARENA</strong></span>
        <div className="profile-control">
          <span className="demo-indicator"><span />LOCAL DEMO</span>
          <div className="profile-switch" role="group" aria-label="Demo profile">
            {(Object.keys(PEOPLE) as UserId[]).map(id => <button key={id} onClick={() => switchProfile(id)} aria-pressed={userId === id} className={userId === id ? "current" : ""}>
              {PEOPLE[id].name}
            </button>)}
          </div>
        </div>
      </header>
      <main id="main" className="main-content">
        <section className="hero" aria-labelledby="page-title">
          <div>
            <div className="eyebrow"><span /> A LITTLE FRIENDLY COMPETITION</div>
            <h1 id="page-title">Good friends.<br />Great rivalries<span>.</span></h1>
            <p>Give your group chat something to talk about.<br className="desktop-break" /> Pick a challenge. Invite a friend. You&apos;re on.</p>
          </div>
          <button className="primary-button hero-button" onClick={focusComposer} disabled={!demo}><Plus size={18} /> New challenge</button>
          <div className="hero-art" aria-hidden="true">
            <div className="art-ring ring-one" />
            <div className="art-ring ring-two" />
            <div className="art-card art-card-back">
              <Flag size={29} />
            </div>
            <div className="art-card art-card-front">
              <Layers3 size={45} strokeWidth={1.5} />
              <span>CHALLENGE ACCEPTED</span>
            </div>
            <span className="art-spark spark-one">✳</span>
            <span className="art-spark spark-two">+</span>
          </div>
        </section>
        <div className="stats-strip" aria-label="Challenge overview">
          <Stat label="Active challenges" value={active.length} icon={<Flag size={19} />} />
          <Stat label="Invites for you" value={invitations.length} icon={<Clock3 size={19} />} />
          <Stat label="Friends in your circle" value={1} icon={<Users size={19} />} />
        </div>
        <div className="demo-explainer">
          <FlaskConical size={16} />
          <p><strong>You&apos;re trying the first building block.</strong> Profiles are simulated. Challenges save in this browser. Real accounts are available on the home page.</p>
        </div>
        <div className="message-slot">
          <p role="status" className="success-message">
            {notice}
          </p>
          {error && <p role="alert" className="error-message">
            {error}
          </p>}
          {demo?.storageWarning && <p role="alert" className="error-message">
            {demo.storageWarning}
          </p>}
        </div>
        <div className="dashboard-grid">
          <section className="challenge-section" aria-labelledby="challenges-heading">
            <div className="section-heading">
              <h2 id="challenges-heading">Your challenges <span>
                  {myChallenges.length}
                </span></h2>
              <span className="subtle-label">A little less talk. A little more game.</span>
            </div>
            <div className="filter-row" role="group" aria-label="Filter challenges">
              {([{
                id: "all",
                label: "All challenges"
              }, {
                id: "your-turn",
                label: "Your turn"
              }, {
                id: "active",
                label: "Active"
              }] as const).map(tab => <button key={tab.id} aria-pressed={filter === tab.id} onClick={() => setFilter(tab.id)} className={filter === tab.id ? "filter active-filter" : "filter"}>
                {tab.label}
                {tab.id === "your-turn" && invitations.length > 0 && <span>
                  {invitations.length}
                </span>}
              </button>)}
            </div>
            {!demo ? <div className="empty-state" role="status">Loading your local demo…</div> : visible.length === 0 ? <div className="empty-state">
              <span className="empty-icon">
                <Flag size={25} />
              </span>
              <h3>
                {filter === "your-turn" ? "You're all caught up." : filter === "active" ? "The arena is warming up." : "Start a friendly rivalry."}
              </h3>
              <p>
                {filter === "your-turn" ? "New invitations will show up here." : "Send a challenge, then switch profiles to accept it."}
              </p>
              <button className="text-button" onClick={focusComposer}>Create a challenge <ArrowRight size={16} /></button>
            </div> : <div className="challenge-list">
              {visible.map(item => <ChallengeCard key={item.id} challenge={item} userId={userId} onRespond={respond} />)}
            </div>}
            <p className="section-footnote"><span /> Good competition starts with clear rules.</p>
          </section>
          <aside className="right-column">
            <section className="composer" aria-labelledby="composer-heading">
              <div className="composer-heading">
                <span className="icon-tile">
                  <Plus size={20} />
                </span>
                <span className="tiny-label">MAKE THE FIRST MOVE</span>
              </div>
              <h2 id="composer-heading">Call your friend out.</h2>
              <p className="composer-intro">The friendly kind, of course.</p>
              <form onSubmit={sendChallenge}>
                <span className="field-label">CHALLENGE A FRIEND</span>
                <div className="friend-picker">
                  <Avatar id={friendId} />
                  <strong>
                    {PEOPLE[friendId].name}
                  </strong>
                  <span>Demo friend</span>
                </div>
                <span className="field-label">THE CHALLENGE <span>01 AVAILABLE</span></span>
                <div className="template-picker">
                  <Layers3 size={23} />
                  <div>
                    <strong>
                      {CUP_TOWER.title}
                    </strong>
                    <span>Five cups. Three seconds. Steady hands.</span>
                  </div>
                  <Check size={17} />
                </div>
                <label className="field-label" htmlFor="challenge-note">ADD A FRIENDLY NOTE <span>OPTIONAL</span></label>
                <textarea ref={noteInput} id="challenge-note" value={note} onChange={event => setNote(event.target.value)} maxLength={120} rows={3} placeholder="Think you can beat me at this?" />
                <button className="primary-button send-button" type="submit" disabled={!demo}>Send to {PEOPLE[friendId].name}<ArrowUpRight size={18} /></button>
                <p className="form-hint">Bragging rights start with an invitation.</p>
              </form>
            </section>
            <section className="how-card" id="how-it-works" aria-labelledby="how-heading">
              <span className="tiny-label">UNDER THE HOOD</span>
              <h3 id="how-heading">One step at a time.</h3>
              <ol>
                <li>
                  <span>01</span>
                  <div>
                    <strong>Send & accept</strong>
                    <p>This milestone. Try both demo profiles.</p>
                  </div>
                  <Check size={15} />
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <strong>Real accounts</strong>
                    <p>Private challenges in a shared database.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <strong>Show the proof</strong>
                    <p>Video uploads and evaluated AI review.</p>
                  </div>
                </li>
              </ol>
            </section>
          </aside>
        </div>
        <footer className="page-footer">
          <span>Made for your circle.</span>
          <span>RALLY / LOCAL PROTOTYPE 0.1</span>
        </footer>
      </main>
    </div>
  </div>;
}
function Avatar({
  id
}: {
  id: UserId;
}) {
  return <span aria-hidden="true" className={`avatar avatar-${id}`}>
    {PEOPLE[id].initials}
  </span>;
}
function Stat({
  label,
  value,
  icon
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return <div className="stat">
    <span className="stat-icon">
      {icon}
    </span>
    <div>
      <strong>
        {value.toString().padStart(2, "0")}
      </strong>
      <span>
        {label}
      </span>
    </div>
  </div>;
}
function ChallengeCard({
  challenge,
  userId,
  onRespond
}: {
  challenge: Challenge;
  userId: UserId;
  onRespond: (id: string, response: "accept" | "decline" | "cancel") => void;
}) {
  const incoming = challenge.opponentId === userId;
  const friendId = (incoming ? challenge.challengerId : challenge.opponentId) as UserId;
  const actionable = incoming && challenge.status === "pending";
  const statusLabel = challenge.status === "cancelled" ? "Cancelled" : challenge.status === "active" ? "Challenge on" : challenge.status === "declined" ? "Declined" : actionable ? "Your move" : "Invite sent";
  return <article className="challenge-card">
    <div className="card-topline">
      <div className="card-person">
        <Avatar id={friendId} />
        <div>
          <strong>
            {incoming ? `${PEOPLE[friendId].name} challenged you` : `You challenged ${PEOPLE[friendId].name}`}
          </strong>
          <span>{new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric"
            }).format(new Date(challenge.createdAt))} · Your circle</span>
        </div>
      </div>
      <span className={`status-badge status-${challenge.status}`}>
        {challenge.status === "active" ? <Check size={12} /> : <span />}
        {statusLabel}
      </span>
    </div>
    <div className="challenge-card-body">
      <span className="challenge-illustration" aria-hidden="true">
        <Layers3 size={36} strokeWidth={1.5} />
      </span>
      <div>
        <span className="tiny-label">STEADY HANDS CLUB</span>
        <h3>
          {CUP_TOWER.title}
        </h3>
        <p>
          {CUP_TOWER.description}
        </p>
      </div>
    </div>
    {challenge.note && <blockquote>“{challenge.note}”</blockquote>}
    <div className="card-bottomline">
      {actionable ? <><span><Clock3 size={14} /> Your friend is waiting.</span><div className="response-buttons">
        <button className="decline-button" onClick={() => onRespond(challenge.id, "decline")}>Decline</button>
        <button className="primary-button accept-button" onClick={() => onRespond(challenge.id, "accept")}>Accept challenge<ArrowRight size={15} /></button>
      </div></> : <p>
        {challenge.status === "active" ? "You're both in. Video submissions arrive in a later milestone." : (challenge.status === "declined" || challenge.status === "cancelled") ? "This invitation is closed. A new challenge is always an option." : `Waiting for ${PEOPLE[friendId].name} to accept. Switch demo profiles to respond.`}
      </p>}
      {!incoming && challenge.status === "pending" && <button className="decline-button" onClick={() => onRespond(challenge.id, "cancel")}>Cancel invitation</button>}
    </div>
  </article>;
}
