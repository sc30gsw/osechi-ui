import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import {
  undoButtonNames,
  undoButtonSectionId,
  undoButtonSettings,
} from "#/src/sections/undo-button-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/UndoButtonSection.tsx"));

const component = "UndoButton";

type Page = ReturnType<typeof playwrightPage>;

function shown(page: Page, name: keyof typeof undoButtonNames) {
  const group = inSection(page, undoButtonSectionId).getByRole("group", {
    name: undoButtonNames[name],
    exact: true,
  });
  const button = group.getByRole("button");
  return {
    group,
    button,
    told: group.locator("output"),
    phase: () => button.getAttribute("data-phase"),
    labelIsStill: () =>
      button.evaluate((root) =>
        root
          .getAnimations({ subtree: true })
          .every((animation) => !(animation instanceof CSSTransition)),
      ),
  };
}

describe("the UndoButton section in a freshly hydrated page", () => {
  test("a press acts at once and the button turns into its undo, and a press on that takes the action back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, undoButtonSectionId, component);
    const { group, button, told, labelIsStill } = shown(playwrightPage(hydrated), "letter");
    const still = { image: "act-and-undo", parts: [button, told] };

    await caption(browser, component, "押す前：ボタンは Archive。手紙は受信箱にある。", still);
    expect(await told.textContent()).toBe("The letter is in the inbox.");
    const { width } = await sizeOf(button);

    await button.click();
    await expect.poll(() => told.textContent()).toBe("The letter is about to be archived.");
    await expect.poll(labelIsStill).toBe(true);
    await caption(
      browser,
      component,
      "押した後：すぐに動いた。ボタンは Undo になり、残りの秒数が出た。",
      still,
    );
    await expect
      .poll(() => group.getByRole("button", { name: "Undo", exact: true }).isVisible())
      .toBe(true);
    expect((await sizeOf(button)).width, "the button keeps its width").toBe(width);

    await expect
      .poll(async () => {
        await button.click();
        return await told.textContent();
      })
      .toBe("The letter is in the inbox.");
    await expect.poll(labelIsStill).toBe(true);
    await caption(browser, component, "もう一度押した後：手紙は受信箱に戻った。", still);
  });

  test("once the time is up the action stands, and a button of one use stays as it is and keeps the focus", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, undoButtonSectionId, component);
    const { button, told, phase, labelIsStill } = shown(playwrightPage(hydrated), "invoice");
    const still = { image: "time-runs-out", parts: [button, told] };

    await caption(browser, component, "押す前：請求書は下書き。", still);
    await button.press("Enter");
    await expect.poll(phase).toBe("undoable");
    await expect.poll(phase).toBe("settled");
    await expect.poll(labelIsStill).toBe(true);
    await caption(
      browser,
      component,
      "1.5 秒たった後：送信が決まった。ボタンは Sent になり、もう押せない。",
      still,
    );
    expect(await told.textContent()).toBe("The invoice is sent.");
    expect(await button.getAttribute("aria-disabled")).toBe("true");
    expect(await button.evaluate((root) => root === document.activeElement)).toBe(true);

    await button.press("Enter");
    expect(await told.textContent(), "after a further press").toBe("The invoice is sent.");
  });

  test("the time stands still while the pointer is back on the button, and goes on when it leaves", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await focusOn(browser, undoButtonSectionId, component);
    const { button, told, labelIsStill } = shown(page, "letter");
    const arc = button.locator(`.${stableClass("UndoButton", "arc")}`);
    const runs = () => arc.evaluate((ring) => ring.hasAttribute("data-running"));
    const still = { image: "the-pointer-comes-back", parts: [button] };

    await button.click();
    await page.mouse.move(0, 0);
    await expect.poll(runs).toBe(true);
    await expect.poll(labelIsStill).toBe(true);
    await caption(browser, component, "ポインターを戻す前：輪が減っていく。", still);

    await button.hover();
    await expect.poll(runs).toBe(false);
    const left = await button.textContent();
    await expect.poll(labelIsStill).toBe(true);
    await caption(browser, component, "ポインターを戻した後：輪と秒数が止まった。", still);
    expect(await button.textContent(), "the seconds stand still").toBe(left);

    await page.mouse.move(0, 0);
    await expect.poll(runs).toBe(true);
    await expect
      .poll(() => told.textContent(), { timeout: 10_000 })
      .toBe("The letter is in the archive.");
  });

  test("with no time limit the button waits for the press, without a ring", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, undoButtonSectionId, component);
    const { button, group, phase, labelIsStill } = shown(playwrightPage(hydrated), "post");
    const post = group.getByText("Our shop is closed on Monday.", { exact: true });
    const still = { image: "no-time-limit", parts: [button] };

    await caption(browser, component, "押す前：投稿が見えている。", still);
    expect(await post.isVisible()).toBe(true);
    await button.click();
    await expect.poll(() => post.isVisible()).toBe(false);
    await expect.poll(labelIsStill).toBe(true);
    await caption(
      browser,
      component,
      "押した後：投稿が隠れた。時間の制限がないので、輪も秒数も出ない。",
      still,
    );
    expect(await phase()).toBe("undoable");
    expect(await button.locator("svg").count()).toBe(0);

    await expect
      .poll(async () => {
        await button.click();
        return await post.isVisible();
      })
      .toBe(true);
  });

  test("for a reader who asks for less motion the label changes at once and only the seconds count", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await focusOn(browser, undoButtonSectionId, component);
    const { button, labelIsStill } = shown(page, "letter");
    const still = { image: "less-motion", parts: [button] };
    const ring = button.locator("svg");

    await button.click();
    await expect.poll(labelIsStill).toBe(true);
    await caption(browser, component, "動きを減らす前：輪と秒数が出る。", still);
    await expect.poll(() => ring.isVisible()).toBe(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(labelIsStill).toBe(true);
    await caption(browser, component, "動きを減らした後：輪が消え、秒数だけが残る。", still);
    expect(await ring.isVisible()).toBe(false);
    expect(await button.getByText(/^\d$/u).isVisible()).toBe(true);
  });

  test("from right to left the seconds stand on the left of the undo", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, undoButtonSectionId, component);
    const { button, labelIsStill } = shown(playwrightPage(hydrated), "rightToLeft");
    const still = { image: "right-to-left", parts: [button] };

    await caption(browser, component, "押す前：右から左に書くページのボタン。", still);
    await button.click();
    await expect.poll(labelIsStill).toBe(true);
    await caption(browser, component, "押した後：輪と秒数は文字の左に出る。", still);
    const ring = await button.locator("svg").boundingBox();
    const box = await button.boundingBox();
    if (!ring || !box) throw new Error("the button or its ring is not drawn.");
    expect(ring.x + ring.width / 2).toBeLessThan(box.x + box.width / 2);
  });

  for (const [index, { name, of = "root", changes }] of undoButtonSettings.entries()) {
    test(`${name} changes an UndoButton when it is switched on, and gives it back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, undoButtonSectionId, component);
      const { button, group } = shown(playwrightPage(hydrated), "settings");
      const still = { image: `setting-${index + 1}`, parts: [button] };
      const setting = group.getByRole("checkbox", { name, exact: true });
      const read = of === "root" ? button : button.locator(`.${stableClass("UndoButton", of)}`);
      const look = () =>
        read.evaluate((node, property) => {
          if (property === "text") return node.textContent ?? "";
          if (property === "markup") return node.innerHTML;
          return property.startsWith("data-")
            ? String(node.hasAttribute(property))
            : getComputedStyle(node).getPropertyValue(property);
        }, changes);
      const off = of === "loader" ? undefined : await look();

      await caption(browser, component, `${name} をオンにする前。`, still);
      await setting.check();
      if (off === undefined) await expect.poll(() => read.count()).toBe(1);
      else await expect.poll(look).not.toBe(off);
      await caption(browser, component, `${name} をオンにした後。`, still);
      await setting.uncheck();
      if (off === undefined) await expect.poll(() => read.count()).toBe(0);
      else await expect.poll(look).toBe(off);
    });
  }
});
