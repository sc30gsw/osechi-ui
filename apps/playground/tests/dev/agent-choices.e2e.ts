import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { nativeSelectNames, nativeSelectSectionId } from "#/src/sections/native-select-setups.ts";
import { asks } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(showsOnly("../../src/sections/NativeSelectSection.tsx"));

describe("an agent on the development playground", () => {
  test("chooses an option by its value, is told of a choice the app refuses, and cannot choose a disabled one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, nativeSelectSectionId, "NativeSelect");
    const page = playwrightPage(hydrated);
    const section = inSection(page, nativeSelectSectionId);
    const { live, multiple } = nativeSelectNames;
    const shown = () => section.getByRole("combobox", { name: live, exact: true }).inputValue();

    await caption(browser, "NativeSelect", "Before: the app holds Osaka.");
    expect(await asks(page, live, "Kyoto")).toEqual({ ok: true, value: "Kyoto" });
    await caption(browser, "NativeSelect", "After: an agent chose Kyoto, and the app took it.");
    expect(await shown()).toBe("Kyoto");
    expect(await section.locator("output").first().textContent()).toBe("Kyoto");

    expect((await asks(page, live, "Nara")).ok).toBe(false);
    await caption(browser, "NativeSelect", "After: the agent cannot choose Nara, which is closed.");
    expect(await shown()).toBe("Kyoto");

    await section.getByRole("button", { name: "Refuse the choice", exact: true }).click();
    expect((await asks(page, live, "Tokyo")).value).toBe("Kyoto");
    await caption(
      browser,
      "NativeSelect",
      "After: the app refused Tokyo, and the agent sees Kyoto.",
    );
    expect(await shown()).toBe("Kyoto");

    const cities = ["Sapporo", "Sendai"];
    expect(await asks(page, multiple, cities)).toEqual({ ok: true, value: cities });
    await caption(browser, "NativeSelect", "After: the agent chose two values at once.");
  });
});
