import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const component = "QRCode";
const test = base.extend(showsOnly("../src/sections/QRCodeSection.tsx"));

describe("a QR code of a link", () => {
  test("is named by its link, and follows the link and its settings", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "qr-code", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "qr-code");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const code = section.getByRole("img");
    const modulesAcross = async () => Number((await code.getAttribute("viewBox"))?.split(" ")[2]);

    expect(await code.getAttribute("aria-label")).toBe("https://example.com/tea");
    expect(await modulesAcross()).toBe(33);

    const longer = { image: "longer-link", parts: [code, button("Longer link")] };
    await caption(browser, component, "押す前：短いリンクのコード。", longer);
    await press("Longer link");
    await expect
      .poll(() => code.getAttribute("aria-label"))
      .toBe("https://example.com/tea/sencha?picked=may&grams=100");
    expect(await modulesAcross()).toBeGreaterThan(33);
    await caption(browser, component, "押した後：点が増えて、細かくなった。", longer);

    const logo = { image: "logo", parts: [code, button("Logo")] };
    await caption(browser, component, "押す前：真ん中まで点で埋まっている。", logo);
    await press("Logo");
    await expect.poll(() => section.locator('[class*="QRCode-logo"]').count()).toBe(1);
    await caption(browser, component, "押した後：真ん中に印が入った。", logo);

    const fill = () =>
      section.locator('[class*="QRCode-svg"]').evaluate((read) => getComputedStyle(read).fill);
    const black = await fill();
    const blue = { image: "blue", parts: [code, button("Blue")] };
    await caption(browser, component, "押す前：点は黒い。", blue);
    await press("Blue");
    await expect.poll(fill).not.toBe(black);
    await caption(browser, component, "押した後：点が青くなった。", blue);
    const larger = { image: "larger", parts: [code, button("Larger")] };
    await caption(browser, component, "押す前：元の大きさ。", larger);
    await press("Larger");
    await expect.poll(async () => (await sizeOf(code)).width).toBe(240);
    await caption(browser, component, "押した後：全体が大きくなった。", larger);

    const before = await modulesAcross();
    const wide = { image: "wide-margin", parts: [code, button("Wide margin")] };
    await caption(browser, component, "押す前：まわりの空きは狭い。", wide);
    await press("Wide margin");
    await expect.poll(modulesAcross).toBe(before + 8);
    await caption(browser, component, "押した後：まわりの空きが広がった。", wide);

    await press("Named");
    await expect.poll(() => code.getAttribute("aria-label")).toBe("The page of the tea");
  });
});
