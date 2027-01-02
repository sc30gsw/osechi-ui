import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { teamName, textInputSectionId } from "#/src/sections/text-input-setups.ts";
import { answerTo } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(showsOnly("../../src/sections/TextInputSection.tsx"));
const component = "TextInput";

describe("an agent on the development playground", () => {
  test("is told why the app refuses each name, until it gives one the app takes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textInputSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, textInputSectionId);
    const field = section.getByRole("textbox", { name: teamName.label, exact: true });
    const reason = (name: string) => section.getByText(teamName.reason(name), { exact: true });

    const refused = { image: "agent-told-error", parts: [field, reason("ab")] };
    await caption(browser, component, "頼む前：欄は空で、エラーはない。", {
      ...refused,
      parts: [field],
    });
    const first = await answerTo(page, teamName.label, "ab");
    expect(first.errors).toEqual([teamName.reason("ab")]);
    expect(first.told).toContain(`${teamName.label}: ${teamName.reason("ab")}`);
    await caption(
      browser,
      component,
      "「ab」を頼んだ後：エラーが出て、同じ文がエージェントへの返事にも入る。",
      refused,
    );

    const again = { image: "agent-told-again" };
    await caption(browser, component, "次を頼む前：「ab」が断られている。", {
      ...again,
      parts: [field, reason("ab")],
    });
    const second = await answerTo(page, teamName.label, "cd");
    expect(second.errors).toEqual([teamName.reason("cd")]);
    expect(second.told).toContain(`${teamName.label}: ${teamName.reason("cd")}`);
    await caption(browser, component, "「cd」を頼んだ後：新しい理由が、また返事に入る。", {
      ...again,
      parts: [field, reason("cd")],
    });

    const taken = { image: "agent-accepted" };
    await caption(browser, component, "直す前：「cd」が断られている。", {
      ...taken,
      parts: [field, reason("cd")],
    });
    const third = await answerTo(page, teamName.label, "Apollo");
    expect(third.ok).toBe(true);
    expect(third.errors).toEqual([]);
    expect(await reason("cd").count()).toBe(0);
    await caption(
      browser,
      component,
      "「Apollo」を頼んだ後：エラーが消え、返事にもエラーがない。",
      { ...taken, parts: [field] },
    );
  });
});
