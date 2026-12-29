import { setTimeout } from "node:timers/promises";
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

const notices = {
  "a test page moves under its own address":
    '"“127.0.0.1” has been classified as a bounce tracker. If it does not receive user activation within the next 3,600 seconds it will have its state purged."',
  "a page listens to the device's orientation": `"Use of the orientation sensor is deprecated." {file: "${origin}/assets/entry.js" line: 1}`,
  "a short part above the view changes its height in a transition": `"Scroll anchoring was disabled in a scroll container because of too many consecutive adjustments (10) with too little total distance (-1.78500003814697 px average, -17.85 px total)." {file: "${origin}/" line: 0}`,
};

const layoutForced =
  "Layout was forced before the page was fully loaded. If stylesheets are not yet loaded this may cause a flash of unstyled content.";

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

    test.each(Object.entries(notices))(
      "leaves out the notice Firefox prints when %s, in Firefox only",
      async (_when, notice) => {
        const text = `[JavaScript Warning: ${notice}]`;
        const noticePage = `<!doctype html><html><head></head><body><script>console.warn(${JSON.stringify(text)});</script></body></html>`;
        const context = await browser().newContext();
        const page = await context.newPage();
        await page.route(`${origin}/**`, (route) =>
          route.fulfill({ contentType: "text/html; charset=utf-8", body: noticePage }),
        );
        await opened(page, origin, "load");
        await context.close();
        const isFirefox = browser().browserType().name() === "firefox";

        expect(consoleProblemsSinceLastAsked()).toEqual(isFirefox ? [] : [`warning: ${text}`]);
      },
    );

    test.each([
      {
        what: "leaves out the layout Firefox forces itself for a list box whose option the markup chose",
        part: "<select multiple><option selected>Osaka</option></select>",
        listed: [],
      },
      {
        what: "lists the layout a script forces before the stylesheet arrives, in Firefox only",
        part: '<script type="module" async>document.body.getBoundingClientRect();</script>',
        listed: [expect.stringContaining(`"${layoutForced}" {file: "${origin}/" line: 1}`)],
      },
    ])("$what", async ({ part, listed }) => {
      const context = await browser().newContext();
      const page = await context.newPage();
      await page.route(`${origin}/**`, async (route) => {
        if (route.request().url().endsWith("/late.css")) {
          await setTimeout(300);
          await route.fulfill({ contentType: "text/css", body: "p { color: red }" });
          return;
        }
        await route.fulfill({
          contentType: "text/html; charset=utf-8",
          body: `<!doctype html><html><head><title>Page</title><link rel="stylesheet" href="/late.css"></head><body><p>Text</p>${part}</body></html>`,
        });
      });
      await opened(page, origin, "load");
      await page.waitForTimeout(100);
      await context.close();
      const isFirefox = browser().browserType().name() === "firefox";

      expect(consoleProblemsSinceLastAsked()).toEqual(isFirefox ? listed : []);
    });

    test("leaves out the one message opened was given as reportsToTheConsole, and lists the others", async () => {
      const [expected, ...others] = reported;

      expect(await problemsOfAPageThatReports(browser(), expected)).toEqual(others);
    });
  });
});
