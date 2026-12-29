import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "NavLink";
const test = base.extend(showsOnly("../src/sections/NavLinkSection.tsx"));

describe("NavLink in a freshly hydrated page", () => {
  test("a press opens and closes nested links, a page link becomes the active one, and each setting changes the menu", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "nav-link", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "nav-link");
    const reports = section.getByRole("button", { name: /^Reports/ });
    const orders = section.getByRole("link", { name: /^Orders/ });
    const monthly = section.getByRole("link", { name: "Monthly", exact: true });
    const yearly = section.getByRole("link", { name: "Yearly", exact: true });
    const today = section.getByRole("link", { name: "Today", exact: true });
    const bento = section.getByRole("link", { name: /^Bento/ });
    const nested = section.locator(".osechi-NavLink-children").first();
    const chevron = reports.locator(".osechi-NavLink-section").last();
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const styleOf = (target: typeof reports, property: string, pseudo?: string) =>
      target.evaluate(
        (element, read) => getComputedStyle(element, read.pseudo).getPropertyValue(read.property),
        { property, pseudo },
      );
    const setting = async (
      name: string,
      { off, on, read }: { off: string; on: string; read: () => Promise<unknown> },
    ) => {
      await settled(page);
      const before = await read();
      await caption(browser, component, `${name}: before (off). ${off}`);
      await toggle(name);
      await expect.poll(read).not.toEqual(before);
      await caption(browser, component, `${name}: after (on). ${on}`);
      return async () => {
        await toggle(name);
        await expect.poll(read).toEqual(before);
      };
    };

    await caption(browser, component, "Before: Reports is open, and Monthly is the active page.");
    expect(await monthly.getAttribute("aria-current")).toBe("page");
    expect(await reports.getAttribute("aria-expanded")).toBe("true");
    await yearly.click();
    await expect.poll(() => yearly.getAttribute("aria-current")).toBe("page");
    expect(await monthly.getAttribute("aria-current")).toBeNull();
    await caption(browser, component, "After a press on Yearly: it is the active page.");

    await reports.click();
    await yearly.waitFor({ state: "hidden" });
    expect(await reports.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, component, "After a press on Reports: its nested links are closed.");
    await reports.focus();
    await page.keyboard.press("Space");
    await yearly.waitFor();
    await section.getByText(/Reports heard 2 clicks/).waitFor();
    await caption(browser, component, "After Space on Reports: they are open again, by one click.");

    expect(await today.count()).toBe(0);
    await caption(browser, component, "Orders, a link with an href: before (closed).");
    await orders.click();
    await today.waitFor();
    await section.getByText(/Orders are open/).waitFor();
    expect(new URL(page.url()).hash).not.toBe("#orders");
    await caption(browser, component, "Orders: after a press. Open, and its href is not followed.");
    await orders.focus();
    await page.keyboard.press("Space");
    await expect.poll(() => today.count()).toBe(0);
    await caption(browser, component, "Orders: after Space. Closed, and its nested link is gone.");

    const noRail = await setting("Rail", {
      off: "The active page is tinted.",
      on: "The active page has a bar at its start.",
      read: () => styleOf(yearly, "content", "::before"),
    });
    await noRail();

    const notRed = await setting("Red", {
      off: "The active page has the theme's colour.",
      on: "The active page is red.",
      read: () => styleOf(yearly, "background-color"),
    });
    await notRed();

    await setting("Filled", {
      off: "The active page has a light tint.",
      on: "The active page is painted solid.",
      read: () => styleOf(yearly, "background-color"),
    });
    await setting("White text", {
      off: "The text contrasts with the fill.",
      on: "The text is white on every fill.",
      read: () => styleOf(yearly, "color"),
    });

    await setting("Large", {
      off: "The text is 14 pixels.",
      on: "The text is 20 pixels, and the nested links are further in.",
      read: async () => [
        await styleOf(reports, "font-size"),
        await styleOf(nested, "padding-inline-start"),
      ],
    });
    expect(await styleOf(reports, "font-size")).toBe("20px");

    await setting("Square", {
      off: "The corners are round.",
      on: "The corners are square.",
      read: () => styleOf(yearly, "border-top-left-radius"),
    });

    await setting("One line", {
      off: "A long label wraps.",
      on: "A long label is cut with an ellipsis.",
      read: () => bento.evaluate((element) => element.getBoundingClientRect().height),
    });

    await setting("Guideline", {
      off: "Nothing joins the nested links.",
      on: "A line runs along their start.",
      read: () => styleOf(nested, "content", "::before"),
    });

    await setting("No indent", {
      off: "The nested links start under the label.",
      on: "The nested links start with Reports.",
      read: () => styleOf(nested, "padding-inline-start"),
    });
    expect(await styleOf(nested, "padding-inline-start")).toBe("0px");

    await setting("Still chevron", {
      off: "The chevron points down while Reports is open.",
      on: "The chevron points to the end while Reports is open.",
      read: () => styleOf(chevron, "transform"),
    });

    await setting("Disabled", {
      off: "Reports takes a press.",
      on: "Reports is faint and takes no press.",
      read: () => styleOf(reports, "opacity"),
    });
    await reports.click({ force: true });
    await reports.focus();
    await page.keyboard.press("Enter");
    expect(await reports.getAttribute("aria-expanded")).toBe("true");
    await section.getByText(/Reports heard 2 clicks/).waitFor();
    await caption(browser, component, "Disabled: after a click and Enter. Reports stays open.");
  });

  test("a press on a disabled link before the page hydrates does not reach the menu that holds it", async ({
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
    const section = inSection(page, "nav-link");
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
    const press = (name: RegExp) => section.getByText(name).click();
    await press(/^Shipped$/);
    await press(/^Reports$/);
    expect(await isHydrated(), "hydrated").toBe(false);
    scripts.resolve();
    await expect.poll(isHydrated).toBe(true);
    await expect
      .poll(() => section.getByText(/The menu heard/).textContent())
      .toContain("Reports heard 1 clicks. The menu heard 1 clicks.");
    await page.unroute(/\.js(?:\?|$)/);
    await focusOn(browser, "nav-link", component);
    await caption(
      browser,
      component,
      "Pressed before the page was ready: Reports counts, and the disabled Shipped does not.",
    );
    await press(/^Shipped$/);
    expect(await section.getByText(/The menu heard/).textContent()).toContain(
      "The menu heard 1 clicks.",
    );
  });
});
