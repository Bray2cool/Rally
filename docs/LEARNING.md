# Milestone 1: understand the invitation

## What happens when you click Send?

1. React calls the form's `sendChallenge` handler in `challenge-dashboard.tsx`.
2. `createChallenge` in `challenges.ts` validates the participants and note, creates an ID and timestamp, and returns a pending challenge.
3. `saveDemoChallenges` in `demo-storage.ts` serializes the list into localStorage and notifies subscribers.
4. React's `useSyncExternalStore` sees the new snapshot. The dashboard renders the updated cards and counts.

There is no network request in this milestone. The apparent identity comes from a local control. Later, a real session will provide the identity and the database will enforce permissions.

## Three ideas to be able to explain

**State:** Data that determines what the app displays. `userId`, the selected filter, and the note are React state. The challenge list is in an external browser-backed store.

**Transition:** A permitted change from one state to another. Pending can become active or declined. The domain function checks the actor and current state before allowing the transition. It returns a new object, leaving the original unchanged.

**Persistence:** Saving data outside a component's temporary memory. localStorage survives a refresh in this browser. A shared database is needed for cross-device data and real multiuser behavior.

## First understanding check

Why would hiding the Accept button from the sender fail to secure a real app if the backend accepted any user ID supplied by the browser?

Try answering in your own words. We will trace the trust boundary together.

## Your first ownership exercise

Add **Cancel invitation** for the sender while a challenge is pending. Before asking an agent to implement it, write the acceptance criteria yourself.

Things to decide:

- What status represents a cancelled invitation?
- Who can cancel, and at what point?
- What happens when someone tries to accept a cancelled invitation?
- How should cancelled invitations appear in the list?
- How will stored-data validation handle the new status?

Start with tests for the permission boundary and the closed-invitation case. Run them to observe the failure, implement the change, then run `npm run check`. Ask for hints or a walkthrough before a complete solution if you want to practice implementing it yourself.

## Agent task template

```text
Goal:
The exact behavior I want:
Files or context to inspect:
Constraints and what is outside scope:
Acceptance criteria:
How to verify the change:

Read AGENTS.md first. Explain the approach, keep the change bounded,
and report which checks actually ran and what remains uncertain.
```

Before merging an agent's changes, be able to explain the behavior, the most important function, one failure case, and the evidence that it works. Ask the agent to walk you through anything you cannot yet explain.
