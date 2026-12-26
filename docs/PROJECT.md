# Project brief

## Purpose

Learn to build, direct AI agents, debug, and verify software through a friends-challenge app. The long-term deliverable is a deployed project the owner can explain in an internship interview. The hackathon on the upcoming 15th is a checkpoint; the exact month was not specified and is not a deadline imposed by the code.

Working name: **Rally**. Repository folder: `friend-challenges`. Both can change. The initial challenge is a five-cup tower because its criteria can be made explicit and tested with low-risk recordings. It is a proposed starting template, not a validated AI capability.

## Current milestone: local challenge invitations

Acceptance criteria:

- Two visibly simulated profiles: Braydon and Aviel.
- A participant can invite the other profile to the five-cup tower challenge with an optional note of up to 120 characters.
- Every invitation starts pending. Only its recipient can accept or decline it through the domain function.
- Acceptance makes it active; decline makes it declined. Either response closes the pending invitation.
- The sender cannot answer their own invitation. An answered invitation cannot be answered again.
- The UI provides all-challenges, your-turn, and active filters.
- Changes survive a refresh in the same browser, and other tabs receive storage updates.
- Invalid stored data does not crash the page. Storage-write failures show an explanation while keeping this tab usable.
- Responsive layout, keyboard-operable controls, form labels, and visible feedback.

Challenge states:

| Current state | Action | Actor | New state |
| --- | --- | --- | --- |
| pending | accept | recipient | active |
| pending | decline | recipient | declined |
| pending | either response | sender or unknown identity | rejected |
| active or declined | either response | anyone | rejected |

## Decisions

1. **One repository, one Next.js app.** A separate Python service is unnecessary for this milestone. We can add a background worker if video processing later requires it.
2. **Local demo first.** No paid services or credentials needed to understand the interaction. This trades away genuine multiuser identity, access control, and cross-device persistence. The UI explicitly describes this limitation.
3. **Domain rules outside the UI.** Rules are testable without rendering components and can be reused behind a server boundary later. Reusing code alone does not make it secure; the server must derive the actor from a verified session.
4. **Validate persisted data.** TypeScript does not validate runtime JSON. Version and shape checks protect the demo against stale or malformed localStorage.
5. **No AI claim before evaluation.** Record successful, unsuccessful, and ambiguous clips, label them manually, and measure false accepts, false rejects, review rate, latency, and cost before choosing automatic behavior.

## Roadmap

| Milestone | Observable outcome |
| --- | --- |
| 1: invitations | Create, view, accept, decline, and retain local challenges |
| 2: real identity and persistence | Two real accounts use a shared database; unauthorized access is denied |
| 3: private video evidence | Participants upload short restricted-access clips with explicit size and retention rules |
| 4: evaluated AI assistance | One template is reviewed against explicit criteria; unclear clips need human review |
| 5: delivery | Deployment, user feedback, measured results, and a short reproducible demo |

Future questions include evidence criteria, disputes, deadlines, result finalization, and upload failure recovery. Do not implement these ahead of the agreed milestone.
