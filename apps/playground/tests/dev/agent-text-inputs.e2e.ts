import { realpathSync } from "node:fs";
import { join } from "node:path";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import type { createAgent as CreateAgent } from "../../../../packages/core/src/headless.ts";
import { repositoryRoot } from "../../../../scripts/repository-root.ts";
import { textInputSectionId } from "#/src/sections/text-input-setups.ts";
import { notesLimit, textareaNames, textareaSectionId } from "#/src/sections/textarea-setups.ts";
import {
  timeInputLimits,
  timeInputNames,
  timeInputSectionId,
} from "#/src/sections/time-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { servedInDevelopment, test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({}).extend(servedInDevelopment);
const test = base.extend(
  showsOnly(
    "../../src/sections/TextInputSection.tsx",
    "../../src/sections/TextareaSection.tsx",
    "../../src/sections/TimeInputSection.tsx",
  ),
);

const headless = `/@fs${realpathSync(join(repositoryRoot, "packages/core/dist/headless.js"))}`;

type Page = ReturnType<typeof playwrightPage>;

function asks(page: Page, label: string, text: string) {
  return page.evaluate(
    async ([module, name, value]) => {
      const { createAgent }: { createAgent: typeof CreateAgent } = await import(module);
      const agent = await createAgent();
      const { ok } = await agent.act({
        steps: [{ ref: name, action: "setValue", args: [value] }],
      });
      const seen = agent.snapshot().find((entry) => entry.label === name);
      return { ok, value: seen?.value };
    },
    [headless, label, text] as const,
  );
}

describe("an agent on the development playground", () => {
  test("fills the text input it finds by its label, and cannot fill the disabled one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textInputSectionId, "TextInput");
    const page = playwrightPage(hydrated);
    const named = (name: string) =>
      inSection(page, textInputSectionId).getByRole("textbox", { name, exact: true });

    await caption(browser, "TextInput", "Before: Email is empty.");
    expect(await asks(page, "Email", "ann@example.com")).toEqual({
      ok: true,
      value: "ann@example.com",
    });
    await caption(browser, "TextInput", "After: an agent asked for Email and filled it.");
    expect(await named("Email").inputValue()).toBe("ann@example.com");

    expect((await asks(page, "Disabled input", "no")).ok).toBe(false);
    await caption(browser, "TextInput", "After: the agent cannot fill the disabled input.");
    expect(await named("Disabled input").inputValue()).toBe("");
  });

  test("fills a textarea whose text the app holds, and the app counts the characters", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textareaSectionId, "Textarea");
    const page = playwrightPage(hydrated);
    const section = inSection(page, textareaSectionId);
    const { counted } = textareaNames;
    const text = "Filled by an agent";

    await caption(browser, "Textarea", "Before: the counted textarea is empty.");
    expect(await section.getByText(`0/${notesLimit}`, { exact: true }).count()).toBe(1);
    expect(await asks(page, counted, text)).toEqual({ ok: true, value: text });
    await caption(browser, "Textarea", "After: the agent filled it, and the app counted.");
    expect(await section.getByRole("textbox", { name: counted, exact: true }).inputValue()).toBe(
      text,
    );
    expect(await section.getByText(`${text.length}/${notesLimit}`, { exact: true }).count()).toBe(
      1,
    );
  });

  test("fills a time, and is told the limit that a later time turns into", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timeInputSectionId, "TimeInput");
    const page = playwrightPage(hydrated);
    const section = inSection(page, timeInputSectionId);
    const { live } = timeInputNames;
    const heard = () => section.locator("output").first().textContent();

    await caption(browser, "TimeInput", "Before: the time is 12:00 and has no limit.");
    expect(await asks(page, live, "20:30")).toEqual({ ok: true, value: "20:30" });
    await caption(browser, "TimeInput", "After: the agent set 20:30, and the app heard it.");
    expect(await heard()).toBe("20:30");

    await section.getByRole("button", { name: "Hold it to 18:00 or earlier", exact: true }).click();
    await caption(browser, "TimeInput", "Before: now the latest time is 18:00.");
    expect((await asks(page, live, "19:45")).value).toBe(timeInputLimits.max);
    await caption(browser, "TimeInput", "After: the agent asked for 19:45 and was told 18:00.");
    expect(await heard()).toBe(timeInputLimits.max);
  });
});
