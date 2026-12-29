import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  consoleProblemsKey,
  recordedConsoleProblems,
  recorderDidNotRun,
} from "../../../tests/support/console-recorder.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { showsSections } from "#/tests/support/shows-only.ts";

const logged = "a warning the test logs";
const unprintable = "<unprintable>";

const test = playgroundTest.extend({
  ...showsSections(["BoxSection"]),
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(new RegExp(`^warning: (?:${logged}|${unprintable})$`));
  },
});

function recorded(browser: Browser): Promise<string[]> {
  return browser.evaluate(recordedConsoleProblems, [consoleProblemsKey, recorderDidNotRun]);
}

describe("the console recorder of a hydrated page", () => {
  test(
    "records a warning the page logs after its own scripts ran",
    { tags: ["rule:e2e-suite-config-ts"] },
    async ({ hydrated }) => {
      await hydrated.evaluate(
        `(() => { console.warn(${JSON.stringify(logged)}); return null; })()`,
      );

      expect(await recorded(hydrated)).toContain(`warning: ${logged}`);
    },
  );

  test("records a console argument that cannot be printed as unprintable, and the call returns", async ({
    hydrated,
  }) => {
    const returned = await hydrated.evaluate(
      '(() => { console.warn({ toString() { throw new Error("this value has no text"); } }); return "returned"; })()',
    );

    expect(returned).toBe("returned");
    expect(await recorded(hydrated)).toContain(`warning: ${unprintable}`);
  });
});
