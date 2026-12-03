import { createComponent, render } from "@solidjs/web";
import { expect, test, vi } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";
import type * as Library from "#/src/index.ts";

const headless = (await import("#/dist/headless.js")) as typeof Headless;
const library = (await import("#/dist/index.js")) as unknown as typeof Library;

function setStrict(strict: boolean): void {
  Reflect.set(globalThis, "__UI_SDK_STRICT__", strict);
}

function tabsProbe() {
  return createComponent(library.Tabs, {
    defaultValue: "one",
    allowTabDeactivation: true,
    get children() {
      return [
        createComponent(library.Tabs.List, {
          "aria-label": "browser strict probe",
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

function mountCorrect(strict: boolean): { html: string; warnings: string[]; close: () => void } {
  const host = document.createElement("div");
  document.body.append(host);
  setStrict(strict);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const dispose = render(() => tabsProbe(), host);
  warn.mockRestore();
  setStrict(false);
  return {
    html: host.innerHTML,
    warnings: warn.mock.calls.map((args) => args.join(" ")),
    close: () => {
      dispose();
      host.remove();
    },
  };
}

test("strict on and strict off mount the same correct Tabs in a browser with no SDK warning", () => {
  const off = mountCorrect(false);
  const on = mountCorrect(true);
  try {
    expect(off.warnings).toEqual([]);
    expect(on.warnings).toEqual([]);
    expect(on.html.replaceAll(/ui-sdk-cl-\d+/g, "ui-sdk-cl-probe")).toBe(
      off.html.replaceAll(/ui-sdk-cl-\d+/g, "ui-sdk-cl-probe"),
    );
    expect(on.html).toContain('role="tab"');
    expect(on.html).toContain('aria-selected="true"');
    expect(on.html).toContain('aria-disabled="true"');
  } finally {
    off.close();
    on.close();
  }
});

function ConflictingControl() {
  headless.createBehaviour(headless.tabs, () => ({
    value: "one",
    defaultValue: "one",
    onValueChange: () => undefined,
  }));
  return null;
}

test("intentional SDK misuse warns with strict off and throws with strict on after module evaluation", () => {
  const host = document.createElement("div");
  document.body.append(host);
  setStrict(false);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  try {
    const dispose = render(() => createComponent(ConflictingControl, {}), host);
    dispose();
    expect(warn.mock.calls.flat().join(" ")).toContain("got `value` and `defaultValue`");

    setStrict(true);
    expect(() => render(() => createComponent(ConflictingControl, {}), host)).toThrow(
      "got `value` and `defaultValue`",
    );
  } finally {
    warn.mockRestore();
    setStrict(false);
    host.remove();
  }
});
