import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { createComponent, renderToString } from "@solidjs/web";
import { expect, test, vi } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";
import { dist, library } from "#/tests/built-library.ts";

const nonce = "probe-nonce";

function tabsOf(controlled: boolean) {
  return createComponent(library.Tabs, {
    ...(controlled
      ? { value: "one", onChange: () => undefined }
      : { defaultValue: "one", allowTabDeactivation: true }),
    get children() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": controlled ? "controlled probe" : "uncontrolled probe",
          get children() {
            return [
              createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
              createComponent(library.Tabs.Tab, {
                value: "two",
                disabled: true,
                children: "Two",
              }),
              createComponent(library.Tabs.Tab, { value: "three", children: "Three" }),
            ];
          },
        }),
        createComponent(library.Tabs.Panel, { value: "one", children: "One panel" }),
        createComponent(library.Tabs.Panel, { value: "two", children: "Two panel" }),
        createComponent(library.Tabs.Panel, { value: "three", children: "Three panel" }),
      ];
    },
  });
}

function renderProbe() {
  return renderToString(() =>
    createComponent(library.SolixProvider, {
      theme: library.createTheme({ spacing: { md: "1rem" } }),
      cssVariablesSelector: ":root",
      getStyleNonce: () => nonce,
      get children() {
        return [tabsOf(true), tabsOf(false)];
      },
    }),
  );
}

function setStrict(strict: boolean): void {
  Reflect.set(globalThis, "__UI_SDK_STRICT__", strict);
}

function renderWithStrict(strict: boolean): { html: string; warnings: string[] } {
  setStrict(strict);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    return { html: renderProbe(), warnings: warn.mock.calls.map((args) => args.join(" ")) };
  } finally {
    warn.mockRestore();
    setStrict(false);
  }
}

test("strict on and strict off render the same correct Tabs and provider markup with no SDK warning", () => {
  const off = renderWithStrict(false);
  const on = renderWithStrict(true);

  expect(off.warnings).toEqual([]);
  expect(on.warnings).toEqual([]);
  expect(on.html).toBe(off.html);
  expect(on.html).toContain('role="tab"');
  expect(on.html).toContain('aria-selected="true"');
  expect(on.html).toContain('aria-disabled="true"');
  expect(on.html).toContain(`nonce="${nonce}"`);
});

test("the strict flag is read when a warning is emitted, after the seam and SDK modules have loaded", async () => {
  const headless = (await import(join(dist, "headless.js"))) as typeof Headless;
  function ConflictingControl() {
    headless.createBehaviour(headless.tabs, () => ({
      value: "one",
      defaultValue: "one",
      onValueChange: () => undefined,
    }));
    return null;
  }

  setStrict(false);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    renderToString(() => createComponent(ConflictingControl, {}));
    expect(warn.mock.calls.flat().join(" ")).toContain("got `value` and `defaultValue`");

    setStrict(true);
    expect(() => renderToString(() => createComponent(ConflictingControl, {}))).toThrow(
      "got `value` and `defaultValue`",
    );
  } finally {
    warn.mockRestore();
    setStrict(false);
  }
});

type StrictProbeResult = {
  strictOffWarnings: number;
  strictOffThrew: boolean;
  strictOnThrew: boolean;
};

const probeScript = `
import { createComponent, renderToString } from "@solidjs/web";
const headless = await import("./dist/headless.js");
function ConflictingControl() {
  headless.createBehaviour(headless.tabs, () => ({
    value: "one",
    defaultValue: "one",
    onValueChange: () => undefined,
  }));
  return null;
}
function probe(strict) {
  globalThis.__UI_SDK_STRICT__ = strict;
  const warnings = [];
  const original = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));
  try {
    renderToString(() => createComponent(ConflictingControl, {}));
    return { warnings: warnings.length, threw: false };
  } catch {
    return { warnings: warnings.length, threw: true };
  } finally {
    console.warn = original;
  }
}
const off = probe(false);
const on = probe(true);
console.log(JSON.stringify({
  strictOffWarnings: off.warnings,
  strictOffThrew: off.threw,
  strictOnThrew: on.threw,
}));
`;

async function strictProbeInNode(development: boolean): Promise<StrictProbeResult> {
  const args = [
    ...(development ? ["--conditions=development"] : []),
    "--input-type=module",
    "-e",
    probeScript,
  ];
  const { stdout } = await promisify(execFile)(process.execPath, args, {
    cwd: join(dist, ".."),
  });
  return JSON.parse(stdout) as StrictProbeResult;
}

test("the SDK strict warning exists only in the development export condition", async () => {
  const production = await strictProbeInNode(false);
  const development = await strictProbeInNode(true);

  expect(production).toEqual({
    strictOffWarnings: 0,
    strictOffThrew: false,
    strictOnThrew: false,
  });
  expect(development).toEqual({
    strictOffWarnings: 1,
    strictOffThrew: false,
    strictOnThrew: true,
  });
});
