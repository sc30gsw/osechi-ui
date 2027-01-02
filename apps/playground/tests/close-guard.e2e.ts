import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/CloseGuardSection.tsx"));

const layers = ["#close-guard-modal", "#close-guard-question", "#close-guard-drawer"];

function noteIn(page: Page, layer: "modal" | "drawer") {
  const section = inSection(page, "close-guard");
  const dialog = inSection(page, `close-guard-${layer}`).getByRole("dialog", {
    name: "Edit the note",
    exact: true,
  });
  return {
    dialog,
    field: dialog.getByRole("textbox", { name: "Note", exact: true }),
    button: (name: string) => dialog.getByRole("button", { name, exact: true }),
    opener: section.getByRole("button", {
      name: layer === "modal" ? "Edit in a Modal" : "Edit in a Drawer",
      exact: true,
    }),
    readout: section.getByText(/^The app shows/),
  };
}

describe("a layer that asks before it closes, in a freshly hydrated page", () => {
  test("a Modal whose text did not change closes on Escape with no question", async ({
    browser,
    hydrated,
  }) => {
    const component = "createModalCloseGuard";
    await focusOn(browser, "close-guard", component, layers, "bottom");
    const page = playwrightPage(hydrated);
    const { dialog, opener, readout } = noteIn(page, "modal");

    await opener.click();
    await dialog.waitFor();
    await settled(page);
    await caption(browser, component, "前：文字を変えていない Modal が開いている。", {
      image: "unchanged",
      parts: [dialog],
    });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await settled(page);
    await caption(browser, component, "後：Escape を押すと、確認なしに閉じる。", {
      image: "unchanged",
      parts: [readout],
    });
    expect(await readout.textContent()).toBe(
      "The app shows nothing and has saved “Buy lotus root”.",
    );
  });

  test("a Modal with unsaved text asks in a second Modal, stays when the user keeps writing and closes when they leave", async ({
    browser,
    hydrated,
  }) => {
    const component = "createModalCloseGuard";
    await focusOn(browser, "close-guard", component, layers, "bottom");
    const page = playwrightPage(hydrated);
    const { dialog, opener, readout, field, button } = noteIn(page, "modal");
    const question = inSection(page, "close-guard-question").getByRole("dialog", {
      name: "Leave without saving?",
      exact: true,
    });
    const answer = (name: string) => question.getByRole("button", { name, exact: true });

    await opener.click();
    await field.fill("Buy black beans");
    await settled(page);
    await caption(browser, component, "前：文字を変えた。まだ保存していない。", {
      image: "unsaved-text",
      parts: [field],
    });
    await page.keyboard.press("Escape");
    await question.waitFor();
    await settled(page);
    await caption(browser, component, "後：Escape を押すと、閉じずに確認の Modal が開く。", {
      image: "unsaved-text",
      parts: [question],
    });
    await answer("Keep writing").click();
    await question.waitFor({ state: "hidden" });
    await settled(page);
    await caption(
      browser,
      component,
      "後：Keep writing を押すと、元の Modal に戻る。文字は残っている。",
      { image: "unsaved-text", parts: [field] },
    );
    expect(await field.inputValue()).toBe("Buy black beans");

    await button("Done with the note").click();
    await answer("Leave").click();
    await dialog.waitFor({ state: "hidden" });
    await settled(page);
    await caption(browser, component, "後：もう一度閉じて Leave を押すと、両方とも閉じる。", {
      image: "unsaved-text",
      parts: [readout],
    });
    expect(await readout.textContent()).toBe(
      "The app shows nothing and has saved “Buy lotus root”.",
    );
  });

  test("a Drawer with unsaved text stays open and says why, and closes once the text is saved", async ({
    browser,
    hydrated,
  }) => {
    const component = "createDrawerCloseGuard";
    await focusOn(browser, "close-guard", component, layers, "bottom");
    const page = playwrightPage(hydrated);
    const { dialog, opener, readout, field, button } = noteIn(page, "drawer");
    const reason = dialog.getByText("Save the note first, then close it.", { exact: true });

    await opener.click();
    await field.fill("Buy black beans");
    await settled(page);
    await caption(browser, component, "前：文字を変えた。まだ保存していない。", {
      image: "refused",
      parts: [field, button("Close")],
    });
    await button("Close").click();
    await reason.waitFor();
    await settled(page);
    await caption(browser, component, "後：閉じるボタンを押すと、閉じずに理由を出す。", {
      image: "refused",
      parts: [reason],
    });
    await button("Save the note").click();
    await button("Close").click();
    await dialog.waitFor({ state: "hidden" });
    await settled(page);
    await caption(browser, component, "後：保存してからもう一度押すと、閉じる。", {
      image: "refused",
      parts: [readout],
    });
    expect(await readout.textContent()).toBe(
      "The app shows nothing and has saved “Buy black beans”.",
    );
  });
});
