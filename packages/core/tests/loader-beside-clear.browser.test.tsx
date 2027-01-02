import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import type * as Dates from "../../dates/src/index.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const {
  Autocomplete,
  Cascader,
  DateInput,
  DatePickerInput,
  FileInput,
  MultiSelect,
  Select,
  TimePicker,
} = await builtLibraries<typeof Library & typeof Dates>();

beforeAll(linkLibraryStylesheets);

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

type Given = {
  readonly loading: boolean;
  readonly loadingPosition?: "left" | "right";
  readonly clearSectionMode?: Library.ClearSectionMode;
  readonly size?: string;
};

const field = { label: "Tea", clearable: true } as const;
const teas = ["Sencha", "Matcha"];
const tree = [{ value: "sencha", label: "Sencha" }];
const file = new File(["a"], "sencha.png", { type: "image/png" });

function mounted(view: (given: Given) => JSX.Element, first: Given) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "20rem";
  const [given, setGiven] = createSignal(first);
  const dispose = render(
    () =>
      view({
        get loading() {
          return given().loading;
        },
        get loadingPosition() {
          return given().loadingPosition;
        },
        get clearSectionMode() {
          return given().clearSectionMode;
        },
        get size() {
          return given().size;
        },
      }),
    host,
  );
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const all = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)];
  return {
    give: (next: Given) => {
      setGiven(next);
      flush();
    },
    clear: () => all(".osechi-InputClearButton-root, [aria-label='Clear']")[0],
    loaders: () => all(".osechi-Loader-root"),
    right: () => all('[data-position="right"]')[0],
    busy: () => all("[aria-busy='true']").length,
  };
}

function clearsWhileItLoads(name: string, view: (given: Given) => JSX.Element) {
  test(`${name} keeps its clear button beside a loader at the right`, async () => {
    const { busy, clear, give, loaders, right } = mounted(view, { loading: false });
    const button = clear();
    expect(button).toBeDefined();
    give({ loading: true });
    expect(clear(), "the same button").toBe(button);
    expect(loaders()).toHaveLength(1);
    expect(busy(), "one busy control").toBe(1);
    const unsized = right()?.getBoundingClientRect().width;
    give({ loading: true, size: "sm" });
    expect(unsized, "no size is sm").toBe(right()?.getBoundingClientRect().width);
    for (const size of ["xs", "sm", "md", "lg", "xl", "60px"]) {
      give({ loading: true, size });
      const [pressed, turning, section] = [button, loaders()[0], right()].map((each) =>
        (each as HTMLElement).getBoundingClientRect(),
      ) as [DOMRect, DOMRect, DOMRect];
      expect(turning.left, `${size}: apart`).toBeGreaterThanOrEqual(pressed.right - 1);
      expect(pressed.left, `${size}: start`).toBeGreaterThanOrEqual(section.left);
      expect(turning.right, `${size}: end`).toBeLessThanOrEqual(section.right);
    }

    await userEvent.click(button as HTMLElement);
    await expect.poll(clear).toBeUndefined();
    expect(loaders(), "the loader stays after the clear").toHaveLength(1);
    expect(busy()).toBe(1);
  });

  test(`clearSectionMode and the left side decide what ${name} shows`, () => {
    const { busy, clear, give, loaders } = mounted(view, {
      loading: true,
      clearSectionMode: "clear",
    });
    const shown = () => {
      const button = clear();
      return { clear: button !== undefined, loaders: loaders().length, busy: busy() };
    };
    expect(shown(), "clear").toEqual({ clear: true, loaders: 0, busy: 1 });
    give({ loading: true, clearSectionMode: "rightSection" });
    expect(shown(), "rightSection").toEqual({ clear: false, loaders: 1, busy: 1 });
    give({ loading: true, loadingPosition: "left" });
    expect(shown(), "left").toEqual({ clear: true, loaders: 1, busy: 1 });
    give({ loading: false });
    expect(shown(), "loaded").toEqual({ clear: true, loaders: 0, busy: 0 });
  });
}

clearsWhileItLoads("a select", (given) => (
  <Select {...field} {...given} data={teas} defaultValue="Sencha" />
));

clearsWhileItLoads("a select of several values", (given) => (
  <MultiSelect {...field} {...given} data={teas} defaultValue={["Sencha"]} />
));

clearsWhileItLoads("a text field with suggestions", (given) => (
  <Autocomplete {...field} {...given} data={teas} defaultValue="Sencha" />
));

clearsWhileItLoads("a field that chooses in a tree", (given) => (
  <Cascader {...field} {...given} data={tree} defaultValue={["sencha"]} />
));

clearsWhileItLoads("a field that takes files", (given) => (
  <FileInput {...field} {...given} defaultValue={file} />
));

clearsWhileItLoads("a field that takes a date", (given) => (
  <DatePickerInput {...field} {...given} defaultValue="2026-03-14" />
));

clearsWhileItLoads("a field to type a date in", (given) => (
  <DateInput {...field} {...given} defaultValue="2026-03-14" />
));

clearsWhileItLoads("a field that takes a time", (given) => (
  <TimePicker
    {...field}
    {...given}
    defaultValue="10:30"
    clearButtonProps={{ "aria-label": "Clear" }}
  />
));

test("an aria-busy given through attributes stays while the loader is beside the clear button", () => {
  const { busy } = mounted(
    (given) => (
      <Select
        {...field}
        {...given}
        data={teas}
        defaultValue="Sencha"
        attributes={{ input: { "aria-busy": "false" } }}
      />
    ),
    { loading: true },
  );
  expect(busy()).toBe(0);
});

test("a field of several values keeps an aria-busy given to its inner field", () => {
  const { busy } = mounted(
    (given) => (
      <MultiSelect
        {...field}
        {...given}
        data={teas}
        defaultValue={["Sencha"]}
        attributes={{ inputField: { "aria-busy": "true" } }}
      />
    ),
    { loading: false },
  );
  expect(busy()).toBe(1);
});
