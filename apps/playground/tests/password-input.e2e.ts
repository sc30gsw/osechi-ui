import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  drawnToggleName,
  passwordInputSectionId,
  passwordNames,
  toggleName,
} from "#/src/sections/password-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PasswordInputSection.tsx"));

const component = "PasswordInput";

const secret = "correct horse";

describe("the password inputs of the playground", () => {
  test("show and hide the password with a press or a key, and the typing goes on in the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, passwordInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, passwordInputSectionId);
    const field = section.getByLabel(passwordNames.plain, { exact: true });
    const toggle = section.getByRole("button", { name: toggleName, exact: true }).first();
    const type = () => field.getAttribute("type");

    const pressed = { image: "press-the-eye", parts: [field, toggle] };
    const byKey = { image: "space-hides-again", parts: [field, toggle] };
    await field.click();
    await field.pressSequentially("correct", { delay: 60 });
    await caption(browser, component, "押す前：パスワードの文字は隠れている。", pressed);
    expect(await type()).toBe("password");

    await toggle.click();
    await expect.poll(type).toBe("text");
    await caption(browser, component, "目のボタンを押した後：文字が見える。", pressed);
    await page.keyboard.type(" horse", { delay: 60 });
    expect(await field.inputValue()).toBe(secret);
    await caption(
      browser,
      component,
      "続きを打った後：欄はフォーカスを持ったままだった。",
      pressed,
    );

    await caption(browser, component, "Tab を押す前：文字が見えている。", byKey);
    await page.keyboard.press("Tab");
    expect(await toggle.evaluate((node) => node === document.activeElement)).toBe(true);
    await page.keyboard.press("Space");
    await expect.poll(type).toBe("password");
    await caption(browser, component, "Tab と Space を押した後：文字がまた隠れた。", byKey);
  });

  test("two fields share what their app shows, one is out of the Tab order, one starts shown with its own icon, and a disabled one has no toggle", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, passwordInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, passwordInputSectionId);
    const named = (name: string) => section.getByLabel(name, { exact: true });
    const toggles = section.getByRole("button", { name: toggleName, exact: true });
    const { held, repeated, untabbed, drawn, disabled } = passwordNames;
    const types = () =>
      Promise.all([held, repeated].map((name) => named(name).getAttribute("type")));

    const shared = { image: "press-shows-both-fields", parts: [named(held), named(repeated)] };
    const skipped = { image: "tab-skips-the-eye", parts: [named(untabbed)] };
    const starting = { image: "starts-shown-with-own-icon", parts: [named(drawn)] };
    await named(held).fill(secret);
    await named(repeated).fill(secret);
    await caption(browser, component, "押す前：アプリは 2 つの欄の文字を隠している。", shared);
    expect(await types()).toEqual(["password", "password"]);
    await toggles.nth(1).click();
    await expect.poll(types).toEqual(["text", "text"]);
    await caption(browser, component, "片方の目を押した後：両方の文字が見える。", shared);

    await named(untabbed).click();
    await caption(browser, component, "Tab を押す前：フォーカスは欄にある。", skipped);
    await page.keyboard.press("Tab");
    expect(await toggles.nth(3).evaluate((node) => node === document.activeElement)).toBe(false);
    await caption(
      browser,
      component,
      "Tab を押した後：フォーカスは目のボタンを飛ばした。",
      skipped,
    );

    const drawnToggle = section.getByRole("button", { name: drawnToggleName, exact: true });
    expect(await named(drawn).getAttribute("type")).toBe("text");
    await caption(
      browser,
      component,
      "押す前：defaultVisible の欄は、最初から文字が見える。",
      starting,
    );
    await drawnToggle.click();
    await expect.poll(() => named(drawn).getAttribute("type")).toBe("password");
    expect(await drawnToggle.textContent()).toBe("●");
    await caption(browser, component, "押した後：文字が隠れ、独自の絵も変わった。", starting);

    expect(await named(disabled).isDisabled()).toBe(true);
    expect(await toggles.count()).toBe(4);
    await caption(browser, component, "disabled の欄には目のボタンが出ない。");
  });

  test("a press at the edge of the right section still reaches the eye on a phone", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    await page.setViewportSize({ width: 390, height: 844 });
    await focusOn(browser, passwordInputSectionId, component);
    const section = inSection(page, passwordInputSectionId);
    const field = section.getByLabel(passwordNames.plain, { exact: true });
    await field.fill(secret);
    const corner = { image: "corner-of-the-field", parts: [field] };
    const box = await field.boundingBox();
    if (box === null) throw new Error("the field takes no space on the page.");
    await caption(
      browser,
      component,
      "押す前：スマートフォンの幅。目の絵から外れた右上の角を押す。",
      corner,
    );
    await page.mouse.click(box.x + box.width - 3, box.y + 3);
    await expect.poll(() => field.getAttribute("type")).toBe("text");
    await caption(browser, component, "角を押した後：文字が見える。", corner);
  });
});
