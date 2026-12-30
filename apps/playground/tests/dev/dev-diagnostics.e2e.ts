import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import type { Browser } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { isExpected } from "../../../../tests/support/console-recorder.ts";
import { enginesToVerify } from "../../../../scripts/browser-engines.mjs";
import { repositoryRoot } from "../../../../scripts/repository.ts";
import {
  isCoveredBy,
  problemsPrinted,
  type SolidDiagnostic,
  unexpectedDiagnostics,
} from "../../../../tests/support/solid-diagnostics.ts";
import { upstreamExceptions } from "../../../../tests/support/upstream-diagnostic-exceptions.ts";
import { diagnosticProbeMessage, diagnosticProbeParameter } from "#/src/diagnostic-probe.tsx";
import { modalValues } from "#/src/sections/modal-setups.ts";
import { modelledAccordion, accordionPanelOf } from "#/src/sections/accordion-setups.ts";
import {
  consoleProblems,
  diagnosticsInConsole,
  openHydrated,
  openedHydrated,
  servedInDevelopment,
  test as baseTest,
  unexpectedConsoleProblems,
  unexpectedInConsole,
} from "#/tests/support/e2e-playground.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import {
  opens,
  pathOfSections,
  wholePageInParts,
  withParameter,
} from "#/tests/support/shows-only.ts";
import { account, optional, panelOf, tabNames } from "#/tests/support/tabs.ts";

const configuredTest = baseTest.extend<{}, {}, typeof config>({}).extend(servedInDevelopment);
const lateWarningWait = 2_500;
const test = configuredTest.extend({
  ...opens(pathOfSections(["ModalSection"])),
  hydrated: [
    async ({ app, browser, hydrationLimit, pagePath, reportsToTheConsole, services }, use) => {
      await services.developmentDiagnostics.serverProbe(app.baseUrl, diagnosticProbeParameter);
      await openedHydrated(app, browser, pagePath, hydrationLimit);
      await use(browser);
      expect(
        unexpectedConsoleProblems(
          (await consoleProblems(browser)).filter(
            (problem) => !isExpected(problem, reportsToTheConsole),
          ),
        ),
        "the console errors, warnings and page errors the page reported during this test. Fix their cause, or give the test the message it must report as reportsToTheConsole.",
      ).toEqual([]);
    },
    { auto: true },
  ],
});
const { overview, security } = tabNames.account;
const { notes } = tabNames.optional;
const outputWait = 2_000;
const outputSettle = 100;
const pollInterval = 25;

type PrintedStream = "stdout" | "stderr";

type ServerProblems = {
  readonly stderrDiagnostics: readonly SolidDiagnostic[];
  readonly diagnostics: readonly SolidDiagnostic[];
  readonly otherErrors: readonly string[];
};

async function useThePage(browser: Browser): Promise<void> {
  const { mouse, keyboard } = playwrightPage(browser);
  await mouse.move(40, 40);
  await mouse.wheel(0, 400);
  await keyboard.press("Tab");
  await delay(lateWarningWait);
}

function isTheProbe(diagnostic: SolidDiagnostic): boolean {
  return (
    diagnostic.code === "SSR_RENDER_ERROR_CONTAINED" &&
    diagnostic.message.includes(diagnosticProbeMessage)
  );
}

function logBase(port: string): string {
  return join(repositoryRoot, `.e2e/logs/dev-server-${port}`);
}

function printedAfterTheAddress(baseUrl: string, stream: PrintedStream): string {
  const port = new URL(baseUrl).port;
  const path = `${logBase(port)}.lines.log`;
  if (!existsSync(path)) return "";
  const host = new URL(baseUrl).host;
  const lines = readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as { stream: PrintedStream; text: string });
  const announced = lines.findIndex(({ text }) => text.includes(host));
  if (announced === -1) return "";
  return lines
    .slice(announced + 1)
    .filter((line) => line.stream === stream)
    .map(({ text }) => text)
    .join("\n");
}

function readServerProblems(baseUrl: string): ServerProblems {
  const stderr = problemsPrinted(printedAfterTheAddress(baseUrl, "stderr"));
  const stdout = problemsPrinted(printedAfterTheAddress(baseUrl, "stdout"));
  return {
    stderrDiagnostics: stderr.diagnostics,
    diagnostics: [...stderr.diagnostics, ...stdout.diagnostics].filter(
      (diagnostic) => !isTheProbe(diagnostic),
    ),
    otherErrors: stderr.otherLines,
  };
}

async function serverProblems(baseUrl: string): Promise<ServerProblems> {
  const deadline = Date.now() + outputWait;
  for (;;) {
    const problems = readServerProblems(baseUrl);
    if (problems.stderrDiagnostics.some(isTheProbe)) break;
    if (Date.now() > deadline) return problems;
    await delay(pollInterval);
  }
  const settled = Date.now() + outputSettle;
  while (Date.now() < settled) await delay(pollInterval);
  return readServerProblems(baseUrl);
}

const pressedPage = pathOfSections([
  "AccordionSection",
  "ModalSection",
  "TextInputSection",
  "PrimitivesSection",
  "TabsSection",
]);
const reportedPages = [...wholePageInParts, pressedPage];

