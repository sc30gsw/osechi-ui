import { expect } from "vite-plus/test";
import { elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";

const reference = {
  props: [
    "withSeconds",
    "minTime",
    "maxTime",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const label = "Start";

const field = (props: PropsOf<"TimeInput"> = {}) => fixture("TimeInput", { label, ...props });

const inputIn = (root: Element) => root.querySelector("input") as HTMLInputElement;

function leftWith(root: Element, value: string): string {
  const input = inputIn(root);
  input.value = value;
  input.focus();
  input.blur();
  return input.value;
}

function leftAlone(value: string): string {
  const host = document.body.appendChild(document.createElement("div"));
  const input = host.appendChild(document.createElement("input"));
  input.type = "time";
  input.step = "1";
  const kept = leftWith(host, value);
  host.remove();
  return kept;
}

const heard: string[] = [];

const hears = (name: string) => (event: { readonly currentTarget: HTMLInputElement }) =>
  heard.push(`${name} ${event.currentTarget.value}`);

const entries: readonly Entry[] = [
  {
    id: "TimeInput.type.always",
    says: "the control is a native input of type time, whatever type the caller, the input's attributes or a theme give",
    about: "shared attributes",
    fixture: {
      ...unbuilt("TimeInput", {
        label,
        type: "text",
        attributes: { input: { type: "number" } },
      }),
      provider: {
        unbuilt: { theme: { components: { TimeInput: { defaultProps: { type: "date" } } } } },
      },
    },
    assert: ({ root, update }) => {
      expect(inputIn(root).type, "a given type").toBe("time");
      update({ type: undefined });
      expect(inputIn(root).type, "the theme's").toBe("time");
    },
    status: "holds",
  },
  {
    id: "TimeInput.theme.element",
    says: "a theme's component for Input or renderRoot for InputBase leaves the control a native input of type time",
    about: "shared attributes",
    fixture: {
      ...unbuilt("TimeInput", { label, required: true }),
      provider: {
        unbuilt: {
          theme: {
            components: {
              Input: { defaultProps: { component: "textarea" } },
              InputBase: { defaultProps: { renderRoot: elementRoot("button") } },
            },
          },
        },
      },
    },
    assert: ({ root, at }) => {
      const control = at({ part: "input" });
      expect(control, "the element").toBe(inputIn(root));
      expect(control.getAttribute("type"), "its type").toBe("time");
      expect(control.hasAttribute("required"), "required").toBe(true);
    },
    status: "holds",
  },
  {
    id: "TimeInput.seconds.step",
    says: "step is 60, or 1 with withSeconds, and a step it is given wins over both",
    about: "prop withSeconds",
    fixture: field(),
    assert: ({ root, update }) => {
      const step = () => inputIn(root).getAttribute("step");
      expect(step(), "unset").toBe("60");
      update({ withSeconds: true });
      expect(step(), "withSeconds").toBe("1");
      update({ step: 900 });
      expect(step(), "a given step").toBe("900");
    },
    status: "holds",
  },
  {
    id: "TimeInput.seconds.held",
    says: "a time with seconds that the app holds is valid without withSeconds, and the time the app holds is the one a form resets to",
    about: "prop withSeconds",
    fixture: field({ value: "12:30:15" }),
    assert: ({ root, update }) => {
      const input = inputIn(root);
      expect(input.validity.stepMismatch, "held").toBe(false);
      update({ value: "09:15:20" });
      expect(input.value, "held after").toBe("09:15:20");
      expect(input.validity.stepMismatch, "held after").toBe(false);
      expect(input.defaultValue, "what a form resets to").toBe("09:15:20");
    },
    status: "holds",
  },
  {
    id: "TimeInput.seconds.started",
    says: "a time an input starts with keeps its seconds and is what a form resets to",
    about: "prop withSeconds",
    fixture: field({ defaultValue: "12:30:15" }),
    assert: ({ root }) => {
      const input = inputIn(root);
      expect(input.value, "shown").toBe("12:30:15");
      expect(input.validity.stepMismatch, "its steps").toBe(false);
      expect(input.defaultValue, "what a form resets to").toBe("12:30:15");
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.min",
    says: "an input left with a time before minTime takes minTime, and one at or after it keeps its time",
    about: "prop minTime",
    fixture: field({ minTime: "10:00" }),
    assert: ({ root, update }) => {
      expect(leftWith(root, "09:59"), "a minute before").toBe("10:00");
      expect(leftWith(root, "10:00"), "at the limit").toBe("10:00");
      expect(leftWith(root, "11:00"), "after").toBe("11:00");
      update({ minTime: undefined });
      expect(leftWith(root, "09:59"), "with no limit").toBe("09:59");
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.max",
    says: "an input left with a time after maxTime takes maxTime, and one at or before it keeps its time",
    about: "prop maxTime",
    fixture: field({ maxTime: "18:00" }),
    assert: ({ root, update }) => {
      expect(leftWith(root, "18:01"), "a minute after").toBe("18:00");
      expect(leftWith(root, "18:00"), "at the limit").toBe("18:00");
      expect(leftWith(root, "11:00"), "before").toBe("11:00");
      update({ maxTime: undefined });
      expect(leftWith(root, "18:01"), "with no limit").toBe("18:01");
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.empty",
    says: "an input left empty stays empty, and an empty limit limits nothing",
    about: "prop minTime",
    fixture: field({ minTime: "10:00", maxTime: "18:00" }),
    assert: ({ root, update }) => {
      expect(leftWith(root, ""), "no time").toBe("");
      update({ minTime: "", maxTime: "" });
      expect(leftWith(root, "00:00"), "empty limits").toBe("00:00");
      expect(leftWith(root, "23:59"), "empty limits").toBe("23:59");
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.seconds",
    says: "with withSeconds the limits hold to the second, and without it the seconds of a time are not looked at",
    about: "prop withSeconds",
    fixture: field({ withSeconds: true, minTime: "10:00:30", maxTime: "18:00:30" }),
    assert: ({ root, update }) => {
      expect(leftWith(root, "10:00:29"), "a second before").toBe("10:00:30");
      expect(leftWith(root, "18:00:31"), "a second after").toBe("18:00:30");
      expect(leftWith(root, "10:00:30"), "at the limit").toBe("10:00:30");
      update({ withSeconds: false });
      expect(leftWith(root, "10:00:29"), "the limit's own minute").toBe("10:00:29");
      expect(leftWith(root, "09:59:59"), "the minute before").toBe("10:00:30");
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.seconds-left-out",
    says: "with withSeconds a time that the browser keeps without seconds, or held to a limit written without them, is compared by its minute alone",
    about: "prop withSeconds",
    fixture: field({ withSeconds: true, minTime: "10:00:30", maxTime: "18:00" }),
    assert: ({ root }) => {
      const kept = leftAlone("10:00");
      expect(["10:00", "10:00:00"], "what the browser keeps").toContain(kept);
      expect(leftWith(root, "10:00"), "a time without seconds").toBe(
        kept === "10:00" ? "10:00" : "10:00:30",
      );
      expect(leftWith(root, "09:59"), "the minute before").toBe("10:00:30");
      expect(leftWith(root, "18:00:59"), "a limit without seconds").toBe("18:00:59");
      expect(leftWith(root, "18:01:00"), "the minute after").toBe("18:00");
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.native",
    says: "the limits are the input's own min and max, which it does without where minTime is later than maxTime, and a min or max it is given wins",
    about: "prop minTime",
    fixture: field({ minTime: "09:00", maxTime: "17:00" }),
    assert: ({ root, update }) => {
      const limits = () => ["min", "max"].map((name) => inputIn(root).getAttribute(name));
      expect(limits(), "both").toEqual(["09:00", "17:00"]);
      update({ minTime: "22:00", maxTime: "06:00" });
      expect(limits(), "in the wrong order").toEqual([null, null]);
      update({ maxTime: "" });
      expect(limits(), "an empty one").toEqual(["22:00", null]);
      update({ min: "08:00", max: "23:00" });
      expect(limits(), "given").toEqual(["08:00", "23:00"]);
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.valid",
    says: "a time that the component leaves as it is keeps the form valid, in the last minute of a limit written without seconds",
    about: "prop maxTime",
    fixture: field({ withSeconds: true, maxTime: "17:00" }),
    assert: ({ root }) => {
      expect(leftWith(root, "17:00:30"), "within the last minute").toBe("17:00:30");
      expect(inputIn(root).validity.valid, "within the last minute").toBe(true);
      const input = inputIn(root);
      input.value = "17:01:00";
      expect(input.validity.rangeOverflow, "the minute after").toBe(true);
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.valid-started",
    says: "a time that starts with seconds is valid without withSeconds, and so is the limit that a later one turns into",
    about: "prop minTime",
    fixture: field({ minTime: "10:00", maxTime: "18:00", defaultValue: "12:30:15" }),
    assert: ({ root }) => {
      const { validity } = inputIn(root);
      expect(validity.valid, "at first").toBe(true);
      expect(leftWith(root, "19:30"), "past the limit").toBe("18:00");
      expect(validity.valid, "the limit").toBe(true);
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.whole-minutes",
    says: "a time that starts as whole minutes, written with seconds or not, keeps the native limits and the step of a minute",
    about: "prop maxTime",
    fixture: field({ minTime: "10:00", maxTime: "18:00", defaultValue: "12:30:00" }),
    assert: ({ root }) => {
      const input = inputIn(root);
      expect(input.getAttribute("step"), "step").toBe("60");
      expect(input.validity.valid, "at first").toBe(true);
      input.value = "19:30";
      expect(input.validity.rangeOverflow, "past the limit").toBe(true);
    },
    status: "holds",
  },
  {
    id: "TimeInput.empty.typed",
    says: "data-empty marks the input while it holds no time",
    about: "shared attributes",
    fixture: field(),
    assert: async ({ root }) => {
      const input = inputIn(root);
      const isMarked = () => input.hasAttribute("data-empty");
      const type = (value: string) => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      expect(isMarked(), "at first").toBe(true);
      type("10:30");
      await expect.poll(isMarked, { message: "with a time" }).toBe(false);
      type("");
      await expect.poll(isMarked, { message: "emptied" }).toBe(true);
    },
    status: "holds",
  },
  {
    id: "TimeInput.empty.held",
    says: "data-empty follows the time the app holds",
    about: "shared attributes",
    fixture: field({ value: "" }),
    assert: ({ root, update }) => {
      expect(inputIn(root).hasAttribute("data-empty"), "none").toBe(true);
      update({ value: "10:30" });
      expect(inputIn(root).hasAttribute("data-empty"), "a time").toBe(false);
    },
    status: "holds",
  },
  {
    id: "TimeInput.empty.started",
    says: "an input that starts with a time has no data-empty",
    about: "shared attributes",
    fixture: field({ defaultValue: "10:30" }),
    assert: ({ root }) => {
      expect(inputIn(root).hasAttribute("data-empty")).toBe(false);
    },
    status: "holds",
  },
  {
    id: "TimeInput.limits.heard",
    says: "onBlur hears the time as it was left, then onInput and onChange hear the limit once each, and a time within the limits calls neither",
    about: "prop maxTime",
    fixture: field({
      maxTime: "18:00",
      onBlur: hears("blur"),
      onInput: hears("input"),
      onChange: hears("change"),
    }),
    assert: ({ root }) => {
      heard.length = 0;
      leftWith(root, "19:30");
      expect(heard, "past the limit").toEqual(["blur 19:30", "input 18:00", "change 18:00"]);
      heard.length = 0;
      leftWith(root, "17:00");
      expect(heard, "within the limits").toEqual(["blur 17:00"]);
    },
    status: "holds",
  },
  {
    id: "TimeInput.attributes.no-children",
    says: "a TimeInput shows no children it is given",
    about: "shared attributes",
    fixture: unbuilt("TimeInput", { "aria-label": label }, "Words"),
    assert: ({ root }) => {
      expect(root.textContent, "no children").toBe("");
    },
    status: "holds",
  },
];

export const timeInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...entriesOverInputBase("TimeInput", (area) => `TimeInput.${area}`),
    ...fieldEntries("TimeInput", (area) => `TimeInput.${area}`),
  ],
};
