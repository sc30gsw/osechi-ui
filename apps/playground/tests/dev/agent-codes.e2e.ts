import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { digitName, pinInputNames, pinInputSectionId } from "#/src/sections/pin-input-setups.ts";
import { asks, asksToClear } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(showsOnly("../../src/sections/PinInputSection.tsx"));
const component = "PinInput";

describe("an agent on the development playground", () => {
  test("fills a code it cannot read, is told of a code that does not go in, clears the cells, and cannot fill a disabled one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, pinInputSectionId);
    const cells = section.getByRole("group", { name: pinInputNames.live, exact: true });
    const completed = section.getByRole("status", { name: "Completed", exact: true });
    const parts = [cells, completed];
    const shown = async () => {
      const digits = Array.from({ length: 6 }, (_, index) =>
        section.getByLabel(digitName(index), { exact: true }).inputValue(),
      );
      return (await Promise.all(digits)).join("");
    };

    const filled = { image: "agent-fills", parts };
    await caption(browser, component, "エージェントに頼む前：マスは空。", filled);
    expect(await asks(page, pinInputNames.live, "482913")).toEqual({
      ok: true,
      value: "[redacted]",
    });
    await expect.poll(shown).toBe("482913");
    expect(await completed.textContent()).toBe("482913");
    await caption(
      browser,
      component,
      "「482913」を頼んだ後：全部のマスに入り、アプリに完了が届いた。エージェントからは読めない。",
      filled,
    );

    const refused = { image: "agent-refused", parts: [cells] };
    await caption(browser, component, "英字を頼む前：482913 が入っている。", refused);
    expect(await asks(page, pinInputNames.live, "12ab56")).toEqual({
      ok: false,
      value: "[redacted]",
    });
    expect(await shown()).toBe("482913");
    await caption(
      browser,
      component,
      "「12ab56」を頼んだ後：数字だけの欄なので変わらず、エージェントには失敗と伝わる。",
      refused,
    );

    const cleared = { image: "agent-clears", parts: [cells] };
    await caption(browser, component, "消すよう頼む前：482913 が入っている。", cleared);
    expect(await asksToClear(page, pinInputNames.live)).toEqual({ ok: true, value: "" });
    await expect.poll(shown).toBe("");
    await caption(browser, component, "消すよう頼んだ後：全部のマスが空になった。", cleared);

    await section.getByRole("button", { name: "Turn the code off", exact: true }).click();
    const off = { image: "agent-disabled", parts: [cells] };
    await caption(browser, component, "無効な欄に頼む前：マスは空。", off);
    expect(await asks(page, pinInputNames.live, "482913")).toEqual({ ok: false, value: "" });
    expect(await shown()).toBe("");
    await caption(browser, component, "無効な欄に頼んだ後：何も入らない。", off);
  });
});
