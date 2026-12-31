import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionEntry, Props } from "#/spec/format.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";

type ToggleEntry = FunctionEntry<{
  readonly props: readonly ["checked", "defaultChecked", "onChange", "readOnly", "size", "value"];
  readonly parts: readonly [];
  readonly variables: readonly [];
  readonly exports: readonly [];
}>;

type Toggle = {
  readonly component: "Checkbox" | "Switch";
  readonly control: (props?: Props) => Fixture;
  readonly inputOf: (root: Element) => HTMLInputElement;
  readonly paintedOf: (root: Element) => HTMLElement;
  readonly heights: { readonly lg: string; readonly xs: string };
};

const seen: string[] = [];

const hears = {
  onClick: () => seen.push("click"),
  onChange: (event: Event) =>
    seen.push(`change ${String((event.currentTarget as HTMLInputElement).checked)}`),
};

export function inAForm(root: HTMLElement, check: (form: HTMLFormElement) => void): void {
  const place = document.createComment("");
  root.replaceWith(place);
  const form = document.createElement("form");
  form.append(root);
  place.after(form);
  check(form);
  form.replaceWith(root);
  place.remove();
}

export function toggleEntries({
  component,
  control,
  inputOf,
  paintedOf,
  heights,
}: Toggle): readonly ToggleEntry[] {
  const inGroup = (group: Props, box: Props) =>
    unbuilt(`${component}Group`, { label: "Cities", ...group }, [
      unbuilt(component, { label: "Tokyo", value: "tyo", ...box }),
    ]);
  return [
    {
      id: `${component}.checked.held`,
      says: "checked marks the input and writes data-checked on the root, and checked={false} neither",
      about: "prop checked",
      status: "holds",
      fixture: control({ checked: true }),
      assert: ({ root, update }) => {
        const state = () => [inputOf(root).checked, root.hasAttribute("data-checked")];
        expect(state(), "true").toEqual([true, true]);
        update({ checked: false });
        expect(state(), "false").toEqual([false, false]);
      },
    },
    {
      id: `${component}.checked.refused`,
      says: "a press the app does not take calls onChange once with the new state in its event, and the input is as it was",
      about: "prop checked",
      status: "holds",
      fixture: control({ checked: false, onChange: hears.onChange }),
      assert: async ({ root }) => {
        seen.length = 0;
        inputOf(root).click();
        expect(seen, "onChange").toEqual(["change true"]);
        await inTheNextTask();
        expect(inputOf(root).checked, "the box").toBe(false);
        expect(root.hasAttribute("data-checked"), "data-checked").toBe(false);
      },
    },
    {
      id: `${component}.checked.default`,
      says: "defaultChecked marks the input at the start, a press takes the mark away, and the root has no data-checked",
      about: "prop defaultChecked",
      status: "holds",
      fixture: control({ defaultChecked: true }),
      assert: async ({ root }) => {
        const state = () => [inputOf(root).checked, root.hasAttribute("data-checked")];
        expect(state(), "at the start").toEqual([true, false]);
        inputOf(root).click();
        await inTheNextTask();
        expect(state(), "pressed").toEqual([false, false]);
      },
    },
    {
      id: `${component}.events.change`,
      says: "a press calls onClick, then onChange, once each, and the event's input holds the new state",
      about: "prop onChange",
      status: "holds",
      fixture: control(hears),
      assert: ({ root }) => {
        seen.length = 0;
        inputOf(root).click();
        inputOf(root).click();
        expect(seen).toEqual(["click", "change true", "click", "change false"]);
      },
    },
    {
      id: `${component}.read-only.held`,
      says: "with readOnly and checked the input follows the app alone: a press calls no onChange and changes nothing, and the input has the readonly attribute",
      about: "prop readOnly",
      status: "holds",
      fixture: control({ readOnly: true, checked: false, onChange: hears.onChange }),
      assert: async ({ root, update }) => {
        seen.length = 0;
        expect(inputOf(root).hasAttribute("readonly"), "readonly").toBe(true);
        for (const checked of [false, true]) {
          update({ checked });
          inputOf(root).click();
          await inTheNextTask();
          expect(inputOf(root).checked, `checked={${String(checked)}}`).toBe(checked);
        }
        expect(seen, "onChange").toEqual([]);
      },
    },
    {
      id: `${component}.read-only.own`,
      says: "with readOnly and defaultChecked a press calls onClick alone and the input stays checked",
      about: "prop readOnly",
      status: "holds",
      fixture: control({ readOnly: true, defaultChecked: true, ...hears }),
      assert: ({ root }) => {
        seen.length = 0;
        inputOf(root).click();
        expect(seen, "calls").toEqual(["click"]);
        expect(inputOf(root).checked, "the box").toBe(true);
      },
    },
    {
      id: `${component}.form.reset`,
      says: "a reset of the form brings defaultChecked back, and leaves an input whose app holds checked as the app has it",
      about: "prop defaultChecked",
      status: "holds",
      fixture: control({ defaultChecked: true }),
      assert: ({ root, update }) => {
        inAForm(root, (form) => {
          inputOf(root).click();
          form.reset();
          expect(inputOf(root).checked, "defaultChecked").toBe(true);
          update({ checked: true });
          update({ checked: false });
          form.reset();
          expect(inputOf(root).checked, "the app's").toBe(false);
        });
      },
    },
    {
      id: `${component}.group.item`,
      says: `in a ${component}.Group an item is checked, with data-checked, when the group's value has its value, whatever its own checked is`,
      about: "prop value",
      status: "holds",
      fixture: inGroup({ value: ["tyo"] }, { checked: false }),
      assert: ({ at, update }) => {
        const root = () => at({ of: component, part: "root" });
        const state = () => [inputOf(root()).checked, root().hasAttribute("data-checked")];
        expect(state(), "in the value").toEqual([true, true]);
        update({ value: [] });
        expect(state(), "not in the value").toEqual([false, false]);
      },
    },
    {
      id: `${component}.group.item-size`,
      says: `in a ${component}.Group an item takes its own size, or else the group's`,
      about: "prop size",
      status: "holds",
      fixture: inGroup({ size: "lg" }, {}),
      assert: ({ at, update }) => {
        const root = () => at({ of: component, part: "root" });
        const marks = () => [
          root().getAttribute("data-size"),
          computed(paintedOf(root()), "height"),
          computed(at({ of: component, part: "label" }), "font-size"),
        ];
        expect(marks(), "the group's").toEqual(["lg", heights.lg, "18px"]);
        update({ size: "xs" }, 1);
        expect(marks(), "its own").toEqual(["xs", heights.xs, "12px"]);
      },
    },
  ];
}
