import { afterEach, beforeAll, beforeEach, expect } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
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
