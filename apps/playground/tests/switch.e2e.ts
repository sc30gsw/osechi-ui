import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import {
  switchHoursSent,
  type switchLooks,
  switchNames,
  switchSectionId,
  switchTitles,
  type switchToggles,
} from "#/src/sections/switch-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { moving } from "#/tests/support/moving.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SwitchSection.tsx"));

const component = "Switch";

function partsOf(page: Page) {
  const section = inSection(page, switchSectionId);
  const input = (name: string) => section.getByRole("switch", { name, exact: true });
  const button = (name: (typeof switchLooks)[number]) =>
    section.getByRole("button", { name, exact: true });
  return {
    input,
    trackOf: (name: string) => input(name).locator(":scope + .osechi-Switch-track"),
    reset: section.getByRole("button", { name: "Bring the first state back", exact: true }),
    button,
    pressAndShowTheSwitch: async (name: (typeof switchToggles)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await input(switchNames.live).evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    flipLook: async (name: (typeof switchLooks)[number]) => {
      await button(name).click();
      await input(switchNames.night).evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    titled: (title: string) => section.getByTitle(title, { exact: true }),
    sentHours: () => section.locator(`#${switchHoursSent}`).inputValue(),
    text: (name: "Asked for" | "Chosen") =>
      section.getByRole("status", { name, exact: true }).textContent(),
    message: (text: string) => section.getByText(text, { exact: true }),
  };
}

describe("the switches of the playground", () => {
  test("a press reaches the app and stays only when the app takes it, and each button after the switches changes the switch", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, switchSectionId, component);
    const page = playwrightPage(hydrated);
    const { input, trackOf, pressAndShowTheSwitch, text, message } = partsOf(page);
    const live = input(switchNames.live);
    const track = trackOf(switchNames.live);
    const thumb = track.locator(".osechi-Switch-thumb");
    const ground = () => track.evaluate((element) => getComputedStyle(element).backgroundColor);
    const place = async () =>
      ((await track.boundingBox())?.x ?? 0) -
      ((await message(switchNames.live).boundingBox())?.x ?? 0);
    const thumbFromTheStart = async () =>
      ((await thumb.boundingBox())?.x ?? 0) - ((await track.boundingBox())?.x ?? 0);

    const start = await thumbFromTheStart();
    await caption(browser, component, "Press: before. The switch is off.");
    await live.click();
    await expect.poll(() => text("Asked for")).toBe("on");
    expect(await live.isChecked()).toBe(true);
    await expect.poll(thumbFromTheStart).toBeGreaterThan(start + 10);
    await caption(browser, component, "Press: after. The app took it, and the thumb moved.");

    await live.press("Space");
    await expect.poll(() => live.isChecked()).toBe(false);
    await live.press("Space");
    await expect.poll(() => live.isChecked()).toBe(true);
    await caption(browser, component, "Space: it went off and on again.");

    await pressAndShowTheSwitch("Refuse the change");
    await live.click();
    await expect.poll(() => text("Asked for")).toBe("off");
    await expect.poll(() => live.isChecked()).toBe(true);
    await caption(browser, component, "Refuse: the app was asked to turn it off, and it stays on.");
    await pressAndShowTheSwitch("Refuse the change");

    await pressAndShowTheSwitch("Make it read-only");
    await live.click();
    expect(await live.isChecked()).toBe(true);
    await caption(browser, component, "Read-only: a press changes nothing.");
    await pressAndShowTheSwitch("Make it read-only");

    await pressAndShowTheSwitch("Turn it off");
    await expect.poll(() => live.isDisabled()).toBe(true);
    await caption(browser, component, "Disabled: the switch and its label are half as strong.");
    await pressAndShowTheSwitch("Turn it off");

    await pressAndShowTheSwitch("Show its error");
    await expect.poll(() => live.getAttribute("aria-invalid")).toBe("true");
    expect(await message("The network is out of reach").isVisible()).toBe(true);
    await caption(browser, component, "Error: a message shows under the description.");
    await pressAndShowTheSwitch("Show its error");

    expect(await place()).toBeLessThan(0);
    await pressAndShowTheSwitch("Put its label at the left");
    await expect.poll(place).toBeGreaterThan(0);
    await caption(browser, component, "Label: it now stands before the track.");
    await pressAndShowTheSwitch("Put its label at the left");

    const dot = () =>
      thumb.evaluate((element) =>
        getComputedStyle(element, "::before").getPropertyValue("content"),
      );
    expect(await dot()).toBe("none");
    await pressAndShowTheSwitch("Put a dot in the thumb");
    await expect.poll(dot).not.toBe("none");
    await caption(browser, component, "Dot: the thumb has one in the colour of the track.");
    await pressAndShowTheSwitch("Put a dot in the thumb");

    const accent = await ground();
    await pressAndShowTheSwitch("Colour it green");
    await expect.poll(ground).not.toBe(accent);
    await caption(browser, component, "Colour: the track is green.");
    await pressAndShowTheSwitch("Colour it green");

    const width = async () => (await track.boundingBox())?.width ?? 0;
    const small = await width();
    await pressAndShowTheSwitch("Enlarge it");
    await expect.poll(width).toBeGreaterThan(small);
    await caption(browser, component, "Size: the switch went from sm to xl.");
    await pressAndShowTheSwitch("Enlarge it");
  });

  test("a group keeps the order of the presses and stops at its limit, and a form reset brings back the switch's own state and its label alone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, switchSectionId, component);
    const { input, trackOf, reset, pressAndShowTheSwitch, text } = partsOf(
      playwrightPage(hydrated),
    );
    const ownLabel = () => trackOf(switchNames.own).innerText();

    await caption(browser, component, "Group: before. Orders is on.");
    await input("New dishes").click();
    await expect.poll(() => text("Chosen")).toBe("Orders, New dishes");
    await pressAndShowTheSwitch("Take two topics at most");
    await expect.poll(() => input("Events").isDisabled()).toBe(true);
    await caption(browser, component, "Limit: two are on, so Events cannot be pressed.");
    await input("Orders").click();
    await expect.poll(() => text("Chosen")).toBe("New dishes");
    expect(await input("Events").isDisabled()).toBe(false);
    await caption(browser, component, "Orders is off, and Events can be pressed again.");

    expect(await ownLabel()).toBe("ON");
    await input(switchNames.own).click();
    await expect.poll(ownLabel).toBe("OFF");
    await reset.click();
    await expect.poll(ownLabel).toBe("ON");
    const states = Promise.all(
      [switchNames.own, switchNames.held, "New dishes", "Orders"].map((name) =>
        input(name).isChecked(),
      ),
    );
    expect(await states).toEqual([true, true, true, false]);
    await caption(
      browser,
      component,
      "Reset: the switch's own first state is back, and what the app and the group hold stays.",
    );
  });

  test("a switch of its own takes its corners and its icon, and a group of its own joins what it sends and hands down its size and its locks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, switchSectionId, component);
    const { input, trackOf, flipLook, titled, sentHours } = partsOf(playwrightPage(hydrated));
    const track = trackOf(switchNames.night);
    const corner = () => track.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
    const tall = async () => (await trackOf("Morning").boundingBox())?.height ?? 0;

    expect(await titled(switchTitles.night).getByRole("switch").count()).toBe(1);
    expect(await titled(switchTitles.hours).getByRole("switch").count()).toBe(3);
    expect(await corner()).not.toBe("0px");
    await caption(browser, component, "Looks: before. The track is round.");
    await flipLook("Square its corners");
    await expect.poll(corner).toBe("0px");
    await flipLook("Put a tick in the thumb");
    await expect.poll(() => track.locator("svg").count()).toBe(1);
    await caption(browser, component, "Looks: after. The corners are square, with a tick inside.");

    expect(await sentHours()).toBe("Evening");
    await input("Morning").click();
    await expect.poll(sentHours).toBe("Evening + Morning");
    await caption(browser, component, "Hours: Morning joined Evening in what a form sends.");
    const small = await tall();
    await flipLook("Enlarge the hours");
    await expect.poll(tall).toBeGreaterThan(small);
    await caption(browser, component, "Size: the group made each of its switches larger.");
    await flipLook("Lock the hours");
    await input("Weekend").click();
    expect(await sentHours()).toBe("Evening + Morning");
    await flipLook("Turn the hours off");
    await expect.poll(() => input("Weekend").isDisabled()).toBe(true);
    await caption(browser, component, "Locked, then off: no press changes the hours.");
  });

  test("a switch on a light colour takes dark text, and white text once the app turns autoContrast off", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, switchSectionId, component);
    const { trackOf, flipLook, button } = partsOf(playwrightPage(hydrated));
    const track = trackOf(switchNames.night);
    const drawn = () =>
      track.evaluate((element) => {
        const colourOf = (part: string, property: "color" | "backgroundColor") => {
          const found = element.querySelector(`.osechi-Switch-${part}`);
          return found === null ? "none" : getComputedStyle(found)[property];
        };
        return [colourOf("thumb", "backgroundColor"), colourOf("trackLabel", "color")];
      });
    const white = "rgb(255, 255, 255)";
    const shown = { image: "switch-auto-contrast", parts: [track, button("Keep its text white")] };

    await flipLook("Colour it yellow");
    await expect.poll(async () => (await drawn()).includes(white)).toBe(false);
    await expect.poll(() => moving(track)).toBe(false);
    await caption(
      browser,
      component,
      "押す前：autoContrast はオン。明るい黄色の上で、つまみと ON の文字は濃い色になる。",
      shown,
    );
    await flipLook("Keep its text white");
    await expect.poll(drawn).toEqual([white, white]);
    await expect.poll(() => moving(track)).toBe(false);
    await caption(
      browser,
      component,
      "押した後：autoContrast はオフ。つまみと ON の文字は、いつも白になる。",
      shown,
    );
  });

  test("a press before the page hydrates stays on a switch of its own, label included, and a switch the app or a group holds shows what they hold", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const scripts = Promise.withResolvers<void>();
    await page.route(/\.js(?:\?|$)/, async (route) => {
      await scripts.promise;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    const { input, trackOf, pressAndShowTheSwitch, text } = partsOf(page);
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
    const names = [switchNames.own, switchNames.live, "New dishes", "Orders"];
    for (const name of names.slice(0, 3)) await input(name).click();
    const states = () => Promise.all(names.map((name) => input(name).isChecked()));
    expect(await states(), "before").toEqual([false, true, true, true]);
    expect(await isHydrated(), "hydrated").toBe(false);
    scripts.resolve();
    await expect.poll(isHydrated).toBe(true);
    await expect.poll(states).toEqual([false, false, false, true]);
    await expect.poll(() => trackOf(switchNames.own).innerText()).toBe("OFF");
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, switchSectionId, component);
    await caption(browser, component, "Hydrated: the switch of its own kept the early press.");
    await input("New dishes").click();
    await expect.poll(() => text("Chosen")).toBe("Orders, New dishes");
    await pressAndShowTheSwitch("Turn it off");
    await expect.poll(() => input(switchNames.live).isDisabled()).toBe(true);
    await caption(browser, component, "The group and the button after it respond.");
  });
});
