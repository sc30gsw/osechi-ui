import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "利用者が作る部品";
const test = base.extend(showsOnly("../src/sections/CustomPartsSection.tsx"));
const inThePortal = ["body > *"];

describe("parts that an app makes from the ui-sdk entry", () => {
  test("a dialog made of Button and Paper opens and closes, and the app's own handler can stop it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "custom-parts", component, inThePortal);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "custom-parts");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const dialog = inSection(page, "delete-dialog");

    const opens = { image: "dialog", parts: [button("Delete"), dialog] };
    await caption(browser, component, "押す前：ダイアログは出ていない。", opens);
    await button("Delete").click();
    await expect.poll(() => dialog.getAttribute("role")).toBe("dialog");
    await expect
      .poll(() => dialog.evaluate((root) => root.contains(document.activeElement)))
      .toBe(true);
    await caption(browser, component, "Delete を押した後：ダイアログが出て、中に移った。", opens);

    await hydrated.keyboard.press("Escape");
    await expect.poll(() => dialog.count()).toBe(0);
    await expect
      .poll(() => button("Delete").evaluate((root) => root === document.activeElement))
      .toBe(true);

    await button("Guarded").click();
    const stopped = {
      image: "own-handler",
      parts: [
        button("Delete"),
        section.getByText("Guarded: the app stops Delete.", { exact: true }),
      ],
    };
    await caption(browser, component, "押す前：Guarded にして、アプリが開くのを止める。", stopped);
    await button("Delete").click();
    expect(await dialog.count()).toBe(0);
    await caption(browser, component, "Delete を押した後：ダイアログは出ない。", stopped);
  });

  test("a button with a behaviour of the app's own, and one with the styles API, stay pressed", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "custom-parts", component);
    const section = inSection(playwrightPage(hydrated), "custom-parts");
    const mute = section.getByRole("button", { name: "Mute", exact: true });
    const star = section.getByRole("button", { name: "Star", exact: true });
    const pressed = () =>
      Promise.all([mute, star].map((part) => part.getAttribute("aria-pressed")));

    const stays = { image: "pressed", parts: [mute, star] };
    expect(await pressed()).toEqual(["false", "false"]);
    await caption(browser, component, "押す前：どちらも押されていない。", stays);
    await mute.click();
    await star.press("Enter");
    await expect.poll(pressed).toEqual(["true", "true"]);
    await caption(browser, component, "押した後：Mute は青く、Star の星は塗られた。", stays);
    expect(await star.locator(".custom-star-icon.osechi-Star-icon").textContent()).toBe("★");
  });

  test("a tooltip added to a tab shows on hover, and the tab still selects", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "custom-parts", component, inThePortal);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "custom-parts");
    const sent = section.getByRole("tab", { name: "Sent", exact: true });
    const hint = inSection(page, "sent-hint");
    const panel = section.getByRole("tabpanel");

    const hovered = { image: "tab-hint", parts: [sent, hint] };
    await caption(browser, component, "乗せる前：説明は出ていない。", hovered);
    expect(await hint.isVisible()).toBe(false);
    await sent.hover();
    await expect.poll(() => hint.isVisible()).toBe(true);
    await caption(browser, component, "Sent に乗せた後：説明が出た。", hovered);

    const selected = { image: "tab-panel", parts: [sent, panel] };
    await caption(browser, component, "押す前：Inbox の中身が出ている。", selected);
    await sent.click();
    await expect.poll(() => panel.textContent()).toBe("Nothing sent yet");
    await caption(browser, component, "Sent を押した後：中身が切り替わった。", selected);
    await hydrated.keyboard.press("ArrowLeft");
    await expect.poll(() => panel.textContent()).toBe("Three new messages");
  });
});
