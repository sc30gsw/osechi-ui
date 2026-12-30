import { setTimeout as delay } from "node:timers/promises";
import { defineService } from "e2e";
import type { SolidDiagnostic } from "#/tests/support/solid-diagnostics.ts";

type ProbeResult = {
  pageStatus: number;
  probeStatus: number;
};

const browserWait = 100_000;
const pollInterval = 50;

export const developmentDiagnostics = defineService({
  async *start() {
    const browserReports = new Map<string, Map<string, SolidDiagnostic[]>>();
    const probes = new Map<string, Promise<ProbeResult>>();

    yield {
      reportBrowser(engine: string, page: string, diagnostics: SolidDiagnostic[]): void {
        const reports = browserReports.get(engine) ?? new Map<string, SolidDiagnostic[]>();
        browserReports.set(engine, reports.set(page, diagnostics));
      },
      async browserDiagnostics(
        engines: readonly string[],
        pages: readonly string[],
      ): Promise<SolidDiagnostic[]> {
        const missing = () =>
          engines.filter((engine) => !pages.every((page) => browserReports.get(engine)?.has(page)));
        const deadline = Date.now() + browserWait;
        for (;;) {
          if (missing().length === 0) {
            return engines.flatMap((engine) =>
              [...(browserReports.get(engine)?.values() ?? [])].flat(),
            );
          }
          if (Date.now() > deadline) {
            throw new Error(
              `the browser diagnostics of ${missing().join(", ")} were not reported; run every configured target`,
            );
          }
          await delay(pollInterval);
        }
      },
      serverProbe(url: string, parameter: string): Promise<ProbeResult> {
        const probing =
          probes.get(url) ??
          (async () => {
            const page = await fetch(url);
            const pageStatus = page.status;
            await page.text();
            const probePage = await fetch(`${url}?${parameter}`);
            const probeStatus = probePage.status;
            await probePage.text();
            return { pageStatus, probeStatus };
          })();
        probes.set(url, probing);
        return probing;
      },
    };
  },
});
