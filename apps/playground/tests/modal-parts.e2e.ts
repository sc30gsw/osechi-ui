import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ModalPartsSection.tsx"));

const component = "Modal.Root";

describe("a modal built from its parts in a freshly hydrated page", () => {
  test("opens as a modal dialog its title names, with its overlay and its Close button, and closes by that button and by Escape", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-parts", component);
    const page = playwrightPage(hydrated);
    const dialog = page.getByRole("dialog", { name: "Profile" });
    const content = page.locator("#modal-parts-portal [data-slot=dialog-content]");
    const isOpen = () => content.evaluate((node) => node.matches(":popover-open"));
    const opener = page.getByRole("button", { name: "Open profile" });
    const readout = page.getByText(/^The app records the profile as/);
    const nickname = page.locator("#modal-parts-portal input");

    await caption(browser, component, "Before (closed). The kept Nickname field is hidden.");
    expect(await isOpen()).toBe(false);
    expect(await nickname.count()).toBe(1);
    expect(await nickname.isVisible()).toBe(false);

    const closers: [string, () => Promise<void>][] = [
      [
        "its Close button",
        () => page.getByRole("button", { name: "Close profile", exact: true }).click(),
      ],
      ["the Escape key", () => page.keyboard.press("Escape")],
    ];
    for (const [way, close] of closers) {
      await opener.click();
      await expect.poll(isOpen).toBe(true);
      await caption(browser, component, `Close with ${way}: before (open).`);
      expect(await dialog.getAttribute("aria-modal")).toBe("true");
      expect(
        await content.evaluate((node) =>
          node.parentElement
            ?.querySelector("[data-slot=dialog-backdrop]")
            ?.matches(":popover-open"),
        ),
      ).toBe(true);
      expect(
        await page.getByRole("button", { name: "Close profile" }).getAttribute("data-size"),
      ).toBe("lg");
      await expect.poll(() => nickname.isVisible()).toBe(true);
      await expect.poll(() => readout.textContent()).toBe("The app records the profile as opened.");

      await close();
      await expect.poll(isOpen).toBe(false);
      await caption(browser, component, `Close with ${way}: after (closed).`);
      await expect.poll(() => readout.textContent()).toBe("The app records the profile as closed.");
    }
  });

  test("settings of Modal.Root and of Modal.Overlay change the modal built from parts", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-parts", component, [], "bottom");
    const page = playwrightPage(hydrated);
    const section = inSection(page, "modal-parts");
    const place = inSection(page, "modal-parts-portal");
    const content = place.locator("[data-slot=dialog-content]");
    const overlay = place.locator("[data-slot=dialog-backdrop]");
    const isOpen = () => content.evaluate((node) => node.matches(":popover-open"));
    const press = (button: string) =>
      section.getByRole("button", { name: button, exact: true }).click();
    const opens = async () => {
      await press("Open profile");
      await expect.poll(isOpen).toBe(true);
      await settled(page);
    };
    const look = async () => ({
      box: await content.evaluate((node) => {
        const { top, width } = node.getBoundingClientRect();
        return { top: Math.round(top), fills: width === document.documentElement.clientWidth };
      }),
      shadow: await content.evaluate((node) => getComputedStyle(node).boxShadow),
      dim: await overlay.evaluate((node) => getComputedStyle(node).backgroundColor),
      blur: await overlay.evaluate((node) => getComputedStyle(node).backdropFilter),
    });

    await opens();
    const before = await look();
    await caption(browser, component, "Before: in the middle of the page, over a light dim layer.");
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);

    const looks = ["Below the top", "Large shadow", "Dark overlay", "Blurred overlay"];
    for (const name of looks) await press(name);
    await opens();
    const after = await look();
    await caption(browser, component, `${looks.join(", ")}: after (on).`);
    expect(after.box.top).toBe(40);
    expect(after.shadow).not.toBe(before.shadow);
    expect(after.dim).not.toBe(before.dim);
    expect(before.blur).not.toContain("blur(8px)");
    expect(after.blur).toContain("blur(8px)");
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe(false);
    for (const name of looks) await press(name);

    await press("Full screen");
    await press("Stays on Escape");
    await opens();
    await page.keyboard.press("Escape");
    await settled(page);
    await caption(browser, component, "Full screen, Stays on Escape: after (on).");
    expect(await isOpen()).toBe(true);
    expect((await look()).box.fills).toBe(true);
    await place.getByRole("button", { name: "Close profile", exact: true }).click();
    await expect.poll(isOpen).toBe(false);
  });

  test("settings of Modal.Content, of its Close button and of the overlay change each part alone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-parts", component, [], "bottom");
    const page = playwrightPage(hydrated);
    const section = inSection(page, "modal-parts");
    const place = inSection(page, "modal-parts-portal");
    const content = place.locator("[data-slot=dialog-content]");
    const overlay = place.locator("[data-slot=dialog-backdrop]");
    const button = place.locator(".osechi-ModalCloseButton-root");
    const isOpen = () => content.evaluate((node) => node.matches(":popover-open"));
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const opens = async () => {
      await press("Open profile");
      await expect.poll(isOpen).toBe(true);
      await settled(page);
    };
    const closes = async () => {
      await page.keyboard.press("Escape");
      await expect.poll(isOpen).toBe(false);
    };
    const look = async () => ({
      corners: await content.evaluate((node) => getComputedStyle(node).borderTopLeftRadius),
      shadow: await content.evaluate((node) => getComputedStyle(node).boxShadow),
      button: await button.evaluate((node) => getComputedStyle(node).borderTopLeftRadius),
      icon: await button.evaluate((node) => node.querySelector("svg")?.clientWidth),
      layer: await overlay.evaluate((node) => getComputedStyle(node).backgroundImage),
      textAt: await overlay.evaluate((node) => {
        const text = node.querySelector("span")?.getBoundingClientRect();
        return text === undefined ? undefined : text.left + text.width / 2;
      }),
    });

    await opens();
    const before = await look();
    await caption(browser, component, "Before: round corners, and a line at the overlay's start.");
    expect(before.layer).toBe("none");
    await closes();

    const names = [
      "Small corners",
      "Small shadow",
      "Square Close button",
      "Large Close icon",
      "Gradient overlay",
      "Overlay text in the middle",
      "Below the top",
    ];
    for (const name of names) await press(name);
    await opens();
    const after = await look();
    await caption(browser, component, `${names.join(", ")}: after (on).`);
    expect(Number.parseFloat(after.corners)).toBeLessThan(Number.parseFloat(before.corners));
    expect(after.shadow).not.toBe(before.shadow);
    expect(after.button).toBe("0px");
    expect(after.icon).toBe(24);
    expect(after.layer).toContain("linear-gradient");
    expect(before.textAt).toBeLessThan(200);
    expect(after.textAt).toBeCloseTo(await overlay.evaluate((node) => node.clientWidth / 2), 0);
    await closes();

    await press("Own Close icon");
    await press("Close button waits");
    await press("Closed by display");
    const root = place.locator(".osechi-ModalRoot-root");
    expect(await root.evaluate((node) => node.style.display)).toBe("none");
    await opens();
    await caption(browser, component, "Own Close icon, Close button waits: after (on).");
    expect(await button.textContent()).toBe("×");
    expect(await button.isDisabled()).toBe(true);
    await closes();
  });
});
