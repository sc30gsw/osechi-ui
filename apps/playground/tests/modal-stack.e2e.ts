import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { pressOutside } from "#/tests/support/press-outside.ts";
import {
  closerName,
  modalLabels,
  modalStackNames,
  modalStackSection,
  modalStackValues,
  openerName,
} from "#/src/sections/modal-stack-setups.ts";

const test = base.extend(showsOnly("../src/sections/ModalStackSection.tsx"));

const component = "Modal.Stack";
const section = `section[aria-label="${modalStackSection}"]`;

function dialogsOn(page: Page) {
  return page.evaluate((scope) => {
    const dialogs = [...document.querySelectorAll<HTMLElement>(`.${scope} [role=dialog]`)];
    return dialogs
      .filter((dialog) => dialog.matches(":popover-open"))
      .map((dialog) => {
        const backdrop = dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]");
        if (backdrop === null || backdrop === undefined)
          throw new Error("the Modal has no backdrop");
        return {
          name: dialog.querySelector("h2")?.textContent ?? "",
          dimmed: backdrop.checkVisibility({ visibilityProperty: true }),
        };
      });
  }, modalStackValues.portalClass);
}

async function opensIn(page: Page, names: readonly string[]) {
  for (const [index, name] of names.entries()) {
    const scope =
      index === 0 ? page.locator(section) : page.getByRole("dialog", { name: names[index - 1] });
    await scope.getByRole("button", { name: openerName(name), exact: true }).click();
    await expect.poll(async () => (await dialogsOn(page)).length).toBe(index + 1);
  }
}

async function opensOver(page: Page, under: string, name: string) {
  const open = (await dialogsOn(page)).length;
  await page
    .getByRole("dialog", { name: under })
    .getByRole("button", { name: openerName(name), exact: true })
    .click();
  await expect.poll(async () => (await dialogsOn(page)).length).toBe(open + 1);
}

