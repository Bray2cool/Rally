import assert from "node:assert/strict";
import test from "node:test";
import { createChallenge, parseStoredChallenges } from "./challenges.ts";
import { readDemoSnapshot, readServerSnapshot, saveDemoChallenges, STORAGE_KEY, subscribeToDemo } from "./demo-storage.ts";

test("browser persistence, recovery, and subscriptions", async (suite) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const events = new EventTarget();
  let stored: string | null = null;
  let readFails = false;
  let writeFails = false;
  const browser = {
    localStorage: {
      getItem: () => { if (readFails) throw new Error("Storage blocked"); return stored; },
      setItem: (_key: string, value: string) => { if (writeFails) throw new Error("Storage full"); stored = value; },
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };
  Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
  const keepSubscribed = subscribeToDemo(() => {});
  const refreshFromStorage = () => events.dispatchEvent(Object.assign(new Event("storage"), { key: STORAGE_KEY }));

  try {
    await suite.test("server snapshot avoids browser-only storage", () => {
      assert.equal(readServerSnapshot(), null);
    });
    await suite.test("initial snapshots remain stable until something changes", () => {
      assert.equal(readDemoSnapshot(), readDemoSnapshot());
      assert.equal(readDemoSnapshot().challenges[0].id, "demo-invitation");
    });
    await suite.test("saving persists an empty list and notifies subscribers", () => {
      let notifications = 0;
      const unsubscribe = subscribeToDemo(() => notifications++);
      saveDemoChallenges([]);
      assert.equal(notifications, 1);
      assert.deepEqual(parseStoredChallenges(stored!), []);
      assert.deepEqual(readDemoSnapshot().challenges, []);
      unsubscribe();
      saveDemoChallenges([]);
      assert.equal(notifications, 1);
    });
    await suite.test("an update from another tab replaces the in-memory snapshot", () => {
      const incoming = createChallenge({ challengerId: "braydon", opponentId: "aviel", note: "From another tab" });
      stored = JSON.stringify({ version: 1, challenges: [incoming] });
      refreshFromStorage();
      assert.deepEqual(readDemoSnapshot().challenges, [incoming]);
    });
    await suite.test("corrupt data and blocked reads recover with a visible warning", () => {
      for (const blocked of [false, true]) {
        stored = "invalid JSON";
        readFails = blocked;
        refreshFromStorage();
        assert.equal(readDemoSnapshot().challenges[0].id, "demo-invitation");
        assert.match(readDemoSnapshot().storageWarning!, /could not be read/);
      }
      readFails = false;
    });
    await suite.test("failed writes retain usable temporary state without claiming a save", () => {
      writeFails = true;
      saveDemoChallenges([]);
      assert.deepEqual(readDemoSnapshot().challenges, []);
      assert.match(readDemoSnapshot().storageWarning!, /until you reload/);
      writeFails = false;
    });
  } finally {
    keepSubscribed();
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
