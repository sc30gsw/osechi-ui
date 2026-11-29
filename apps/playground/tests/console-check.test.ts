import type { Browser } from "playwright";
import { describe, expect, test } from "vite-plus/test";
import { consoleProblemsSinceLastAsked, opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const origin = "http://console-check.test";
const warning = "a warning no test expects";
const error = "an error no test expects";
const thrown = "an error the page throws";
const reporting = `<!doctype html><html><head></head><body><script>console.warn(${JSON.stringify(warning)}); console.error(${JSON.stringify(error)}); setTimeout(() => { throw new Error(${JSON.stringify(thrown)}); });</script></body></html>`;
const reported = [`warning: ${warning}`, `error: ${error}`, `pageerror: Error: ${thrown}`];

async function problemsOfAPageThatReports(
  browser: Browser,
  reportsToTheConsole?: string,
): Promise<string[]> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({ contentType: "text/html", body: reporting }),
  );
  const thrownByThePage = page.waitForEvent("pageerror");
  await opened(page, origin, "load", { reportsToTheConsole });
  await thrownByThePage;
  await context.close();
  return consoleProblemsSinceLastAsked();
}

inEveryEngine((browser) => {
  describe("the console check after each test", () => {
    test("lists each console warning and error and each page error of a page opened through opened", async () => {
      expect(await problemsOfAPageThatReports(browser())).toEqual(reported);
    });

    test("leaves out the one message opened was given as reportsToTheConsole, and lists the others", async () => {
      const [expected, ...others] = reported;

      expect(await problemsOfAPageThatReports(browser(), expected)).toEqual(others);
    });
  });
});
