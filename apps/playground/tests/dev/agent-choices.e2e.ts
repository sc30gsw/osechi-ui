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

    await caption(browser, "NativeSelect", "エージェントが選ぶ前：アプリの値は Osaka。");
    expect(await asks(page, live, "Kyoto")).toEqual({ ok: true, value: "Kyoto" });
    await caption(browser, "NativeSelect", "エージェントが Kyoto を選んだ後：アプリが受け取った。");
    expect(await shown()).toBe("Kyoto");
    expect(await section.locator("output").first().textContent()).toBe("Kyoto");

    expect((await asks(page, live, "Nara")).ok).toBe(false);
    await caption(browser, "NativeSelect", "Nara を選ぼうとした後：選べない項目なので変わらない。");
    expect(await shown()).toBe("Kyoto");

    await section.getByRole("button", { name: "Refuse the choice", exact: true }).click();
    expect((await asks(page, live, "Tokyo")).value).toBe("Kyoto");
    await caption(
      browser,
      "NativeSelect",
      "アプリが Tokyo を断った後：エージェントには Kyoto が見える。",
    );
    expect(await shown()).toBe("Kyoto");

    const cities = ["Sapporo", "Sendai"];
    expect(await asks(page, multiple, cities)).toEqual({ ok: true, value: cities });
    await caption(
      browser,
      "NativeSelect",
      "エージェントが 2 つ同時に選んだ後：両方が選ばれている。",
    );
  });
});
