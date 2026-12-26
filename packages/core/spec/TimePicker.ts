import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { entriesOverInputBase } from "#/spec/field-members.ts";

const reference = {
  props: [
    "type",
    "value",
    "defaultValue",
    "onChange",
    "clearable",
    "clearSectionMode",
    "clearButtonProps",
    "name",
    "form",
    "hiddenInputProps",
    "min",
    "max",
    "format",
    "hoursStep",
    "minutesStep",
    "secondsStep",
    "withSeconds",
    "hoursInputLabel",
    "minutesInputLabel",
    "secondsInputLabel",
    "amPmInputLabel",
    "amPmLabels",
    "withDropdown",
    "popoverProps",
    "onFocus",
    "onBlur",
    "hoursInputProps",
    "minutesInputProps",
    "secondsInputProps",
    "amPmSelectProps",
    "readOnly",
    "disabled",
    "pasteSplit",
    "hoursRef",
    "minutesRef",
    "secondsRef",
    "amPmRef",
    "presets",
    "closeDropdownOnPresetSelect",
    "maxDropdownContentHeight",
    "scrollAreaProps",
    "reverseTimeControlsList",
    "hoursPlaceholder",
    "minutesPlaceholder",
    "secondsPlaceholder",
    "minHoursDigits",
    "success",
  ],
  parts: [
    "fieldsRoot",
    "fieldsGroup",
    "field",
    "controlsList",
    "controlsListGroup",
    "control",
    "dropdown",
    "presetsRoot",
    "presetsGroup",
    "presetsGroupLabel",
    "presetControl",
    "scrollarea",
  ],
  variables: ["--input-height", "--control-font-size"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const labels = {
  hoursInputLabel: "Hours",
  minutesInputLabel: "Minutes",
  secondsInputLabel: "Seconds",
  amPmInputLabel: "Day period",
};

const picker = (props: PropsOf<"TimePicker"> = {}) =>
  fixture("TimePicker", { label: "Start", ...labels, ...props });

const inlineDropdown = { withDropdown: true, popoverProps: { withinPortal: false } } as const;

const heard: string[] = [];
const hears = { onChange: (time: string) => void heard.push(time) };

const fieldsReceived = new Map<Element, string[]>();
const received = (name: string) => (field: Element) => {
  fieldsReceived.set(field, [...(fieldsReceived.get(field) ?? []), name]);
};

type Field = HTMLInputElement | HTMLSelectElement;

const fieldsIn = (root: Element) => [
  ...root.querySelectorAll<Field>('[role="spinbutton"], [data-am-pm]'),
];

const shown = (root: Element) => fieldsIn(root).map(({ value }) => value);

const hiddenIn = (root: Element) =>
  root.querySelector<HTMLInputElement>('input[type="hidden"]') as HTMLInputElement;

const focusedIn = (root: Element) =>
  fieldsIn(root).findIndex((field) => field === document.activeElement);

function typeIn(root: Element, index: number, text: string): void {
  const field = fieldsIn(root)[index];
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

function press(root: Element, key: string, init: KeyboardEventInit = {}): boolean {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  document.activeElement?.dispatchEvent(event);
  return event.defaultPrevented;
}

function paste(root: Element, text: string): void {
  const field = fieldsIn(root)[0];
  field.focus();
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", text);
  const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: clipboardData });
  field.dispatchEvent(event);
}

const partsOf = (root: ParentNode, part: string) => [
  ...root.querySelectorAll<HTMLElement>(`.osechi-TimePicker-${part}`),
];

const textsOf = (elements: readonly Element[]) => elements.map(({ textContent }) => textContent);

const settled = () => new Promise((resolve) => setTimeout(resolve));

const isOpen = (container: ParentNode) => partsOf(container, "dropdown").length === 1;

const holds = { status: "holds" } as const;

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "TimePicker.value.shown",
    says: "the fields and the hidden input follow value, and an empty one empties them",
    about: "prop value",
    fixture: picker({ value: "09:05", name: "start", form: "booking" }),
    assert: ({ root, update }) => {
      expect(shown(root), "09:05").toEqual(["09", "05"]);
      expect(hiddenIn(root).value, "hidden").toBe("09:05");
      expect([hiddenIn(root).name, hiddenIn(root).getAttribute("form")]).toEqual([
        "start",
        "booking",
      ]);
      update({ value: "18:30" });
      expect(shown(root), "18:30").toEqual(["18", "30"]);
      update({ value: "" });
      expect(shown(root), "none").toEqual(["", ""]);
      expect(hiddenIn(root).value, "hidden with none").toBe("");
    },
  },
  {
    ...holds,
    id: "TimePicker.value.typed",
    says: "onChange hears a time once every field has a value, then each change of it, and one empty string when a field loses its value",
    about: "prop onChange",
    fixture: picker(hears),
    assert: ({ root }) => {
      heard.length = 0;
      typeIn(root, 0, "9");
      expect(heard, "hours alone").toEqual([]);
      typeIn(root, 1, "30");
      expect(heard, "both").toEqual(["09:30"]);
      typeIn(root, 1, "45");
      expect(heard, "another minute").toEqual(["09:30", "09:45"]);
      press(root, "Backspace");
      press(root, "Backspace");
      expect(heard, "without minutes").toEqual(["09:30", "09:45", ""]);
      expect(shown(root), "the hours stay").toEqual(["09", ""]);
    },
  },
  {
    ...holds,
    id: "TimePicker.value.emptied",
    says: "a field emptied by the user leaves the others when the app gives the empty string back, and an empty string the app gives by itself empties every field",
    about: "prop value",
    fixture: picker({ value: "12:30" }),
    assert: ({ root, update }) => {
      update({ onChange: (value: string) => update({ value }) });
      fieldsIn(root)[1].focus();
      press(root, "Backspace");
      expect(shown(root), "given back").toEqual(["12", ""]);
      typeIn(root, 1, "45");
      expect(shown(root), "typed again").toEqual(["12", "45"]);
      update({ value: "" });
      expect(shown(root), "the app's own").toEqual(["", ""]);
    },
  },
  {
    ...holds,
    id: "TimePicker.default-value.start",
    says: "defaultValue is the time at first, and typing then changes it",
    about: "prop defaultValue",
    fixture: picker({ defaultValue: "10:20", ...hears }),
    assert: ({ root }) => {
      expect(shown(root), "at first").toEqual(["10", "20"]);
      typeIn(root, 0, "11");
      expect(shown(root), "typed").toEqual(["11", "20"]);
      expect(hiddenIn(root).value, "hidden").toBe("11:20");
    },
  },
  {
    ...holds,
    id: "TimePicker.format.twelve",
    says: "format 12h counts the hours to 12 and adds a field for the day period, and a changed format shows the same time",
    about: "prop format",
    fixture: picker({ defaultValue: "18:30", format: "12h" }),
    assert: ({ root, update }) => {
      expect(shown(root), "12h").toEqual(["06", "30", "PM"]);
      expect(hiddenIn(root).value, "hidden").toBe("18:30");
      update({ format: "24h" });
      expect(shown(root), "24h").toEqual(["18", "30"]);
      fieldsIn(root)[1].focus();
      press(root, "Backspace");
      update({ format: "12h" });
      expect(shown(root), "the hours alone").toEqual(["06", "", "PM"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.am-pm-labels.options",
    says: "amPmLabels name the two halves of the day, and new labels keep the time",
    about: "prop amPmLabels",
    fixture: picker({
      defaultValue: "18:30",
      format: "12h",
      amPmLabels: { am: "a.m.", pm: "p.m." },
    }),
    assert: ({ root, update }) => {
      expect(textsOf([...root.querySelectorAll("option")])).toEqual(["--", "a.m.", "p.m."]);
      expect(shown(root)[2]).toBe("p.m.");
      update({ amPmLabels: { am: "before noon", pm: "after noon" } });
      expect(shown(root), "new labels").toEqual(["06", "30", "after noon"]);
      expect(hiddenIn(root).value, "the same time").toBe("18:30");
    },
  },
  {
    ...holds,
    id: "TimePicker.with-seconds.field",
    says: "withSeconds adds a field, and a time then needs its seconds",
    about: "prop withSeconds",
    fixture: picker({ withSeconds: true, ...hears }),
    assert: ({ root }) => {
      heard.length = 0;
      typeIn(root, 0, "10");
      typeIn(root, 1, "20");
      expect(heard, "without seconds").toEqual([]);
      typeIn(root, 2, "30");
      expect(heard, "whole").toEqual(["10:20:30"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.type.duration",
    says: "a duration takes hours past 24, ignores format, and shows as many dashes as minHoursDigits",
    about: "prop type",
    fixture: picker({ type: "duration", format: "12h", minHoursDigits: 3, ...hears }),
    assert: ({ root }) => {
      heard.length = 0;
      expect(fieldsIn(root), "no day period").toHaveLength(2);
      expect(fieldsIn(root)[0].getAttribute("placeholder"), "dashes").toBe("---");
      typeIn(root, 0, "125");
      expect(focusedIn(root), "the hours keep the focus").toBe(0);
      typeIn(root, 1, "30");
      expect(heard).toEqual(["125:30"]);
    },
  },
];

const keyEntries: readonly Entry[] = [
  {
    ...holds,
    id: "TimePicker.keys.steps",
    says: "the arrow keys step a field, Home and End go to its ends, and each moves nothing else",
    about: "prop hoursStep",
    fixture: picker({ defaultValue: "10:20", hoursStep: 2 }),
    assert: ({ root }) => {
      fieldsIn(root)[0].focus();
      expect(press(root, "ArrowUp"), "prevented").toBe(true);
      expect(shown(root), "up").toEqual(["12", "20"]);
      press(root, "ArrowDown");
      press(root, "ArrowDown");
      expect(shown(root), "down twice").toEqual(["08", "20"]);
      press(root, "End");
      expect(shown(root)[0], "End").toBe("23");
      press(root, "Home");
      expect(shown(root)[0], "Home").toBe("00");
      expect(focusedIn(root), "focus").toBe(0);
    },
  },
  {
    ...holds,
    id: "TimePicker.minutes-step.steps",
    says: "minutesStep and secondsStep are what an arrow key adds to those fields",
    about: "prop minutesStep",
    fixture: picker({
      defaultValue: "10:20:30",
      withSeconds: true,
      minutesStep: 5,
      secondsStep: 10,
    }),
    assert: ({ root }) => {
      fieldsIn(root)[1].focus();
      press(root, "ArrowUp");
      fieldsIn(root)[2].focus();
      press(root, "ArrowDown");
      expect(shown(root)).toEqual(["10", "25", "20"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.keys.move",
    says: "ArrowRight and ArrowLeft move between the fields, and only the hours are a tab stop",
    about: "part field",
    fixture: picker({ format: "12h", defaultValue: "10:20" }),
    assert: ({ root }) => {
      expect(fieldsIn(root).map(({ tabIndex }) => tabIndex)).toEqual([0, -1, -1]);
      fieldsIn(root)[0].focus();
      press(root, "ArrowRight");
      expect(focusedIn(root), "right").toBe(1);
      press(root, "ArrowRight");
      expect(focusedIn(root), "right again").toBe(2);
      press(root, "ArrowLeft");
      press(root, "ArrowLeft");
      expect(focusedIn(root), "left twice").toBe(0);
    },
  },
  {
    ...holds,
    id: "TimePicker.keys.typed-on",
    says: "a field that can take no further digit gives the focus to the next one",
    about: "part field",
    fixture: picker(),
    assert: ({ root }) => {
      typeIn(root, 0, "1");
      expect(focusedIn(root), "1 can become 10").toBe(0);
      typeIn(root, 0, "12");
      expect(focusedIn(root), "12 cannot").toBe(1);
    },
  },
  {
    ...holds,
    id: "TimePicker.keys.typed-over",
    says: "a digit that makes a field pass its end starts the field again with that digit",
    about: "prop format",
    fixture: picker({ withSeconds: true }),
    assert: ({ root }) => {
      typeIn(root, 0, "2");
      typeIn(root, 0, "25");
      expect(shown(root)[0], "25 hours").toBe("05");
      typeIn(root, 2, "599");
      expect(shown(root)[2], "599 seconds").toBe("09");
    },
  },
  {
    ...holds,
    id: "TimePicker.keys.empties",
    says: "Backspace and Delete empty a field, and in an empty one they go back to the field before it",
    about: "prop withSeconds",
    fixture: picker({ defaultValue: "08:30", withSeconds: true }),
    assert: ({ root }) => {
      for (const key of ["Backspace", "Delete"]) {
        typeIn(root, 1, "30");
        fieldsIn(root)[2].focus();
        press(root, key);
        expect([focusedIn(root), ...shown(root)], `${key} goes back`).toEqual([1, "08", "30", ""]);
        press(root, key);
        expect([focusedIn(root), ...shown(root)], `${key} empties`).toEqual([1, "08", "", ""]);
        press(root, key);
        expect([focusedIn(root), ...shown(root)], `${key} again`).toEqual([0, "08", "", ""]);
      }
    },
  },
  {
    ...holds,
    id: "TimePicker.value.held",
    says: "a digit typed while the app holds the time leaves the caret after it, so the next digit follows it",
    about: "prop value",
    fixture: picker({ value: "12:00" }),
    assert: ({ root, update }) => {
      update({ onChange: (value: string) => update({ value }) });
      typeIn(root, 0, "0");
      const hours = fieldsIn(root)[0] as HTMLInputElement;
      expect([hours.value, hours.selectionStart, hours.selectionEnd]).toEqual(["00", 2, 2]);
    },
  },
  {
    ...holds,
    id: "TimePicker.value.selected",
    says: "a value the app gives to the field with the focus is selected, so the next digit replaces it",
    about: "prop value",
    fixture: picker({ value: "" }),
    assert: ({ root, update }) => {
      const hours = fieldsIn(root)[0] as HTMLInputElement;
      hours.focus();
      update({ value: "00:00" });
      expect([hours.value, hours.selectionStart, hours.selectionEnd]).toEqual(["00", 0, 2]);
    },
  },
  {
    ...holds,
    id: "TimePicker.keys.spinbutton",
    says: "each number field is a spinbutton that says its range and its value, and none while it is empty",
    about: "part field",
    fixture: picker(),
    assert: ({ root, update }) => {
      const range = (at: number) =>
        ["role", "aria-valuemin", "aria-valuemax", "aria-valuenow"].map((name) =>
          fieldsIn(root)[at].getAttribute(name),
        );
      expect(range(0), "hours").toEqual(["spinbutton", "0", "23", null]);
      expect(range(1), "minutes").toEqual(["spinbutton", "0", "59", null]);
      update({ value: "07:08" });
      expect(range(0)[3], "7").toBe("7");
    },
  },
  {
    ...holds,
    id: "TimePicker.read-only.keys",
    says: "a readOnly picker keeps its time through keys and a paste",
    about: "prop readOnly",
    fixture: picker({ readOnly: true, defaultValue: "10:20", clearable: true, ...hears }),
    assert: ({ root }) => {
      heard.length = 0;
      fieldsIn(root)[0].focus();
      press(root, "ArrowUp");
      press(root, "Backspace");
      paste(root, "11:22");
      expect(shown(root)).toEqual(["10", "20"]);
      expect(heard).toEqual([]);
      expect(root.querySelector("button"), "no clear button").toBeNull();
    },
  },
  {
    ...holds,
    id: "TimePicker.read-only.left",
    says: "a readOnly picker keeps a time outside min and max when the focus leaves it",
    about: "prop readOnly",
    fixture: picker({ readOnly: true, defaultValue: "08:00", min: "10:00", ...hears }),
    assert: ({ root }) => {
      heard.length = 0;
      fieldsIn(root)[0].focus();
      fieldsIn(root)[0].blur();
      expect(shown(root)).toEqual(["08", "00"]);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "TimePicker.disabled.fields",
    says: "disabled disables every field",
    about: "prop disabled",
    fixture: picker({ disabled: true, format: "12h" }),
    assert: ({ root }) => {
      expect(fieldsIn(root).map(({ disabled }) => disabled)).toEqual([true, true, true]);
    },
  },
];

const otherEntries: readonly Entry[] = [
  {
    ...holds,
    id: "TimePicker.min.left",
    says: "a time before min or after max turns into it when the focus leaves the fields, not when it moves between them",
    about: "prop min",
    fixture: picker({ min: "10:00", max: "18:00", ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      typeIn(root, 0, "09");
      typeIn(root, 1, "30");
      fieldsIn(root)[0].focus();
      expect(shown(root), "still inside").toEqual(["09", "30"]);
      fieldsIn(root)[0].blur();
      await settled();
      expect(shown(root), "left").toEqual(["10", "00"]);
      typeIn(root, 0, "19");
      fieldsIn(root)[1].blur();
      await settled();
      expect(shown(root), "after max").toEqual(["18", "00"]);
      expect(heard).toEqual(["09:30", "10:00", "19:00", "18:00"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.focus.once",
    says: "onFocus and onBlur hear the focus enter and leave the fields, not move between them",
    about: "prop onFocus",
    fixture: picker({
      onFocus: () => void heard.push("focus"),
      onBlur: () => void heard.push("blur"),
    }),
    assert: ({ root }) => {
      heard.length = 0;
      fieldsIn(root)[0].focus();
      fieldsIn(root)[1].focus();
      fieldsIn(root)[1].blur();
      expect(heard).toEqual(["focus", "blur"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.clearable.press",
    says: "the clear button shows while a field has a value, and a press on it empties every field, tells it once and gives the hours the focus",
    about: "prop clearable",
    fixture: picker({
      clearable: true,
      defaultValue: "10:20",
      clearButtonProps: { "aria-label": "Clear" },
      ...hears,
    }),
    assert: ({ root }) => {
      heard.length = 0;
      const button = root.querySelector("button");
      expect(button?.getAttribute("aria-label"), "its name").toBe("Clear");
      button?.click();
      expect(shown(root), "cleared").toEqual(["", ""]);
      expect(heard).toEqual([""]);
      expect(focusedIn(root), "focus").toBe(0);
      expect(root.querySelector("button"), "gone").toBeNull();
    },
  },
  {
    ...holds,
    id: "TimePicker.clear-section-mode.shows",
    says: "clearSectionMode shows the clear button, rightSection or both",
    about: "prop clearSectionMode",
    fixture: picker({ clearable: true, defaultValue: "10:20", rightSection: "R" }),
    assert: ({ root, update }) => {
      const section = () => {
        const [end] = partsOf(root, "section").slice(-1);
        return [end.textContent, end.querySelector("button") !== null];
      };
      expect(section(), "both").toEqual(["R", true]);
      update({ clearSectionMode: "rightSection" });
      expect(section(), "rightSection").toEqual(["R", false]);
      update({ clearSectionMode: "clear" });
      expect(section(), "clear").toEqual(["", true]);
    },
  },
  {
    ...holds,
    id: "TimePicker.paste.time",
    says: "a pasted time fills every field within the limits, and other text changes nothing",
    about: "prop pasteSplit",
    fixture: picker({ max: "18:00", ...hears }),
    assert: ({ root, update }) => {
      heard.length = 0;
      for (const text of ["words", "6:30 PM", "6:30:15 PM"]) {
        paste(root, text);
        expect(shown(root), text).toEqual(["", ""]);
      }
      paste(root, "12:34");
      paste(root, "20:00");
      expect(heard, "a time and one past max").toEqual(["12:34", "18:00"]);
      update({ pasteSplit: () => ({ hours: 1, minutes: 2, seconds: 3, amPm: null }) });
      paste(root, "words");
      expect(shown(root), "pasteSplit").toEqual(["01", "02"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.label.group",
    says: "the group of the fields has the name of the label, wherever its id comes from, and none when no label shows",
    about: "prop hoursInputLabel",
    fixture: picker(),
    assert: ({ root, update }) => {
      const group = root.querySelector('[role="group"]');
      const named = () => {
        const id = group?.getAttribute("aria-labelledby");
        return id ? document.getElementById(id)?.textContent : null;
      };
      expect(named(), "its own id").toBe("Start");
      update({ wrapperProps: { id: "opening" } });
      expect(named(), "the wrapper's id").toBe("Start");
      update({ labelProps: { id: "opening-name" } });
      expect(named(), "the label's id").toBe("Start");
      update({ inputWrapperOrder: ["input", "error"] });
      expect(named(), "no label").toBeNull();
    },
  },
  {
    ...holds,
    id: "TimePicker.label.hours",
    says: "a press on the label gives the hours the focus, and the label names them unless hoursInputLabel is given",
    about: "prop hoursInputLabel",
    fixture: picker(),
    assert: ({ root, update }) => {
      const label = root.querySelector("label");
      expect(label?.htmlFor, "for").toBe(fieldsIn(root)[0].id);
      const names = () => fieldsIn(root).map((field) => field.getAttribute("aria-label"));
      expect(names(), "the names").toEqual(["Hours", "Minutes"]);
      update({ hoursInputLabel: undefined });
      expect(names()[0], "the label's").toBeNull();
    },
  },
  {
    ...holds,
    id: "TimePicker.refs.fields",
    says: "the ref of each field receives it once, and so does the ref in the props of each",
    about: "prop hoursRef",
    fixture: picker({
      format: "12h",
      withSeconds: true,
      hoursRef: received("hours"),
      minutesRef: received("minutes"),
      secondsRef: received("seconds"),
      amPmRef: received("amPm"),
      hoursInputProps: { ref: received("hours props") },
      minutesInputProps: { ref: received("minutes props") },
      secondsInputProps: { ref: received("seconds props") },
      amPmSelectProps: { ref: received("amPm props") },
    }),
    assert: ({ root }) => {
      const [hours, minutes, seconds, amPm] = fieldsIn(root);
      const given = [hours, minutes, seconds, amPm].map((field) => [
        ...(fieldsReceived.get(field) ?? []),
      ]);
      expect(given.map((names) => names.sort())).toEqual([
        ["hours", "hours props"],
        ["minutes", "minutes props"],
        ["seconds", "seconds props"],
        ["amPm", "amPm props"],
      ]);
    },
  },
];

const dropdownEntries: readonly Entry[] = [
  {
    ...holds,
    id: "TimePicker.dropdown.opens",
    says: "withDropdown opens a dropdown while a field has the focus, and a duration or a readOnly picker opens none",
    about: "prop withDropdown",
    fixture: picker(inlineDropdown),
    assert: async ({ root, container, update }) => {
      expect(isOpen(container), "at first").toBe(false);
      fieldsIn(root)[0].focus();
      await expect.poll(() => isOpen(container)).toBe(true);
      fieldsIn(root)[1].focus();
      await settled();
      expect(isOpen(container), "another field").toBe(true);
      fieldsIn(root)[1].blur();
      await expect.poll(() => isOpen(container)).toBe(false);
      for (const props of [{ type: "duration" }, { type: "time", readOnly: true }]) {
        update(props);
        fieldsIn(root)[0].focus();
        await settled();
        expect(isOpen(container), JSON.stringify(props)).toBe(false);
        fieldsIn(root)[0].blur();
      }
    },
  },
  {
    ...holds,
    id: "TimePicker.dropdown.lists",
    says: "the lists hold the values of each step, name themselves after the fields, and a press chooses one and marks it",
    about: "prop minutesStep",
    fixture: picker({ ...inlineDropdown, format: "12h", hoursStep: 6, minutesStep: 15, ...hears }),
    assert: async ({ root, container }) => {
      heard.length = 0;
      fieldsIn(root)[0].focus();
      await expect.poll(() => partsOf(container, "controlsList")).toHaveLength(3);
      const lists = partsOf(container, "controlsList");
      expect(lists.map((list) => textsOf([...list.children]))).toEqual([
        ["01", "07"],
        ["00", "15", "30", "45"],
        ["AM", "PM"],
      ]);
      expect(lists.map((list) => list.getAttribute("aria-label"))).toEqual([
        "Hours",
        "Minutes",
        "Day period",
      ]);
      for (const [list, at] of [
        [0, 1],
        [1, 2],
        [2, 1],
      ]) {
        (lists[list].children[at] as HTMLElement).click();
      }
      expect(heard).toEqual(["19:30"]);
      const pressed = partsOf(container, "control").filter(
        (control) => control.getAttribute("aria-pressed") === "true",
      );
      expect(textsOf(pressed), "marked").toEqual(["07", "30", "PM"]);
    },
  },
  {
    ...holds,
    id: "TimePicker.dropdown.reversed",
    says: "reverseTimeControlsList lists the times from the last to the first",
    about: "prop reverseTimeControlsList",
    fixture: picker({ ...inlineDropdown, minutesStep: 20, reverseTimeControlsList: true }),
    assert: async ({ root, container }) => {
      fieldsIn(root)[0].focus();
      await expect.poll(() => partsOf(container, "controlsList")).toHaveLength(2);
      expect(textsOf([...partsOf(container, "controlsList")[1].children])).toEqual([
        "40",
        "20",
        "00",
      ]);
    },
  },
  {
    ...holds,
    id: "TimePicker.presets.press",
    says: "presets replace the lists, a press takes one as it is written, and closeDropdownOnPresetSelect closes the dropdown",
    about: "prop presets",
    fixture: picker({ ...inlineDropdown, presets: ["10:00", "18:30:00"], format: "12h", ...hears }),
    assert: async ({ root, container, update }) => {
      heard.length = 0;
      fieldsIn(root)[0].focus();
      await expect
        .poll(() => textsOf(partsOf(container, "presetControl")))
        .toEqual(["10:00 AM", "6:30 PM"]);
      partsOf(container, "presetControl")[1].click();
      expect(heard, "as written").toEqual(["18:30:00"]);
      expect(shown(root)).toEqual(["06", "30", "PM"]);
      expect(partsOf(container, "presetControl")[1].getAttribute("aria-pressed")).toBe("true");
      expect(isOpen(container), "still open").toBe(true);
      update({ closeDropdownOnPresetSelect: true });
      partsOf(container, "presetControl")[0].click();
      await expect.poll(() => isOpen(container)).toBe(false);
    },
  },
  {
    ...holds,
    id: "TimePicker.type.duration-listed",
    says: "a duration whose dropdown the app turns on lists the hours of one day",
    about: "prop popoverProps",
    fixture: picker({
      type: "duration",
      withDropdown: true,
      popoverProps: { withinPortal: false, disabled: false },
    }),
    assert: async ({ root, container }) => {
      fieldsIn(root)[0].focus();
      await expect.poll(() => partsOf(container, "control")).toHaveLength(24 + 60);
    },
  },
  {
    ...holds,
    id: "TimePicker.presets.groups",
    says: "groups of presets show their names over their times, and an empty list shows nothing",
    about: "prop presets",
    fixture: picker({
      ...inlineDropdown,
      presets: [
        { label: "Morning", values: ["09:00"] },
        { label: "Evening", values: ["18:00", "19:00"] },
      ],
    }),
    assert: async ({ root, container, update }) => {
      fieldsIn(root)[0].focus();
      await expect
        .poll(() => textsOf(partsOf(container, "presetsGroupLabel")))
        .toEqual(["Morning", "Evening"]);
      expect(textsOf(partsOf(container, "presetsGroup"))).toEqual([
        "Morning09:00",
        "Evening18:0019:00",
      ]);
      update({ presets: [] });
      expect(partsOf(container, "presetsRoot"), "none").toEqual([]);
    },
  },
];

export const timePickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...keyEntries,
    ...otherEntries,
    ...dropdownEntries,
    ...entriesOverInputBase("TimePicker", (area) => `TimePicker.${area}`),
  ],
};
