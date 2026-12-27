import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { hookExample } from "#/tests/support/hook-example.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/HoldAndShareHooksSection.tsx"));

const sectionId = "hold-and-share-hooks";

const storages = [
  {
    hook: "writeLocalStorageValue and removeLocalStorageValue",
    kept: "greeting",
    first: "Good morning",
  },
  {
    hook: "writeSessionStorageValue and removeSessionStorageValue",
    kept: "draft",
    first: "An empty page",
  },
] as const;

describe("the hold and share hooks on a freshly hydrated page", () => {
  test("createHoldRepeat runs again and again from one call until its callback or a stop ends it", async ({
    hydrated,
  }) => {
    const hook = "createHoldRepeat";
    await focusOn(hydrated, sectionId, hook);
    const { example, press, reads } = hookExample(hydrated, sectionId, hook);
    const filled = () =>
      example
        .getByRole("status", { name: "Filled, full at 10", exact: true })
        .textContent()
        .then(Number);

    await reads("Filled, full at 10", "0");
    await caption(hydrated, hook, "Before: the glass is empty.");
    await press("Fill the glass");
    await reads("The tap", "filling");
    await reads("Filled, full at 10", "10");
    await reads("The tap", "stopped");
    await caption(
      hydrated,
      hook,
      "After one press: it filled faster and faster, and stopped at 10.",
    );
    await press("Fill the glass");
    await press("Stop");
    await reads("The tap", "stopped");
    expect(await filled()).toBeLessThan(10);
    await caption(hydrated, hook, "After Stop: the glass is not full.");
  });

  test("createHoldRepeatHandlers changes a quantity while a button is held by the mouse or a key, and by one alone without an interval", async ({
    hydrated,
  }) => {
    const hook = "createHoldRepeatHandlers";
    await focusOn(hydrated, sectionId, hook);
    const { page, button, field, press, reads } = hookExample(hydrated, sectionId, hook);
    const quantity = () => field("Quantity").inputValue().then(Number);

    await caption(hydrated, hook, "Before: the quantity is 1.");
    await button("One more").hover();
    await page.mouse.down();
    await expect.poll(quantity).toBeGreaterThan(5);
    await page.mouse.up();
    await reads("Holds that ended", "1");
    const held = await quantity();
    await caption(hydrated, hook, `After One more is held with the mouse: ${held}.`);
    await button("One fewer").focus();
    await page.keyboard.down("Enter");
    await expect.poll(quantity).toBe(0);
    await page.keyboard.up("Enter");
    await reads("Holds that ended", "2");
    await caption(hydrated, hook, "After One fewer is held with Enter: back to 0.");
    await field("Repeat while a button is held").uncheck();
    await press("One more");
    await reads("Holds that ended", "3");
    expect(await quantity()).toBe(1);
    await caption(hydrated, hook, "With no interval: one press adds one.");
  });

  test("createBroadcastChannel brings a message to the others on its channel, not to one on another channel or closed", async ({
    hydrated,
  }) => {
    const hook = "createBroadcastChannel";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field } = hookExample(hydrated, sectionId, hook);

    await reads("Channel of Aya", "dining room");
    await reads("Last message to Ren", "none yet");
    await caption(hydrated, hook, "Before: Aya and Ren are on one channel, with no message yet.");
    await field("Message from Aya").fill("Dinner is ready");
    await press("Send from Aya");
    await reads("Last message to Ren", "Dinner is ready");
    await reads("Last message to Aya", "none yet");
    await caption(hydrated, hook, "After Aya sends: Ren has the message, and Aya does not.");
    await field("Move Aya to the kitchen channel").check();
    await reads("Channel of Aya", "kitchen");
    await field("Message from Aya").fill("More rice?");
    await press("Send from Aya");
    await field("Move Aya to the kitchen channel").uncheck();
    await reads("Channel of Aya", "dining room");
    await field("Message from Ren").fill("Coming");
    await press("Send from Ren");
    await reads("Last message to Aya", "Coming");
    await reads("Last message to Ren", "Dinner is ready");
    await press("Close Ren");
    await reads("Channel of Ren", "closed");
    await caption(hydrated, hook, "After a message on another channel: Ren never had it.");
  });

  for (const { hook, kept, first } of storages) {
    test(`${hook} change what is stored and what a hook that follows the key shows`, async ({
      hydrated,
    }) => {
      await focusOn(hydrated, sectionId, hook);
      const { press, reads, field } = hookExample(hydrated, sectionId, hook);
      const follows = `A hook that follows the ${kept}`;

      await reads(follows, first);
      await caption(hydrated, hook, `Before: the hook shows its default, ${first}.`);
      await field(`New ${kept}`).fill("Happy new year");
      await press(`Save the ${kept}`);
      await reads(follows, "Happy new year");
      await press(`Read the ${kept}`);
      await reads("Stored when last read", "Happy new year");
      await caption(hydrated, hook, "After a write with no hook: stored, and the hook shows it.");
      await press(`Forget the ${kept}`);
      await reads(follows, first);
      await press(`Read the ${kept}`);
      await reads("Stored when last read", "nothing");
      await caption(hydrated, hook, "After a removal: nothing is stored, and the default is back.");
    });
  }
});
