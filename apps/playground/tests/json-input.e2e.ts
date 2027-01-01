import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { jsonInputSectionId, jsonNames, notJsonMessage } from "#/src/sections/json-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/JsonInputSection.tsx"));

const component = "JsonInput";

describe("the JSON inputs of the playground", () => {
  test("text that is not JSON is told once the field is left, and not while it is corrected", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, jsonInputSectionId, component);
    const section = inSection(playwrightPage(hydrated), jsonInputSectionId);
    const field = section.getByRole("textbox", { name: jsonNames.checked, exact: true });
    const message = section.getByText(notJsonMessage, { exact: true });

    await caption(browser, component, "Before: the text is JSON, so there is no error.");
    expect(await message.count()).toBe(0);
    await field.fill('{ "scheme": ');
    await caption(browser, component, "While it is typed, unfinished JSON is no error either.");
    expect(await message.count()).toBe(0);
    await field.blur();
    await expect.poll(() => message.count()).toBe(1);
    await caption(browser, component, "After the field is left: the message shows.");
    await field.focus();
    await expect.poll(() => message.count()).toBe(0);
    await field.pressSequentially('"light" }', { delay: 40 });
    await field.blur();
    await caption(browser, component, "After it is corrected: no message comes back.");
    expect(await message.count()).toBe(0);
  });

  test("text is laid out again as the field is left, by JSON or by the app's own format", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, jsonInputSectionId, component);
    const section = inSection(playwrightPage(hydrated), jsonInputSectionId);
    const named = (name: string) => section.getByRole("textbox", { name, exact: true });

    const body = named(jsonNames.laidOut);
    await body.fill('{"id":1}');
    await caption(browser, component, "Before: the JSON is on one line.");
    expect(await body.inputValue()).toBe('{"id":1}');
    await body.blur();
    await expect.poll(() => body.inputValue()).toBe('{\n    "id": 1\n}');
    await caption(browser, component, "After the field is left: one step is four spaces.");
    await section.getByRole("button", { name: jsonNames.clear, exact: true }).click();
    await expect.poll(() => body.inputValue()).toBe("");
    await caption(browser, component, "After the button below the text is pressed: it is empty.");

    const tags = named(jsonNames.own);
    await tags.fill("ume,matsu,take");
    await caption(browser, component, "Before: another format, tags split by commas.");
    await tags.blur();
    await expect.poll(() => tags.inputValue()).toBe("ume, matsu, take");
    await caption(browser, component, "After: the app's own serialize wrote them again.");
  });
});