for (const [part, page] of wholePageInParts.entries()) {
  test.extend(opens(page))(
    `the page reports no console error or warning, nor a diagnostic of Solid's development build from our own code, in part ${part + 1} of its sections`,
    async ({ browser, hydrated, services }) => {
      await useThePage(browser);
      const problems = await consoleProblems(hydrated);
      await services.developmentDiagnostics.reportBrowser(
        browser.name,
        page,
        problems.flatMap(diagnosticsInConsole),
      );

      expect(problems.flatMap(unexpectedInConsole)).toEqual([]);
    },
  );
}

test.extend(opens(pressedPage))(
  "the page reports no console error or warning, nor a diagnostic of Solid's development build from our own code, while its Accordion, Modal, TextInput, primitives and Tabs are used",
  async ({ browser, hydrated, screen, services }) => {
    const tabIn = (list: string, name: string) =>
      screen
        .getByRole("tablist", list)
        .getByRole("tab")
        .filter({ has: screen.getByText(name) });
    const [shipping] = modelledAccordion.items;
    const control = screen.getByRole("button", shipping.label);
    const content = screen.getByText(accordionPanelOf(shipping.label));
    await control.click();
    await content.waitFor({ state: "visible" });
    await control.click();
    await content.waitFor({ state: "hidden" });

    const dialog = screen.getByRole("dialog", "Settings");
    await screen.getByRole("button", "Open modal").click();
    await dialog.waitFor({ state: "visible" });
    await browser.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await screen.getByRole("textbox", "Email").fill("someone@example.com");
    await screen.getByText("A region that counts presses outside it").click();
    await screen.getByRole("heading", "Primitives").click();
    await tabIn(account, security).click();
    await browser.keyboard.press("ArrowRight");
    await screen.getByText(panelOf(overview)).waitFor({ state: "visible" });
    await tabIn(optional, notes).click();
    await screen.getByText(panelOf(notes)).waitFor({ state: "visible" });

    const problems = await consoleProblems(hydrated);
    await services.developmentDiagnostics.reportBrowser(
      browser.name,
      pressedPage,
      problems.flatMap(diagnosticsInConsole),
    );

    expect(problems.flatMap(unexpectedInConsole)).toEqual([]);
  },
);

test("a page whose Modal is open on load reports no console error or warning, nor a diagnostic of Solid's development build", async ({
  app,
  browser,
  hydrated,
  hydrationLimit,
  screen,
  pagePath,
}) => {
  await openHydrated(
    app,
    browser,
    withParameter(pagePath, modalValues.openParameter),
    hydrationLimit,
  );
  await screen.getByRole("dialog", "Settings").waitFor({ state: "visible" });

  expect((await consoleProblems(hydrated)).flatMap(unexpectedInConsole)).toEqual([]);
});

test(
  "the development server prints its address, and the report Solid's development build makes of the diagnostic probe, so what it printed is read and its render runs that build",
  { tags: ["rule:playground-renders-create-export"] },
  async ({ app, services }) => {
    await services.developmentDiagnostics.browserDiagnostics(enginesToVerify(), reportedPages);
    const probe = await services.developmentDiagnostics.serverProbe(
      app.baseUrl,
      diagnosticProbeParameter,
    );

    expect(probe.pageStatus).toBe(200);
    expect(probe.probeStatus).toBe(200);
    const { stderrDiagnostics } = await serverProblems(app.baseUrl);

    expect(stderrDiagnostics.filter(isTheProbe)).toHaveLength(1);
  },
);

test(
  "the development server prints no error, warning or diagnostic of Solid's from our own code while it renders the page",
  { tags: ["rule:our-code-raises-solid", "rule:style-component-renders-carries"] },
  async ({ app, services }) => {
    await services.developmentDiagnostics.browserDiagnostics(enginesToVerify(), reportedPages);
    await services.developmentDiagnostics.serverProbe(app.baseUrl, diagnosticProbeParameter);
    const { diagnostics, otherErrors } = await serverProblems(app.baseUrl);

    expect([...unexpectedDiagnostics(diagnostics), ...otherErrors]).toEqual([]);
  },
);

test(
  "every upstream exception still describes a diagnostic that is reported, in a browser or by the development server",
  { tags: ["rule:playground-reaches-library"] },
  async ({ app, services }) => {
    const inBrowsers = await services.developmentDiagnostics.browserDiagnostics(
      enginesToVerify(),
      reportedPages,
    );
    await services.developmentDiagnostics.serverProbe(app.baseUrl, diagnosticProbeParameter);
    const server = await serverProblems(app.baseUrl);
    const reported = [...inBrowsers, ...server.diagnostics];

    expect(
      upstreamExceptions.filter(
        (exception) => !reported.some((diagnostic) => isCoveredBy(exception, diagnostic)),
      ),
    ).toEqual([]);
  },
);

function loadedTheTracks(): boolean {
  return performance
    .getEntriesByType("resource")
    .some((entry) => entry.name.includes("solid-performance-tracks"));
}

function solidTimelineEntries(): number {
  return performance
    .getEntriesByType("measure")
    .filter(
      (entry) =>
        Reflect.get(Object(Reflect.get(entry, "detail")), "devtools")?.trackGroup === "Solid",
    ).length;
}

test("the development page loads no Solid performance tracks and paints no timeline entry", async ({
  hydrated,
}) => {
  expect(await hydrated.evaluate(loadedTheTracks)).toBe(false);
  expect(await hydrated.evaluate(solidTimelineEntries)).toBe(0);
});
