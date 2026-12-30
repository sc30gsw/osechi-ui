import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  closerName,
  modalLabels,
  modalStackNames,
  modalStackValues,
  openerName,
  portalIdOf,
  stackedModals,
} from "#/src/sections/modal-stack-setups.ts";

const test = base.extend(showsOnly("../src/sections/ModalStackSection.tsx"));

const component = "Modal.Stack";

const { account, settings, confirm } = modalLabels;

const strip = 9;

function stackOn(hydrated: Browser) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, "modal-stack");
  const portalOf = (label: string) =>
    inSection(page, portalIdOf(stackedModals.find((modal) => modal.label === label)?.id ?? ""));
  const dialog = (name: string) =>
    portalOf(name).getByRole("dialog", { name, exact: true, includeHidden: true });
  const button = (within: string | undefined, name: string) =>
    (within === undefined ? section : portalOf(within)).getByRole("button", { name, exact: true });
  return {
    page,
    shown: dialog,
    press: async (name: string, within?: string) => {
      await button(within, name).click();
      await settled(page);
    },
    cards: () =>
      page.evaluate((portal) => {
        const dialogs = [...document.querySelectorAll<HTMLElement>(`.${portal} [role=dialog]`)];
        return dialogs
          .filter(
            (each) =>
              each.matches(":popover-open") && each.checkVisibility({ opacityProperty: true }),
          )
          .map((each) => {
            const { top, width, left, right } = each.getBoundingClientRect();
            return {
              name: each.querySelector("h2")?.textContent ?? "",
              top: Math.round(top),
              width: Math.round(width),
              inPage: left >= 0 && right <= innerWidth && top >= 0,
            };
          })
          .sort((one, other) => other.top - one.top);
      }, modalStackValues.portalClass),
  };
}

type Stack = ReturnType<typeof stackOn>;

async function opensAll({ press }: Stack) {
  await press(openerName(settings));
  await press(openerName(account), settings);
  await press(openerName(confirm), account);
}

async function expectPeeks({ cards }: Stack, names: readonly string[]) {
  await expect.poll(async () => (await cards()).map(({ name }) => name)).toEqual(names);
  const seen = await cards();
  for (const [depth, card] of seen.entries()) {
    expect(card.inPage).toBe(true);
    expect(Math.abs(seen[0].top - card.top - strip * depth)).toBeLessThanOrEqual(1);
    if (depth > 0) expect(card.width).toBeLessThan(seen[depth - 1].width);
  }
}

describe("the covered Modals of a Modal.Stack in a freshly hydrated page", () => {
  for (const { page: told, image, viewport } of [
    { page: "広いページ", image: "cards", viewport: { width: 1280, height: 720 } },
    {
      page: "スマートフォンの幅",
      image: "cards-on-a-phone",
      viewport: { width: 390, height: 844 },
    },
  ]) {
    test(`on a page ${viewport.width}px wide three Modals peek out as cards, and closing the top one brings the one under it back`, async ({
      browser,
      hydrated,
    }) => {
      const stack = stackOn(hydrated);
      await stack.page.setViewportSize(viewport);
      await focusOn(browser, "modal-stack", component);
      await stack.press(openerName(settings));
      const [alone] = await stack.cards();
      await caption(browser, component, `${told}、重ねる前：Settings だけが開いている。`, {
        image,
        parts: [stack.shown(settings)],
      });
      await stack.press(openerName(account), settings);
      await stack.press(openerName(confirm), account);
      await expectPeeks(stack, [confirm, account, settings]);
      await caption(
        browser,
        component,
        `${told}、三枚重ねた後：Confirm の上に Account と Settings の端が見える。`,
        { image, parts: [stack.shown(settings)] },
      );
      await stack.press(closerName(confirm), confirm);
      await expectPeeks(stack, [account, settings]);
      await stack.press(closerName(account), account);
      await expectPeeks(stack, [settings]);
      await caption(
        browser,
        component,
        `${told}、上の二枚を閉じた後：Settings が元の大きさに戻る。`,
        { image, parts: [stack.shown(settings)] },
      );
      expect(await stack.cards()).toEqual([alone]);
    });
  }

  test("a Modal deeper than maxDepth is hidden, and comes into sight when the top one closes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-stack", component);
    const stack = stackOn(hydrated);
    await stack.press(modalStackNames.shallow);
    await opensAll(stack);
    await expectPeeks(stack, [confirm, account]);
    await caption(
      browser,
      component,
      "maxDepth が 1、三枚開いた時：下に見えるのは Account だけで、Settings は隠れている。",
      { image: "max-depth", parts: [stack.shown(account)] },
    );
    await stack.press(closerName(confirm), confirm);
    await expectPeeks(stack, [account, settings]);
    await caption(browser, component, "Confirm を閉じた後：Settings の端が見えるようになる。", {
      image: "max-depth",
      parts: [stack.shown(settings)],
    });
  });

  test("with withStackTransform off only the top Modal is in sight", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "modal-stack", component);
    const stack = stackOn(hydrated);
    await opensAll(stack);
    await expectPeeks(stack, [confirm, account, settings]);
    await caption(browser, component, "withStackTransform がオン：下の二枚の端が見える。", {
      image: "without-cards",
      parts: [stack.shown(settings)],
    });
    await stack.press(modalStackNames.closeAll, confirm);
    await stack.press(modalStackNames.cardless);
    await opensAll(stack);
    await expectPeeks(stack, [confirm]);
    await caption(
      browser,
      component,
      "withStackTransform がオフ：一番上の Confirm だけが見える。",
      {
        image: "without-cards",
        parts: [stack.shown(confirm)],
      },
    );
    await stack.press(closerName(confirm), confirm);
    await expectPeeks(stack, [account]);
  });
});
