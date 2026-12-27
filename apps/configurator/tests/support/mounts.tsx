import { afterEach, beforeAll, beforeEach, expect } from "vite-plus/test";
import { commands, page } from "vite-plus/test/browser";
import { resetLabel } from "#/src/code-view.tsx";
import { type Mounted, mountConfigurator } from "#/tests/support/mount.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../../tests/support/solid-diagnostics.ts";
import type {} from "../../../../tests/support/collect-garbage.ts";
import { linkLibraryStylesheets } from "../../../../tests/support/built-libraries.ts";

const testsBetweenCollections = 10;

export function mountsOfEachTest() {
  const mounted: Mounted[] = [];
  let gate: SolidDiagnosticsGate | undefined;
  let testsRun = 0;

  beforeAll(linkLibraryStylesheets);

  beforeEach(() => {
    gate = openSolidDiagnosticsGate({ exclusive: true });
  });

  afterEach(async () => {
    for (const { dispose } of mounted.splice(0)) dispose();
    expect(gate?.finishDescribed() ?? []).toEqual([]);
    testsRun += 1;
    if (testsRun % testsBetweenCollections === 0) await commands.collectGarbage();
  });

  return {
    mounted,
    mount: (...given: Parameters<typeof mountConfigurator>): HTMLElement => {
      const made = mountConfigurator(...given);
      mounted.push(made);
      return made.host;
    },
  };
}

export async function overflowingRegionsBecomeTabStops(): Promise<void> {
  const frame = () => new Promise((done) => requestAnimationFrame(done));
  await frame();
  await frame();
}

export function preview(host: HTMLElement): Element {
  const found = page.elementLocator(host).getByRole("group", { name: "Preview", exact: true });
  return found.element();
}

export const statusOf = (host: HTMLElement) =>
  host.querySelector('section[aria-label="Code"]')?.textContent ?? "";

export const resetOf = (host: HTMLElement) =>
  [...host.querySelectorAll("button")].find((button) => button.textContent === resetLabel);
