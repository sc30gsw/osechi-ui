import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { moving } from "#/tests/support/moving.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/AlertSection.tsx"));

const component = "Alert";

function lookOf(root: HTMLElement) {
  const { backgroundColor, borderTopLeftRadius, color } = getComputedStyle(root);
  return { background: backgroundColor, corner: Number.parseFloat(borderTopLeftRadius), color };
}

describe("Alert in a freshly hydrated page", () => {
  test("each setting changes the message, and its close button takes it off the page", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "alert", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "alert");
    const alert = section.getByTestId("alert-live");
    const named = section.getByRole("alert", { name: "Your order ships today", exact: true });
    const icon = alert.locator(".osechi-Alert-icon");
    const close = alert.getByRole("button", { name: "Dismiss the message", exact: true });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Filled: before (off). A raised surface with a blue title.");
    const light = await alert.evaluate(lookOf);
    await toggle("Filled");
    await caption(browser, component, "Filled: after (on). Solid blue with white text.");
    const filled = await alert.evaluate(lookOf);
    expect(filled.background).not.toBe(light.background);

    await caption(browser, component, "Yellow colour: before (off). The message is blue.");
    await toggle("Yellow colour");
    await caption(browser, component, "Yellow colour: after (on). It is yellow with dark text.");
    const yellow = await alert.evaluate(lookOf);
    expect(yellow.background).not.toBe(filled.background);

    await caption(browser, component, "White text: before (off). The text is dark on yellow.");
    await toggle("White text");
    await caption(browser, component, "White text: after (on). The text is white on yellow.");
    expect((await alert.evaluate(lookOf)).color).not.toBe(yellow.color);
    for (const name of ["White text", "Yellow colour", "Filled"]) await toggle(name);
    expect(await alert.evaluate(lookOf)).toEqual(light);

    await caption(browser, component, "Small radius: before (off). The corners are very round.");
    expect(light.corner).toBe(24);
    await toggle("Small radius");
    await caption(browser, component, "Small radius: after (on). The corners are small.");
    expect((await alert.evaluate(lookOf)).corner).toBe(4);
    await toggle("Small radius");

    await caption(browser, component, "Title: before (on). The title names the message.");
    expect(await named.count()).toBe(1);
    await toggle("Title");
    await caption(browser, component, "Title: after (off). Only the message is left.");
    expect(await named.count()).toBe(0);
    expect(await alert.textContent()).toBe("It arrives in Kyoto tomorrow morning.");
    await toggle("Title");
    expect(await named.count()).toBe(1);

    await caption(browser, component, "Icon: before (on). An icon stands beside the title.");
    expect(await icon.count()).toBe(1);
    await toggle("Icon");
    await caption(browser, component, "Icon: after (off). The text moves to the start.");
    expect(await icon.count()).toBe(0);
    await toggle("Icon");
    expect(await icon.count()).toBe(1);

    await caption(browser, component, "Close button: before (on). A cross stands at the end.");
    expect(await close.count()).toBe(1);
    const crossBackground = () =>
      close.evaluate((button) => getComputedStyle(button).backgroundColor);
    const atRest = await crossBackground();
    await close.hover();
    await caption(browser, component, "Close button: the pointer is on the cross. A disc shows.");
    await expect.poll(crossBackground).not.toBe(atRest);
    await toggle("Close button");
    await caption(browser, component, "Close button: after (off). The cross is gone.");
    expect(await close.count()).toBe(0);
    await toggle("Close button");

    await caption(browser, component, "onClose: before. The message is on the page.");
    await close.focus();
    await page.keyboard.press("Enter");
    await caption(browser, component, "onClose: after Enter on the cross. The app removed it.");
    expect(await alert.count()).toBe(0);
    await toggle("Dismissed");
    await caption(browser, component, "Dismissed off: the app shows the message again.");
    expect(await named.count()).toBe(1);
    await close.click();
    expect(await alert.count()).toBe(0);
  });

  test("size changes the padding, the text, the icon and the cross together, and closeButtonProps change the cross alone", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "alert", component);
    const section = inSection(playwrightPage(hydrated), "alert");
    const alert = section.getByTestId("alert-live");
    const close = alert.getByRole("button", { name: "Dismiss the message", exact: true });
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const lengths = () =>
      alert.evaluate((root) =>
        ["title", "icon", "closeButton"].map((part) => {
          const found = root.querySelector(`.osechi-Alert-${part}`);
          if (found === null) return 0;
          const { fontSize, width } = getComputedStyle(found);
          return Number.parseFloat(part === "title" ? fontSize : width);
        }),
      );

    const sizes = {
      image: "alert-size",
      parts: [alert, button("Extra small"), button("Extra large")],
    };
    await expect.poll(lengths).toEqual([14, 24, 22]);
    await caption(
      browser,
      component,
      "押す前：size は渡していない。文字は 14px、アイコンの枠は 24px、× は 22px。",
      sizes,
    );
    await button("Extra small").click();
    await expect.poll(lengths).toEqual([12, 20, 18]);
    await caption(
      browser,
      component,
      "「xs」にした後：余白も文字も小さくなる。文字は 12px、アイコンの枠は 20px、× は 18px。",
      sizes,
    );
    await button("Extra large").click();
    await expect.poll(lengths).toEqual([18, 32, 34]);
    await caption(
      browser,
      component,
      "「xl」にした後：余白も文字も大きくなる。文字は 18px、アイコンの枠は 32px、× は 34px。",
      sizes,
    );
    await button("Extra large").click();
    await button("Extra small").click();
    await expect.poll(lengths).toEqual([14, 24, 22]);

    const cross = { image: "alert-close-button-props", parts: [close, button("Raise the cross")] };
    const ground = () => close.evaluate((element) => getComputedStyle(element).backgroundColor);
    const atRest = await ground();
    await caption(browser, component, "押す前：× に背景はない。", cross);
    await button("Raise the cross").click();
    await expect.poll(ground).not.toBe(atRest);
    await expect.poll(() => moving(section)).toBe(false);
    await caption(
      browser,
      component,
      "押した後：closeButtonProps の variant を「subtle」にすると、× に丸い背景が付く。",
      cross,
    );
  });
});