describe("the Modals of a Modal.Stack in a freshly hydrated page", () => {
  test("Account opens over Settings, closing Account brings Settings back, and each press outside closes one Modal", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-stack", component);
    const page = playwrightPage(hydrated);
    const names = async () => (await dialogsOn(page)).map(({ name }) => name);

    await caption(browser, component, "Step 1. No Modal is open.");
    await opensIn(page, [modalLabels.settings]);
    await caption(browser, component, "Step 2. Settings is open and dims the page.");
    expect(await dialogsOn(page)).toEqual([{ name: modalLabels.settings, dimmed: true }]);

    await opensOver(page, modalLabels.settings, modalLabels.account);
    await caption(
      browser,
      component,
      "Step 3. Account is open over Settings. Settings peeks out above it as a card, and its dim layer stays behind both.",
    );
    expect(await dialogsOn(page)).toEqual([
      { name: modalLabels.account, dimmed: false },
      { name: modalLabels.settings, dimmed: true },
    ]);

    await page
      .getByRole("dialog", { name: modalLabels.account })
      .getByRole("button", { name: closerName(modalLabels.account), exact: true })
      .click();
    await expect.poll(names).toEqual([modalLabels.settings]);
    await caption(
      browser,
      component,
      "Step 4. Account is closed. Settings is back at its full size and still dims the page.",
    );
    expect((await dialogsOn(page))[0]?.dimmed).toBe(true);

    await opensOver(page, modalLabels.settings, modalLabels.account);
    await caption(
      browser,
      component,
      "Step 5. Account is open over Settings again. One press outside the Modals comes next.",
    );
    await pressOutside(page);
    await expect.poll(names).toEqual([modalLabels.settings]);
    await caption(
      browser,
      component,
      "Step 6. One press outside closed Account only. Settings is still open.",
    );
    await pressOutside(page);
    await expect.poll(names).toEqual([]);
    await caption(
      browser,
      component,
      "Step 7. A second press outside closed Settings. No Modal is open.",
    );
  });

  test("with the stack off every open Modal dims the page, and with it on only the lowest one does", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-stack", component);
    const page = playwrightPage(hydrated);
    const toggle = page.getByRole("button", { name: modalStackNames.stacked, exact: true });
    const openedOutput = page.getByText(modalStackNames.opened).locator("output");

    await toggle.click();
    await expect.poll(() => toggle.getAttribute("aria-pressed")).toBe("false");
    await caption(
      browser,
      component,
      "Stack off: before. The Modals are not in a Modal.Stack and none is open.",
    );
    await opensIn(page, [modalLabels.account, modalLabels.settings]);
    await caption(
      browser,
      component,
      "Stack off: after. Account and Settings are open and each one draws its own dim layer.",
    );
    expect(await dialogsOn(page)).toEqual([
      { name: modalLabels.account, dimmed: true },
      { name: modalLabels.settings, dimmed: true },
    ]);
    await page
      .getByRole("dialog", { name: modalLabels.settings })
      .getByRole("button", { name: modalStackNames.closeAll, exact: true })
      .click();
    await expect.poll(async () => (await dialogsOn(page)).length).toBe(0);
    await expect.poll(() => openedOutput.textContent()).toBe(modalStackNames.none);

    await toggle.click();
    await expect.poll(() => toggle.getAttribute("aria-pressed")).toBe("true");
    await caption(
      browser,
      component,
      "Stack on: before. The same three Modals are inside a Modal.Stack and none is open.",
    );
    await opensIn(page, [modalLabels.account, modalLabels.settings]);
    await caption(
      browser,
      component,
      "Stack on: after. Account and Settings are open, and only Account, the lowest one, draws a dim layer.",
    );
    expect(await dialogsOn(page)).toEqual([
      { name: modalLabels.account, dimmed: true },
      { name: modalLabels.settings, dimmed: false },
    ]);
  });

  test("Escape closes the top Modal alone, and the page stays dimmed under the ones that stay open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-stack", component);
    const page = playwrightPage(hydrated);
    const order = page.getByText(modalStackNames.order).locator("output");

    await caption(browser, component, "Escape: before. No Modal is open.");
    await opensIn(page, [modalLabels.settings, modalLabels.account, modalLabels.confirm]);
    await expect
      .poll(() => order.textContent())
      .toBe(`${modalLabels.settings}, ${modalLabels.account}, ${modalLabels.confirm}`);
    await caption(
      browser,
      component,
      "Escape: after opening. Settings, Account and Confirm are open, Confirm on top and Settings, the lowest, dimming the page.",
    );
    const stacked = await dialogsOn(page);
    expect(stacked.map(({ name }) => name).sort()).toEqual([
      modalLabels.account,
      modalLabels.confirm,
      modalLabels.settings,
    ]);
    expect(stacked.filter(({ dimmed }) => dimmed).map(({ name }) => name)).toEqual([
      modalLabels.settings,
    ]);

    await page.keyboard.press("Escape");
    await expect.poll(async () => (await dialogsOn(page)).length).toBe(2);
    await caption(
      browser,
      component,
      "Escape: after one press. Confirm is closed, Account is on top again and Settings still dims the page.",
    );
    await expect
      .poll(() => order.textContent())
      .toBe(`${modalLabels.settings}, ${modalLabels.account}`);
    const stillOpen = await dialogsOn(page);
    expect(stillOpen.map(({ name }) => name).sort()).toEqual([
      modalLabels.account,
      modalLabels.settings,
    ]);
    expect(stillOpen.find(({ name }) => name === modalLabels.account)?.dimmed).toBe(false);
    expect(stillOpen.find(({ name }) => name === modalLabels.settings)?.dimmed).toBe(true);

    await page
      .getByRole("dialog", { name: modalLabels.account })
      .getByRole("button", { name: closerName(modalLabels.settings), exact: true })
      .click();
    await expect
      .poll(async () => (await dialogsOn(page)).map(({ name }) => name))
      .toEqual([modalLabels.account]);
    await caption(
      browser,
      component,
      "Close of a Modal under the top. Settings is closed from Account, and Account stays open and now dims the page.",
    );
    expect((await dialogsOn(page))[0]?.dimmed).toBe(true);
  });
});
