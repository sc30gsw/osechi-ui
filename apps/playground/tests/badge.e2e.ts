import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/BadgeSection.tsx"));

describe("Badge in a freshly hydrated page", () => {
  test("each setting changes the badge that shows a review state, and turning it off brings the badge back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "badge", "Badge");
    const section = inSection(playwrightPage(hydrated), "badge");
    const badge = section.getByTestId("badge-live");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const toggle = (name: string) => button(name).click();
    const read = (property: string, pseudo?: string) =>
      badge.evaluate(
        (element, [name, of]) => getComputedStyle(element, of).getPropertyValue(name),
        [property, pseudo] as const,
      );
    const width = () => badge.evaluate((element) => (element as HTMLElement).offsetWidth);
    const height = () => badge.evaluate((element) => (element as HTMLElement).offsetHeight);

    await toggle("Left section");
    await toggle("Right section");
    const dotted = { image: "dot-for-left-section", parts: [badge, button("Dot")] };
    await caption(browser, "Badge", "Dot を押す前：文字の前に星、後に 3 がある。", dotted);
    expect(await badge.textContent()).toBe("★In review3");
    await toggle("Dot");
    await caption(browser, "Badge", "Dot を押した後：星の場所に点が入り、3 は残った。", dotted);
    expect(await badge.textContent()).toBe("In review3");
    expect(await read("content", "::before")).toBe('""');
    for (const name of ["Dot", "Left section", "Right section"]) await toggle(name);

    await caption(browser, "Badge", "Large を押す前：高さは 24px。");
    expect(await height()).toBe(24);
    await toggle("Large");
    await caption(browser, "Badge", "Large を押した後：高さが 32px になり、文字も大きくなった。");
    expect(await height()).toBe(32);

    const blue = await read("background-color");
    await caption(browser, "Badge", "Yellow colour を押す前：青い地に白い文字。");
    await toggle("Yellow colour");
    await caption(
      browser,
      "Badge",
      "Yellow colour を押した後：黄色い地になり、文字は読めるように濃くなった。",
    );
    expect(await read("background-color")).not.toBe(blue);
    const darkText = await read("color");
    await toggle("White text");
    await caption(
      browser,
      "Badge",
      "White text を押した後：autoContrast を切ったので、黄色い地に白い文字になった。",
    );
    expect(await read("color")).not.toBe(darkText);
    await toggle("White text");
    expect(await read("color")).toBe(darkText);
    await toggle("Yellow colour");
    expect(await read("background-color")).toBe(blue);

    await caption(browser, "Badge", "Light を押す前：濃い色で塗られている。");
    await toggle("Light");
    await caption(browser, "Badge", "Light を押した後：薄い色の地に、色の付いた文字になった。");
    expect(await badge.getAttribute("data-variant")).toBe("light");
    expect(await read("background-color")).not.toBe(blue);
    await toggle("Light");

    await caption(browser, "Badge", "Dot を押す前：点はない。");
    expect(await read("content", "::before")).toBe("none");
    await toggle("Dot");
    await caption(browser, "Badge", "Dot を押した後：文字の前に青い点が付いた。");
    expect(await read("background-color", "::before")).toBe(blue);
    await toggle("Dot");

    await caption(browser, "Badge", "Gradient を押す前：1 色で塗られている。");
    expect(await read("background-image")).toBe("none");
    await toggle("Gradient");
    await caption(browser, "Badge", "Gradient を押した後：2 色が続く塗りになった。");
    expect(await read("background-image")).toMatch(/^linear-gradient\(90deg/);
    await toggle("Gradient");

    await caption(browser, "Badge", "Small radius を押す前：両端が丸い。");
    expect(await read("border-top-left-radius")).toBe("9999px");
    await toggle("Small radius");
    await caption(browser, "Badge", "Small radius を押した後：角の丸みが 4px になった。");
    expect(await read("border-top-left-radius")).toBe("4px");
    await toggle("Small radius");

    await caption(browser, "Badge", "Left section と Right section を押す前：文字だけがある。");
    expect(await badge.textContent()).toBe("In review");
    await toggle("Left section");
    await toggle("Right section");
    await caption(
      browser,
      "Badge",
      "Left section と Right section を押した後：文字の前に星、後に 3 が付いた。",
    );
    expect(await badge.textContent()).toBe("★In review3");

    await caption(browser, "Badge", "Full width を押す前：幅は中身と同じ。");
    expect(await width()).toBeLessThan(200);
    await toggle("Full width");
    await caption(browser, "Badge", "Full width を押した後：320px の枠いっぱいに広がった。");
    expect(await width()).toBe(320);
    for (const name of ["Full width", "Left section", "Right section"]) await toggle(name);

    await caption(browser, "Badge", "Circle を押す前：横に長い。");
    expect(await width()).toBeGreaterThan(32);
    await toggle("Circle");
    await caption(browser, "Badge", "Circle を押した後：7 が入った 32px の丸になった。");
    expect(await width()).toBe(32);
    expect(await badge.textContent()).toBe("7");
  });
});
