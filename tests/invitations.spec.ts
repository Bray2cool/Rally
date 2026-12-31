import { test, expect, type Page } from "@playwright/test";

async function signIn(page: Page, name: string) {
  await page.goto("/");
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  const popup = await popupPromise;
  // These IDs are provided by the Firebase Auth emulator's local account picker.
  // This never signs into a real Google account or sends real credentials.
  const addAccount = popup.getByRole("button", { name: "Add new account" });
  await expect(addAccount).toBeVisible();
  // The emulator renders the picker before its inline click handlers are ready.
  // Wait for this actual document's scripts, rather than clicking inert markup.
  await popup.waitForLoadState("domcontentloaded");
  await addAccount.click();
  await popup
    .locator("#email-input")
    .fill(`${name.toLowerCase()}-${Date.now()}@example.test`);
  await popup.locator("#display-name-input").fill(name);
  await popup.locator("#sign-in").click();
  await expect(page.locator("#my-code")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send invitation", exact: true }),
  ).toBeEnabled();
  return page.locator("#my-code").inputValue();
}

test("demo sender can cancel; recipient cannot answer; cancellation survives refresh on mobile", async ({
  page,
}) => {
  await page.goto("/demo");
  await page
    .getByLabel("ADD A FRIENDLY NOTE")
    .fill("Demo cancellation exercise");
  await page.getByRole("button", { name: "Send to Aviel" }).click();
  const card = page
    .getByRole("article")
    .filter({ hasText: "Demo cancellation exercise" });
  await card.getByRole("button", { name: "Cancel invitation" }).click();
  await expect(card.getByText("Cancelled", { exact: true })).toBeVisible();
  await page
    .getByRole("group", { name: "Demo profile" })
    .getByRole("button", { name: "Aviel" })
    .click();
  await expect(
    card.getByRole("button", { name: "Accept challenge" }),
  ).toHaveCount(0);
  await page.reload();
  await expect(card.getByText("Cancelled", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("separate real emulator accounts share invitations, cancellation, acceptance, and decline", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [alice, bob, outsider] = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    const aliceCode = await signIn(alice, "Alice");
    const bobCode = await signIn(bob, "Bob");
    await signIn(outsider, "Outsider");

    async function send(note: string) {
      await alice.getByLabel("FRIEND'S CODE").fill(bobCode);
      await alice.getByLabel("FRIENDLY NOTE").fill(note);
      await alice
        .getByRole("button", { name: "Send invitation", exact: true })
        .click();
      await expect(
        alice.getByText("Invitation sent to Bob.", { exact: true }),
      ).toBeVisible();
      await expect(
        bob.getByRole("article").filter({ hasText: note }),
      ).toBeVisible();
    }

    await alice.getByLabel("FRIEND'S CODE").fill("missing-friend-code");
    await alice
      .getByRole("button", { name: "Send invitation", exact: true })
      .click();
    await expect(
      alice.getByRole("alert").filter({ hasText: "Friend code not found" }),
    ).toBeVisible();

    await send("Live cancellation check");
    const cancelledByAlice = alice
      .getByRole("article")
      .filter({ hasText: "Live cancellation check" });
    const cancelledForBob = bob
      .getByRole("article")
      .filter({ hasText: "Live cancellation check" });
    await expect(
      cancelledByAlice.getByRole("button", { name: "Accept challenge" }),
    ).toHaveCount(0);
    await expect(
      cancelledForBob.getByRole("button", { name: "Cancel invitation" }),
    ).toHaveCount(0);
    await cancelledByAlice
      .getByRole("button", { name: "Cancel invitation" })
      .click();
    await expect(
      cancelledForBob.getByText("Cancelled", { exact: true }),
    ).toBeVisible();
    await expect(
      cancelledForBob.getByRole("button", { name: "Accept challenge" }),
    ).toHaveCount(0);

    await send("Live acceptance check");
    await bob
      .getByRole("article")
      .filter({ hasText: "Live acceptance check" })
      .getByRole("button", { name: "Accept challenge" })
      .click();
    await expect(
      alice
        .getByRole("article")
        .filter({ hasText: "Live acceptance check" })
        .getByText("Challenge on", { exact: true }),
    ).toBeVisible();

    await send("Live decline check");
    await bob
      .getByRole("article")
      .filter({ hasText: "Live decline check" })
      .getByRole("button", { name: "Decline", exact: true })
      .click();
    await expect(
      alice
        .getByRole("article")
        .filter({ hasText: "Live decline check" })
        .getByText("Declined", { exact: true }),
    ).toBeVisible();

    await expect(outsider.getByRole("article")).toHaveCount(0);
    await bob.reload();
    await expect(bob.locator("#my-code")).toHaveValue(bobCode);
    await expect(bob.getByRole("article")).toHaveCount(3);
    await alice.getByRole("button", { name: "Sign out" }).click();
    await expect(
      alice.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();
    await expect(alice.getByRole("article")).toHaveCount(0);
    await expect(alice.locator("#my-code")).toHaveCount(0);
    expect(aliceCode).not.toBe(bobCode);
    await bob.setViewportSize({ width: 390, height: 844 });
    expect(
      await bob.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
