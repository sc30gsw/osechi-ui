import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";

const headless = (await import("#/dist/headless.js")) as typeof Headless;

type Api = {
  getValue: () => string | null;
  setValue: (value: string | null) => boolean;
};

type ProbeProps = {
  value?: () => string | null;
  defaultValue?: string | null;
  cancel?: boolean;
  onValueChange?: (value: string | null) => void;
  capture: (api: Api) => void;
};

function ChangeProbe(props: ProbeProps) {
  const behaviour = headless.createBehaviour(headless.tabs, () => {
    if (props.value !== undefined) {
      return {
        value: props.value(),
        onValueChange: (selected: string | null, details: { cancel: () => void }) => {
          props.onValueChange?.(selected);
          if (props.cancel === true) details.cancel();
        },
      };
    }
    return {
      defaultValue: props.defaultValue ?? null,
      onValueChange: (selected: string | null, details: { cancel: () => void }) => {
        props.onValueChange?.(selected);
        if (props.cancel === true) details.cancel();
      },
    };
  });
  props.capture(behaviour.api);
  return null;
}

function mount(props: Omit<ProbeProps, "capture">) {
  const host = document.createElement("div");
  document.body.append(host);
  let api: Api | undefined;
  const dispose = render(
    () => createComponent(ChangeProbe, { ...props, capture: (given) => (api = given) }),
    host,
  );
  return {
    api: api as Api,
    close: () => {
      dispose();
      host.remove();
    },
  };
}

test("cancel refuses an uncontrolled SDK Tabs change before the store moves", () => {
  const accepted = mount({ defaultValue: "one" });
  const canceled = mount({ defaultValue: "one", cancel: true });
  try {
    expect(accepted.api.setValue("two")).toBe(true);
    expect(canceled.api.setValue("two")).toBe(false);
    expect(accepted.api.getValue()).toBe("two");
    expect(canceled.api.getValue()).toBe("one");
  } finally {
    accepted.close();
    canceled.close();
  }
});

test("cancel refuses a controlled request without the controlled-component warning", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const held = mount({ value: () => "one" });
  const canceled = mount({ value: () => "one", cancel: true });
  try {
    vi.stubGlobal("__UI_SDK_STRICT__", false);
    expect(held.api.setValue("two")).toBe(true);
    expect(canceled.api.setValue("two")).toBe(false);
    expect(held.api.getValue()).toBe("one");
    expect(canceled.api.getValue()).toBe("one");

    await vi.advanceTimersByTimeAsync(1100);

    const warnings = warn.mock.calls.map((args) => args.join(" "));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('asked for `value` "two"');
    expect(warnings[0]).toContain("call `details.cancel()`");
  } finally {
    vi.unstubAllGlobals();
    warn.mockRestore();
    held.close();
    canceled.close();
  }
});

test("a controlled parent that accepts the request moves the value without a warning", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const [value, setValue] = createSignal<string | null>("one");
  const requests: (string | null)[] = [];
  const probe = mount({
    value,
    onValueChange: (selected) => {
      requests.push(selected);
      setValue(selected);
    },
  });
  try {
    expect(probe.api.setValue("two")).toBe(true);
    expect(requests).toEqual(["two"]);
    await Promise.resolve();
    expect(value()).toBe("two");
    expect(probe.api.getValue()).toBe("two");

    await vi.advanceTimersByTimeAsync(1100);

    expect(warn.mock.calls).toEqual([]);
  } finally {
    warn.mockRestore();
    probe.close();
  }
});
