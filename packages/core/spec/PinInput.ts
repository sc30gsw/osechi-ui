import { expect } from "vite-plus/test";
import { computed, fixture, radiusLengths, unbuilt } from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  type Props,
  type PropsOf,
  type Reference,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";
import { commanded, controllerOf } from "#/spec/pin-input-controller.ts";

const reference = {
  props: [
    "ariaLabel",
    "autoFocus",
    "controller",
    "defaultValue",
    "disabled",
    "error",
    "form",
    "gap",
    "getInputProps",
    "hiddenInputProps",
    "id",
    "inputMode",
    "inputType",
    "length",
    "manageFocus",
    "mask",
    "name",
    "onChange",
    "onComplete",
    "oneTimeCode",
    "placeholder",
    "radius",
    "readOnly",
    "ref",
    "rootRef",
    "size",
    "success",
    "type",
    "value",
    "variant",
  ],
  parts: ["root", "pinInput", "input"],
  variables: ["--pin-input-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const pin = (props: PropsOf<"PinInput"> = {}) => fixture("PinInput", props);
const unbuiltPin = (props: Props) => unbuilt("PinInput", props);

const heard: { changes: string[]; completed: string[]; others: string[] } = {
  changes: [],
  completed: [],
  others: [],
};

const hears = {
  onChange: (value: string) => void heard.changes.push(value),
  onComplete: (value: string) => void heard.completed.push(value),
};

const forget = () => {
  heard.changes = [];
  heard.completed = [];
  heard.others = [];
};

const inputsIn = (root: Element) =>
  [...root.querySelectorAll("input")].filter(({ type }) => type !== "hidden");

const hiddenIn = (root: Element) => {
  const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (hidden === null) throw new Error("The root holds no hidden input.");
  return hidden;
};

const shown = (root: Element) => inputsIn(root).map(({ value }) => value);

const attributeOf = (root: Element, name: string) =>
  inputsIn(root).map((input) => input.getAttribute(name));

const focusedIn = (root: Element) =>
  inputsIn(root).findIndex((input) => input === document.activeElement);

const settled = () => new Promise((resolve) => setTimeout(resolve));

const each = <Value>(root: Element, value: Value) => inputsIn(root).map(() => value);

const placed = (name: string, length: number) =>
  Array.from({ length }, (_, index) => `${name} ${index + 1} of ${length}`);

function send(input: HTMLInputElement, text: string, composing = false) {
  input.value = text;
  input.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: composing }));
}

function typeIn(root: Element, index: number, text: string) {
  const input = inputsIn(root)[index];
  input.focus();
  send(input, text);
}

function press(root: Element, index: number, key: string, modifiers: KeyboardEventInit = {}) {
  const input = inputsIn(root)[index];
  input.focus();
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  input.dispatchEvent(event);
  return event.defaultPrevented;
}

function paste(root: Element, index: number, text: string) {
  const input = inputsIn(root)[index];
  input.focus();
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", text);
  const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: clipboardData });
  input.dispatchEvent(event);
}

const heightOf = (root: Element) => computed(inputsIn(root)[0], "height");

const holds = { status: "holds" } as const;

const cellEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.controller.given",
    says: "with a controller the cells show and change its code and read none of the props that createPinInput takes, and without it again they go back to their own",
    about: "prop controller",
    fixture: pin({ defaultValue: "zz", ...hears }),
    assert: (rendered) => {
      const { root, update } = rendered;
      forget();
      const controller = controllerOf(rendered, { length: 3, defaultValue: "12" });
      update({ controller, value: "9999", length: 6 });
      expect(shown(root), "its cells").toEqual(["1", "2", ""]);
      typeIn(root, 2, "3");
      expect(controller.value(), "typed").toBe("123");
      expect(controller.isComplete(), "isComplete").toBe(true);
      commanded(() => controller.setFieldValue(0, ""));
      expect(shown(root), "a command").toEqual(["", "2", "3"]);
      expect(heard.changes, "the onChange of the props").toEqual([]);
      update({ controller: undefined, value: undefined, length: 4 });
      expect(shown(root), "its own").toEqual(["z", "z", "", ""]);
      expect(controller.getInputNode(0), "no cell shows it").toBeNull();
      expect(controller.focusedIndex(), "no focus").toBe(-1);
    },
  },
  {
    ...holds,
    id: "PinInput.controller.focus",
    says: "a controller knows which cell has the focus and moves it: the first or the last at the start, then beside the cell that has it or had it last, and nowhere past the ends",
    about: "prop controller",
    fixture: pin(),
    assert: (rendered) => {
      const { root, update } = rendered;
      const controller = controllerOf(rendered, { length: 3 });
      update({ controller });
      commanded(() => controller.focusPrevious());
      expect(focusedIn(root), "the last at first").toBe(2);
      commanded(() => controller.focusNext());
      expect(focusedIn(root), "at the end").toBe(2);
      commanded(() => controller.focusPrevious());
      expect(controller.focusedIndex(), "focusedIndex").toBe(1);
      commanded(() => inputsIn(root)[1].blur());
      expect(controller.focusedIndex(), "left").toBe(-1);
      commanded(() => controller.focusNext());
      expect(focusedIn(root), "after the last focused").toBe(2);
      commanded(() => controller.focus(7));
      expect(focusedIn(root), "no such cell").toBe(2);
      commanded(() => controller.focus(0));
      expect(controller.getInputNode(0), "getInputNode").toBe(document.activeElement);
      const other = controllerOf(rendered, { length: 3 });
      update({ controller: other });
      commanded(() => other.focusNext());
      expect(focusedIn(root), "a new controller goes on from the focused cell").toBe(1);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.count",
    says: "there are 4 cells unless length is given, and none for a length of 0",
    about: "prop length",
    fixture: pin(),
    assert: ({ root, update }) => {
      expect(shown(root), "no length").toEqual(["", "", "", ""]);
      update({ length: 6 });
      expect(shown(root), "6").toHaveLength(6);
      update({ length: 0 });
      expect(shown(root), "0").toHaveLength(0);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.length-changes",
    says: "a changed length keeps the characters that fit and does not call onChange",
    about: "prop length",
    fixture: pin({ defaultValue: "1234", ...hears }),
    assert: ({ root, update }) => {
      forget();
      update({ length: 2 });
      expect(shown(root), "2").toEqual(["1", "2"]);
      update({ length: 6 });
      expect(shown(root), "6").toEqual(["1", "2", "3", "4", "", ""]);
      expect(heard.changes, "onChange").toEqual([]);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.default-value",
    says: "defaultValue fills the cells from the first, and what is past the length is left out",
    about: "prop defaultValue",
    fixture: pin({ defaultValue: "12345" }),
    assert: ({ root, beside }) => {
      expect(shown(root), "too long").toEqual(["1", "2", "3", "4"]);
      beside(pin({ id: "partial", defaultValue: "12" }));
      const partial = document.getElementById("partial");
      expect(partial && shown(partial), "partial").toEqual(["1", "2", "", ""]);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.value",
    says: "the cells follow value, an empty one too",
    about: "prop value",
    fixture: pin({ value: "abcd" }),
    assert: ({ root, update }) => {
      expect(shown(root), "abcd").toEqual(["a", "b", "c", "d"]);
      update({ value: "ab" });
      expect(shown(root), "ab").toEqual(["a", "b", "", ""]);
      update({ value: "" });
      expect(shown(root), "empty").toEqual(["", "", "", ""]);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.held",
    says: "a change the app does not take calls onChange and is undone",
    about: "prop value",
    fixture: pin({ value: "12", ...hears }),
    assert: async ({ root }) => {
      forget();
      typeIn(root, 2, "3");
      expect(heard.changes, "onChange").toEqual(["123"]);
      await settled();
      expect(shown(root), "the held value").toEqual(["1", "2", "", ""]);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.held-gap",
    says: "a cell emptied before a filled one is a space in the value, and stays empty once the app gives the value back",
    about: "prop value",
    fixture: pin({ value: "1234", ...hears }),
    assert: ({ root, update }) => {
      forget();
      press(root, 1, "Delete");
      expect(heard.changes, "onChange").toEqual(["1 34"]);
      update({ value: "1 34" });
      expect(shown(root), "the held value").toEqual(["1", "", "3", "4"]);
      update({ value: " 234" });
      expect(shown(root), "a space at the start").toEqual(["", "2", "3", "4"]);
      forget();
      press(root, 3, "Delete");
      expect(heard.changes, "no space at the end").toEqual([" 23"]);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.type-attribute",
    says: "the cells have type tel for numbers and text otherwise",
    about: "prop type",
    fixture: pin({ type: "number" }),
    assert: ({ root, update }) => {
      expect(attributeOf(root, "type"), "number").toEqual(each(root, "tel"));
      for (const type of ["alphanumeric", /^[a-f]+$/] as const) {
        update({ type });
        expect(attributeOf(root, "type"), String(type)).toEqual(each(root, "text"));
      }
    },
  },
  {
    ...holds,
    id: "PinInput.cells.input-type",
    says: "inputType is the type of the cells over the one of mask and type",
    about: "prop inputType",
    fixture: pin({ inputType: "search", mask: true }),
    assert: ({ root }) => {
      expect(attributeOf(root, "type"), "type").toEqual(each(root, "search"));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.mask",
    says: "mask gives the cells type password",
    about: "prop mask",
    fixture: pin({ mask: true }),
    assert: ({ root }) => {
      expect(attributeOf(root, "type"), "type").toEqual(each(root, "password"));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.input-mode",
    says: "inputmode is numeric for numbers and text otherwise, and inputMode wins",
    about: "prop inputMode",
    fixture: pin({ type: "number" }),
    assert: ({ root, update }) => {
      const modes = () => attributeOf(root, "inputmode");
      expect(modes(), "number").toEqual(each(root, "numeric"));
      update({ type: "alphanumeric" });
      expect(modes(), "alphanumeric").toEqual(each(root, "text"));
      for (const inputMode of [
        "none",
        "text",
        "tel",
        "url",
        "email",
        "numeric",
        "decimal",
        "search",
      ]) {
        update({ inputMode });
        expect(modes(), inputMode).toEqual(each(root, inputMode));
      }
    },
  },
  {
    ...holds,
    id: "PinInput.cells.one-time-code",
    says: "every cell has autocomplete one-time-code, or off with oneTimeCode={false}",
    about: "prop oneTimeCode",
    fixture: pin(),
    assert: ({ root, update }) => {
      expect(attributeOf(root, "autocomplete"), "default").toEqual(each(root, "one-time-code"));
      update({ oneTimeCode: false });
      expect(attributeOf(root, "autocomplete"), "false").toEqual(each(root, "off"));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.placeholder",
    says: "every cell has the placeholder ○ unless one is given",
    about: "prop placeholder",
    fixture: pin(),
    assert: ({ root, update }) => {
      expect(attributeOf(root, "placeholder"), "default").toEqual(each(root, "○"));
      update({ placeholder: "-" });
      expect(attributeOf(root, "placeholder"), "given").toEqual(each(root, "-"));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.placeholder-focus",
    says: "the cell with the focus shows no placeholder, and shows it again once it loses the focus",
    about: "prop placeholder",
    fixture: pin(),
    assert: async ({ root }) => {
      inputsIn(root)[1].focus();
      await expect.poll(() => attributeOf(root, "placeholder")).toEqual(["○", "", "○", "○"]);
      inputsIn(root)[1].blur();
      await expect.poll(() => attributeOf(root, "placeholder")).toEqual(each(root, "○"));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.auto-focus",
    says: "autoFocus gives the first cell the focus",
    about: "prop autoFocus",
    fixture: pin({ autoFocus: true }),
    assert: async ({ root }) => {
      await expect.poll(() => focusedIn(root)).toBe(0);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.read-only",
    says: "readOnly makes every cell natively readonly; Delete, Backspace and a paste change nothing, and Backspace and the arrows still move the focus",
    about: "prop readOnly",
    fixture: pin({ defaultValue: "12", readOnly: true, ...hears }),
    assert: ({ root }) => {
      forget();
      expect(
        inputsIn(root).map(({ readOnly }) => readOnly),
        "readonly",
      ).toEqual(each(root, true));
      press(root, 1, "Delete");
      press(root, 1, "Backspace");
      expect(focusedIn(root), "Backspace").toBe(0);
      paste(root, 1, "9999");
      expect(shown(root), "the cells").toEqual(["1", "2", "", ""]);
      expect(heard.changes, "onChange").toEqual([]);
      press(root, 1, "ArrowRight");
      expect(focusedIn(root), "ArrowRight").toBe(2);
      press(root, 2, "ArrowLeft");
      expect(focusedIn(root), "ArrowLeft").toBe(1);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.disabled",
    says: "disabled makes every cell natively disabled, and none takes the focus",
    about: "prop disabled",
    fixture: pin({ disabled: true }),
    assert: ({ root }) => {
      for (const input of inputsIn(root)) {
        expect(input.disabled, "disabled").toBe(true);
        input.focus();
      }
      expect(focusedIn(root), "the cell with the focus").toBe(-1);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.error",
    says: "error makes every cell aria-invalid and gives it the error look",
    about: "prop error",
    fixture: pin({ error: true }),
    assert: ({ root, update }) => {
      expect(attributeOf(root, "aria-invalid"), "aria-invalid").toEqual(each(root, "true"));
      expect(attributeOf(root, "data-error"), "the look").toEqual(each(root, ""));
      update({ error: false });
      expect(attributeOf(root, "aria-invalid"), "false").toEqual(each(root, null));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.success",
    says: "success gives every cell the success look and leaves aria-invalid out",
    about: "prop success",
    fixture: pin({ success: true }),
    assert: ({ root }) => {
      expect(attributeOf(root, "data-success"), "the look").toEqual(each(root, ""));
      expect(attributeOf(root, "aria-invalid"), "aria-invalid").toEqual(each(root, null));
    },
  },
  {
    ...holds,
    id: "PinInput.cells.input-props",
    says: "getInputProps gives the cell at an index its attributes, class, disabled, ref and handlers over the component's own; preventDefault in onKeyDown or onPaste skips the component's work, and in an event that cannot be cancelled it skips nothing",
    about: "prop getInputProps",
    fixture: pin({
      getInputProps: (index) =>
        index === 2
          ? { disabled: true, class: "third", "data-third": "yes" }
          : {
              ref: (element: HTMLInputElement) => void heard.others.push(element.localName),
              onKeyDown: (event) => {
                heard.others.push(event.key);
                if (index === 1) event.preventDefault();
              },
              onFocus: (event) => event.preventDefault(),
              onPaste: (event) => {
                if (index === 1) event.preventDefault();
              },
            },
    }),
    assert: async ({ root, all }) => {
      const third = inputsIn(root)[2];
      expect(
        inputsIn(root).map(({ disabled }) => disabled),
        "disabled",
      ).toEqual([false, false, true, false]);
      expect(third.getAttribute("data-third"), "an attribute").toBe("yes");
      expect(
        all({ part: "pinInput" }).map((cell) => cell.classList.contains("third")),
        "the class",
      ).toEqual([false, false, true, false]);
      expect(heard.others, "the refs").toEqual(["input", "input", "input"]);
      forget();
      press(root, 0, "ArrowRight");
      expect(focusedIn(root), "a handler beside the component's own").toBe(1);
      press(root, 1, "ArrowLeft");
      expect(focusedIn(root), "a handler that prevents the default").toBe(1);
      expect(heard.others, "the handlers").toEqual(["ArrowRight", "ArrowLeft"]);
      await expect
        .poll(() => inputsIn(root)[1].placeholder, {
          message: "an onFocus that prevents the default",
        })
        .toBe("");
      paste(root, 1, "12");
      expect(shown(root), "an onPaste that prevents it").toEqual(["", "", "", ""]);
      forget();
    },
  },
  {
    ...holds,
    id: "PinInput.cells.input-props-names",
    says: "an aria-label from getInputProps names each cell over ariaLabel, so an app can tell the cells apart",
    about: "prop getInputProps",
    fixture: pin({ getInputProps: (index) => ({ "aria-label": `Digit ${index + 1}` }) }),
    assert: ({ root }) => {
      expect(attributeOf(root, "aria-label"), "names").toEqual([
        "Digit 1",
        "Digit 2",
        "Digit 3",
        "Digit 4",
      ]);
    },
  },
  {
    ...holds,
    id: "PinInput.cells.id",
    says: "id is the root's and numbers the cells from 1, and without one they follow an id of their own",
    about: "prop id",
    fixture: pin({ id: "code" }),
    assert: ({ root, update }) => {
      const ids = () => [root.id, ...attributeOf(root, "id")];
      expect(ids(), "given").toEqual(["code", "code-1", "code-2", "code-3", "code-4"]);
      update({ id: undefined });
      expect(root.id, "generated").not.toBe("");
      expect(ids().slice(1), "the cells").toEqual([1, 2, 3, 4].map((at) => `${root.id}-${at}`));
    },
  },
];

const typingEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.typing.moves",
    says: "an accepted character fills the cell and moves the focus to the next, and stays in the last",
    about: "prop manageFocus",
    fixture: pin(),
    assert: ({ root }) => {
      typeIn(root, 0, "1");
      expect(focusedIn(root), "after the first").toBe(1);
      typeIn(root, 3, "4");
      expect(focusedIn(root), "after the last").toBe(3);
      expect(shown(root), "the cells").toEqual(["1", "", "", "4"]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.replaces",
    says: "a character typed before or after the one a cell shows replaces it",
    about: "part input",
    fixture: pin({ defaultValue: "1234" }),
    assert: async ({ root }) => {
      typeIn(root, 1, "29");
      expect(shown(root), "after").toEqual(["1", "9", "3", "4"]);
      typeIn(root, 1, "89");
      await settled();
      expect(shown(root), "before").toEqual(["1", "8", "3", "4"]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.same",
    says: "typing the character a cell shows changes nothing and moves on, and a shortcut with that letter is left to the browser",
    about: "part input",
    fixture: pin({ defaultValue: "va", ...hears }),
    assert: ({ root }) => {
      forget();
      expect(press(root, 0, "v", { ctrlKey: true }), "a shortcut").toBe(false);
      expect(focusedIn(root), "the focus after it").toBe(0);
      expect(press(root, 0, "v"), "the character").toBe(true);
      expect(focusedIn(root), "the focus").toBe(1);
      expect(heard.changes, "onChange").toEqual([]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.type",
    says: "number takes digits, alphanumeric letters and digits, and a RegExp what it matches, a global one each time",
    about: "prop type",
    fixture: pin({ type: "number" }),
    assert: async ({ root, update }) => {
      const takes = async (text: string) => {
        typeIn(root, 0, text);
        await settled();
        const [first] = shown(root);
        press(root, 0, "Delete");
        return first === text;
      };
      expect([await takes("5"), await takes("a"), await takes("@")], "number").toEqual([
        true,
        false,
        false,
      ]);
      update({ type: "alphanumeric" });
      expect([await takes("5"), await takes("a"), await takes("@")], "alphanumeric").toEqual([
        true,
        true,
        false,
      ]);
      update({ type: /^[a-f]+$/g });
      expect([await takes("a"), await takes("b"), await takes("z")], "a RegExp").toEqual([
        true,
        true,
        false,
      ]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.refused-over",
    says: "a refused character typed over the one a cell shows empties the cell and calls onChange",
    about: "prop type",
    fixture: pin({ defaultValue: "1234", type: "number", ...hears }),
    assert: async ({ root }) => {
      forget();
      typeIn(root, 1, "a");
      await settled();
      expect(shown(root), "the cells").toEqual(["1", "", "3", "4"]);
      expect(focusedIn(root), "the focus").toBe(1);
      expect(heard.changes, "onChange").toEqual(["1 34"]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.many",
    says: "more than two characters put in a cell at once fill the cells from the first, and none when one is refused",
    about: "part input",
    fixture: pin({ length: 6, type: "number" }),
    assert: async ({ root }) => {
      typeIn(root, 1, "12a4");
      await settled();
      expect(shown(root), "refused").toEqual(["", "", "", "", "", ""]);
      typeIn(root, 1, "1234");
      expect(shown(root), "accepted").toEqual(["1", "2", "3", "4", "", ""]);
      expect(focusedIn(root), "the first empty cell").toBe(4);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.many-full",
    says: "a whole code put in one cell at once fills every cell and completes",
    about: "prop onComplete",
    fixture: pin({ length: 6, ...hears }),
    assert: ({ root }) => {
      forget();
      typeIn(root, 0, "1234567");
      expect(shown(root), "the cells").toEqual(["1", "2", "3", "4", "5", "6"]);
      expect(heard.completed, "onComplete").toEqual(["123456"]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.no-manage",
    says: "manageFocus={false} leaves the focus where it is",
    about: "prop manageFocus",
    fixture: pin({ manageFocus: false }),
    assert: ({ root }) => {
      typeIn(root, 0, "1");
      expect(focusedIn(root), "after a character").toBe(0);
      press(root, 0, "ArrowRight");
      expect(focusedIn(root), "after an arrow").toBe(0);
      press(root, 1, "Backspace");
      expect(focusedIn(root), "after Backspace").toBe(1);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.composed",
    says: "text the type refuses stays while it is composed; when the composition ends an accepted character fills the cell and a refused one goes",
    about: "prop type",
    fixture: pin({ type: /^[が-ん]+$/, ...hears }),
    assert: async ({ root }) => {
      forget();
      const [first] = inputsIn(root);
      const end = () =>
        first.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      first.focus();
      send(first, "k", true);
      await settled();
      expect(first.value, "on the way").toBe("k");
      end();
      await settled();
      expect(first.value, "ended with a refused one").toBe("");
      first.focus();
      send(first, "g", true);
      first.value = "が";
      end();
      expect(shown(root), "ended with an accepted one").toEqual(["が", "", "", ""]);
      expect(focusedIn(root), "the focus").toBe(1);
      expect(heard.changes, "onChange").toEqual(["", "が"]);
    },
  },
  {
    ...holds,
    id: "PinInput.typing.unknown-type",
    says: "a type that is no name of the library accepts nothing",
    about: "prop type",
    fixture: unbuiltPin({ type: "letters" }),
    assert: async ({ root }) => {
      typeIn(root, 0, "a");
      await settled();
      expect(shown(root), "the cells").toEqual(["", "", "", ""]);
    },
  },
];

const keyEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.keys.arrows",
    says: "ArrowRight and ArrowLeft move the focus a cell and stop at the ends",
    about: "part input",
    fixture: pin(),
    assert: ({ root }) => {
      const after = (index: number, key: string) => {
        press(root, index, key);
        return focusedIn(root);
      };
      expect(after(0, "ArrowRight"), "right").toBe(1);
      expect(after(2, "ArrowLeft"), "left").toBe(1);
      expect(after(3, "ArrowRight"), "right at the end").toBe(3);
      expect(after(0, "ArrowLeft"), "left at the start").toBe(0);
    },
  },
  {
    ...holds,
    id: "PinInput.keys.space",
    says: "Space moves the focus to the next cell and types nothing",
    about: "part input",
    fixture: pin(),
    assert: ({ root }) => {
      expect(press(root, 0, " "), "prevented").toBe(true);
      expect(focusedIn(root), "the focus").toBe(1);
      expect(shown(root), "the cells").toEqual(["", "", "", ""]);
    },
  },
  {
    ...holds,
    id: "PinInput.keys.delete",
    says: "Delete empties its cell alone and keeps the focus",
    about: "part input",
    fixture: pin({ defaultValue: "1234" }),
    assert: ({ root }) => {
      press(root, 1, "Delete");
      expect(shown(root), "the cells").toEqual(["1", "", "3", "4"]);
      expect(focusedIn(root), "the focus").toBe(1);
    },
  },
  {
    ...holds,
    id: "PinInput.keys.backspace",
    says: "Backspace empties a cell and moves the focus back, but in the last cell it takes a second press to move",
    about: "part input",
    fixture: pin({ defaultValue: "1234" }),
    assert: ({ root }) => {
      const steps = [3, 3, 2, 1, 0].map((index) => {
        press(root, index, "Backspace");
        return [shown(root).join(""), focusedIn(root)];
      });
      expect(steps, "the cells and the focus").toEqual([
        ["123", 3],
        ["123", 2],
        ["12", 1],
        ["1", 0],
        ["", 0],
      ]);
    },
  },
  {
    ...holds,
    id: "PinInput.keys.backspace-empty",
    says: "Backspace in the empty first cell changes nothing",
    about: "prop onChange",
    fixture: pin(hears),
    assert: ({ root }) => {
      forget();
      press(root, 0, "Backspace");
      expect(focusedIn(root), "the focus").toBe(0);
      expect(heard.changes, "onChange").toEqual([]);
    },
  },
  {
    ...holds,
    id: "PinInput.keys.shift-tab",
    says: "Tab and Shift+Tab are left to the browser, which takes the cells in order",
    about: "part input",
    fixture: pin(),
    assert: ({ root }) => {
      expect(press(root, 2, "Tab", { shiftKey: true }), "Shift+Tab").toBe(false);
      expect(press(root, 2, "Tab"), "Tab").toBe(false);
      expect(
        inputsIn(root).map(({ tabIndex }) => tabIndex),
        "tab stops",
      ).toEqual([0, 0, 0, 0]);
    },
  },
  {
    ...holds,
    id: "PinInput.keys.numeric-mode",
    says: 'inputMode="numeric" turns away a key that types no digit and leaves digits, shortcuts and named keys such as Enter',
    about: "prop inputMode",
    fixture: pin({ inputMode: "numeric" }),
    assert: ({ root, update }) => {
      expect(press(root, 0, "a"), "a letter").toBe(true);
      expect(press(root, 0, "5"), "a digit").toBe(false);
      expect(press(root, 0, "c", { ctrlKey: true }), "a shortcut").toBe(false);
      expect(press(root, 0, "Enter"), "Enter").toBe(false);
      press(root, 0, "ArrowRight");
      expect(focusedIn(root), "an arrow").toBe(1);
      update({ inputMode: undefined, type: "number" });
      expect(press(root, 0, "a"), "inputMode not given").toBe(false);
    },
  },
];

const pasteEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.paste.fills",
    says: "a code pasted in any cell fills the cells from the first and gives the last one the focus",
    about: "part input",
    fixture: pin({ defaultValue: "9" }),
    assert: ({ root }) => {
      paste(root, 2, "1234");
      expect(shown(root), "the cells").toEqual(["1", "2", "3", "4"]);
      expect(focusedIn(root), "the focus").toBe(3);
    },
  },
  {
    ...holds,
    id: "PinInput.paste.partial",
    says: "a shorter code gives the first empty cell the focus, with manageFocus={false} too",
    about: "part input",
    fixture: pin({ manageFocus: false }),
    assert: ({ root }) => {
      paste(root, 0, "12");
      expect(shown(root), "the cells").toEqual(["1", "2", "", ""]);
      expect(focusedIn(root), "the focus").toBe(2);
    },
  },
  {
    ...holds,
    id: "PinInput.paste.longer",
    says: "what is pasted past the length is left out",
    about: "prop length",
    fixture: pin(),
    assert: ({ root }) => {
      paste(root, 0, "123456789");
      expect(shown(root), "the cells").toEqual(["1", "2", "3", "4"]);
    },
  },
  {
    ...holds,
    id: "PinInput.paste.refused",
    says: "a pasted text with a character the type refuses changes nothing",
    about: "prop type",
    fixture: pin({ type: "number", defaultValue: "9", ...hears }),
    assert: ({ root }) => {
      forget();
      paste(root, 0, "12-34");
      paste(root, 0, "abcd");
      expect(shown(root), "the cells").toEqual(["9", "", "", ""]);
      expect(heard.changes, "onChange").toEqual([]);
    },
  },
  {
    ...holds,
    id: "PinInput.paste.whitespace",
    says: "white space in a pasted text is left out",
    about: "part input",
    fixture: pin(),
    assert: ({ root }) => {
      paste(root, 0, " 1 2\n3\t4 ");
      expect(shown(root), "the cells").toEqual(["1", "2", "3", "4"]);
    },
  },
];

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.value.on-change",
    says: "onChange is called with the characters of all the cells, joined, with a space for an empty cell before a filled one, and with the same text for Delete in an empty cell and a paste of the same code",
    about: "prop onChange",
    fixture: pin(hears),
    assert: ({ root }) => {
      forget();
      typeIn(root, 0, "a");
      typeIn(root, 2, "c");
      typeIn(root, 1, "b");
      expect(heard.changes, "onChange").toEqual(["a", "a c", "abc"]);
      forget();
      press(root, 3, "Delete");
      paste(root, 0, "abc");
      expect(heard.changes, "nothing changed").toEqual(["abc", "abc"]);
    },
  },
  {
    ...holds,
    id: "PinInput.value.on-complete",
    says: "onComplete is called once when the last empty cell is filled, not for a replacement, and again after the cells were cleared, by the user or by the app; a full defaultValue does not call it, and the first replacement in it does",
    about: "prop onComplete",
    fixture: pin(hears),
    assert: ({ root, update, beside }) => {
      forget();
      for (const index of [0, 1, 2, 3]) typeIn(root, index, "x");
      expect(heard.completed, "filled").toEqual(["xxxx"]);
      typeIn(root, 3, "y");
      expect(heard.completed, "replaced").toEqual(["xxxx"]);
      press(root, 3, "Backspace");
      typeIn(root, 3, "z");
      expect(heard.completed, "emptied and filled").toEqual(["xxxx", "xxxz"]);
      update({ value: "" });
      paste(root, 0, "1234");
      expect(heard.completed, "cleared by the app").toEqual(["xxxx", "xxxz", "1234"]);
      forget();
      beside(pin({ id: "filled", defaultValue: "1234", ...hears }));
      const filled = document.getElementById("filled") as HTMLElement;
      expect(heard.completed, "a full defaultValue").toEqual([]);
      typeIn(filled, 3, "5");
      typeIn(filled, 3, "6");
      expect(heard.completed, "its first replacement").toEqual(["1235"]);
    },
  },
  {
    ...holds,
    id: "PinInput.value.not-complete",
    says: "onComplete is not called while a cell is empty",
    about: "prop onComplete",
    fixture: pin(hears),
    assert: ({ root }) => {
      forget();
      for (const index of [0, 1, 3]) typeIn(root, index, "x");
      expect(heard.completed, "onComplete").toEqual([]);
    },
  },
];

const formEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.form.hidden-input",
    says: "a hidden input with name carries the code, and the cells send nothing",
    about: "prop name",
    fixture: pin({ name: "code", defaultValue: "12" }),
    assert: ({ root, container }) => {
      const form = document.createElement("form");
      container.append(form);
      form.append(root);
      typeIn(root, 2, "3");
      expect([...new FormData(form)], "what the form sends").toEqual([["code", "123"]]);
    },
  },
  {
    ...holds,
    id: "PinInput.form.form-attribute",
    says: "form ties the hidden input to a form elsewhere on the page",
    about: "prop form",
    fixture: pin({ name: "code", form: "sign-in", defaultValue: "123" }),
    assert: ({ container }) => {
      const form = document.createElement("form");
      form.id = "sign-in";
      container.append(form);
      expect([...new FormData(form)], "what the form sends").toEqual([["code", "123"]]);
    },
  },
  {
    ...holds,
    id: "PinInput.form.hidden-input-props",
    says: "hiddenInputProps go on the hidden input over what the component gives it",
    about: "prop hiddenInputProps",
    fixture: pin({
      name: "code",
      hiddenInputProps: { id: "carrier", name: "other", disabled: true },
    }),
    assert: ({ root }) => {
      const { id, name, disabled } = hiddenIn(root);
      expect({ id, name, disabled }, "the hidden input").toEqual({
        id: "carrier",
        name: "other",
        disabled: true,
      });
    },
  },
  {
    ...holds,
    id: "PinInput.form.reset",
    says: "a reset of the form leaves the code in the cells and in the form",
    about: "part input",
    fixture: pin({ name: "code", defaultValue: "12" }),
    assert: async ({ root }) => {
      const form = document.createElement("form");
      root.replaceWith(form);
      form.append(root);
      typeIn(root, 2, "3");
      await settled();
      form.reset();
      expect(shown(root), "the cells").toEqual(["1", "2", "3", ""]);
      expect([...new FormData(form)], "what the form sends").toEqual([["code", "123"]]);
      form.replaceWith(root);
    },
  },
  {
    ...holds,
    id: "PinInput.form.in-wrapper",
    says: "in an Input.Wrapper the label names the group, unless it has an aria-label, and focuses the first cell, which keeps its own name; the wrapper takes that cell's id, and its messages describe it",
    about: "part input",
    fixture: fixture("Input.Wrapper", { label: "Code", description: "From the message" }, [
      pin({ id: "code" }),
    ]),
    assert: ({ root, beside }) => {
      const label = root.querySelector("label");
      expect(label?.htmlFor, "the label").toBe("code-1");
      const group = root.querySelector("#code");
      expect(label?.id, "the label's id").not.toBe("");
      expect(group?.getAttribute("aria-labelledby"), "the group's name").toBe(label?.id);
      expect(inputsIn(root)[0].getAttribute("aria-label"), "the first cell").toBe(
        "PinInput 1 of 4",
      );
      beside(
        fixture("Input.Wrapper", { label: "Code" }, [pin({ id: "named", "aria-label": "Own" })]),
      );
      expect(
        document.getElementById("named")?.getAttribute("aria-labelledby"),
        "a group with a name of its own",
      ).toBeNull();
      const described = root.querySelector("#code-1")?.getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(described)?.textContent, "the description").toBe(
        "From the message",
      );
      expect(
        inputsIn(root).map(({ id }) => id),
        "the ids",
      ).toEqual(["code-1", "code-2", "code-3", "code-4"]);
    },
  },
];

const received: { root?: Element; first?: Element } = {};

const rootEntries: readonly Entry[] = [
  {
    ...holds,
    id: "PinInput.root.group",
    says: "the root is a group that reads left to right in a page of either direction",
    about: "part root",
    fixture: { ...pin(), pageDir: "rtl" },
    assert: ({ root }) => {
      expect(root.getAttribute("role"), "role").toBe("group");
      expect(root.getAttribute("dir"), "dir").toBe("ltr");
      const [first, second] = inputsIn(root).map((input) => input.getBoundingClientRect().left);
      expect(first, "the first cell is left of the second").toBeLessThan(second);
    },
  },
  {
    ...holds,
    id: "PinInput.root.ref",
    says: "rootRef receives the root",
    about: "prop rootRef",
    fixture: pin({ rootRef: (element: HTMLDivElement) => void (received.root = element) }),
    assert: ({ root }) => {
      expect(received.root, "rootRef").toBe(root);
    },
  },
  {
    ...holds,
    id: "PinInput.root.first-ref",
    says: "ref receives the input of the first cell",
    about: "prop ref",
    fixture: pin({ ref: (element: HTMLInputElement) => void (received.first = element) }),
    assert: ({ root }) => {
      expect(received.first, "ref").toBe(inputsIn(root)[0]);
    },
  },
  {
    ...holds,
    id: "PinInput.name.default",
    says: "each cell is named PinInput and its place, or with ariaLabel in place of PinInput",
    about: "prop ariaLabel",
    fixture: pin(),
    assert: ({ root, update }) => {
      expect(attributeOf(root, "aria-label"), "default").toEqual(placed("PinInput", 4));
      update({ ariaLabel: "Digit" });
      expect(attributeOf(root, "aria-label"), "given").toEqual(placed("Digit", 4));
      update({ length: 2 });
      expect(attributeOf(root, "aria-label"), "another length").toEqual(placed("Digit", 2));
    },
  },
  {
    ...holds,
    id: "PinInput.gap.scale",
    says: "gap takes each step of the spacing scale",
    about: "prop gap",
    fixture: pin(),
    assert: ({ root, update }) => {
      for (const [gap, length] of Object.entries({
        xs: "8px",
        sm: "12px",
        md: "16px",
        lg: "20px",
        xl: "32px",
      })) {
        update({ gap });
        expect(computed(root, "column-gap"), gap).toBe(length);
      }
    },
  },
  {
    ...holds,
    id: "PinInput.gap.default",
    says: "the cells are 8px apart unless gap is given",
    about: "prop gap",
    fixture: pin(),
    assert: ({ root }) => {
      expect(computed(root, "column-gap"), "gap").toBe("8px");
    },
  },
  {
    ...holds,
    id: "PinInput.gap.length",
    says: "gap takes a number of pixels and a CSS length",
    about: "prop gap",
    fixture: pin({ gap: 3 }),
    assert: ({ root, update }) => {
      expect(computed(root, "column-gap"), "3").toBe("3px");
      update({ gap: "1rem" });
      expect(computed(root, "column-gap"), "1rem").toBe("16px");
    },
  },
  {
    ...holds,
    id: "PinInput.size.scale",
    says: "size takes xs to xl, each a height of 34, 40, 46, 54 and 64px with cells 2px less wide, and is sm unless it is given",
    about: "prop size",
    fixture: pin(),
    assert: ({ root, update }) => {
      const box = () => {
        const { width, height } = inputsIn(root)[0].getBoundingClientRect();
        return [width, height];
      };
      expect(box(), "no size").toEqual([38, 40]);
      for (const [size, height] of Object.entries({ xs: 34, sm: 40, md: 46, lg: 54, xl: 64 })) {
        update({ size });
        expect(box(), size).toEqual([height - 2, height]);
      }
    },
  },
  {
    ...holds,
    id: "PinInput.size.length",
    says: "size takes a number of pixels and a CSS length",
    about: "prop size",
    fixture: pin({ size: 50 }),
    assert: ({ root, update }) => {
      expect(heightOf(root), "50").toBe("50px");
      update({ size: "4rem" });
      expect(heightOf(root), "4rem").toBe("64px");
    },
  },
  {
    ...holds,
    id: "PinInput.size.variable",
    says: "an app's own --pin-input-size on the root sizes the cells and their text",
    about: "variable --pin-input-size",
    fixture: pin({ styles: { root: { "--pin-input-size": "50px" } } }),
    assert: ({ root }) => {
      const { width, height } = inputsIn(root)[0].getBoundingClientRect();
      expect([width, height], "the box").toEqual([48, 50]);
      expect(computed(inputsIn(root)[0], "font-size"), "the text").toBe("22.5px");
    },
  },
  {
    ...holds,
    id: "PinInput.radius.scale",
    says: "radius rounds every cell by a step of the scale or a number of pixels, and by the xl step unless it is given",
    about: "prop radius",
    fixture: pin(),
    assert: ({ root, update }) => {
      const corners = () =>
        inputsIn(root).map((input) => computed(input, "border-top-left-radius"));
      expect(corners(), "no radius").toEqual(each(root, radiusLengths.xl));
      for (const [radius, length] of Object.entries(radiusLengths)) {
        update({ radius });
        expect(corners(), radius).toEqual(each(root, length));
      }
      update({ radius: 11 });
      expect(corners(), "11").toEqual(each(root, "11px"));
    },
  },
  {
    ...holds,
    id: "PinInput.look.cell",
    says: "a cell shows its character in the middle, with no room left at its sides",
    about: "part input",
    fixture: pin({ defaultValue: "1" }),
    assert: ({ root }) => {
      const [first] = inputsIn(root);
      expect(computed(first, "text-align"), "text-align").toBe("center");
      expect(computed(first, "padding-left"), "padding-left").toBe("0px");
      expect(computed(first, "padding-right"), "padding-right").toBe("0px");
    },
  },
  {
    ...holds,
    id: "PinInput.look.shrinks",
    says: "in a container too narrow for them the cells share it in one row",
    about: "part root",
    fixture: pin({ length: 8 }),
    assert: ({ root, container }) => {
      container.style.width = "200px";
      const boxes = inputsIn(root).map((input) => input.getBoundingClientRect());
      const end = container.getBoundingClientRect().left + 200;
      expect(new Set(boxes.map(({ top }) => top)).size, "rows").toBe(1);
      expect(Math.max(...boxes.map(({ right }) => right)), "the end of the last").toBeLessThan(
        end + 0.5,
      );
      expect(Math.min(...boxes.map(({ width }) => width)), "the narrowest").toBeGreaterThan(17);
    },
  },
  {
    ...holds,
    id: "PinInput.variant.inputs",
    says: "every cell takes the variant",
    about: "prop variant",
    fixture: pin({ variant: "filled" }),
    assert: ({ root, update }) => {
      expect(attributeOf(root, "data-variant"), "filled").toEqual(each(root, "filled"));
      update({ variant: "unstyled" });
      expect(
        inputsIn(root).map((input) => computed(input, "border-top-width")),
        "unstyled",
      ).toEqual(each(root, "0px"));
    },
  },
  {
    ...holds,
    id: "PinInput.accessibility.axe",
    says: "a named PinInput has no accessibility violation, empty, filled, invalid or disabled",
    about: "every part",
    fixture: pin({ "aria-label": "Code" }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "empty").toEqual([]);
      update({ value: "1234" });
      expect(await axe(), "filled").toEqual([]);
      update({ error: true });
      expect(await axe(), "invalid").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
  },
  {
    ...holds,
    id: "PinInput.accessibility.names",
    says: "aria-label names the group, and its cells with their places unless ariaLabel is given",
    about: "part root",
    fixture: pin({ "aria-label": "Code" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("aria-label"), "the group").toBe("Code");
      expect(attributeOf(root, "aria-label"), "the cells").toEqual(placed("Code", 4));
      update({ ariaLabel: "Digit" });
      expect(root.getAttribute("aria-label"), "the group still").toBe("Code");
      expect(attributeOf(root, "aria-label"), "ariaLabel").toEqual(placed("Digit", 4));
    },
  },
  {
    ...holds,
    id: "PinInput.theme.input-defaults",
    says: "a theme's size and radius for Input reach a PinInput that has none",
    about: "prop size",
    fixture: {
      ...pin(),
      provider: {
        unbuilt: { theme: { components: { Input: { defaultProps: { size: "xl", radius: 0 } } } } },
      },
    },
    assert: ({ root }) => {
      expect(heightOf(root), "size").toBe("64px");
      expect(computed(inputsIn(root)[0], "border-top-left-radius"), "radius").toBe("0px");
    },
  },
  {
    ...holds,
    id: "PinInput.theme.own-over-family",
    says: "a theme's size for PinInput wins over its size for Input, and the caller's over both",
    about: "prop size",
    fixture: {
      ...pin(),
      provider: {
        unbuilt: {
          theme: {
            components: {
              Input: { defaultProps: { size: "xl" } },
              PinInput: { defaultProps: { size: "xs" } },
            },
          },
        },
      },
    },
    assert: ({ root, update }) => {
      expect(heightOf(root), "the theme's").toBe("34px");
      update({ size: "lg" });
      expect(heightOf(root), "the caller's").toBe("54px");
    },
  },
];

export const pinInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "PinInput",
      reference,
      fixture: unbuiltPin,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("PinInput", unbuiltPin).filter(
      ({ id }) => id !== "PinInput.root.ref",
    ),
    ...cellEntries,
    ...typingEntries,
    ...keyEntries,
    ...pasteEntries,
    ...valueEntries,
    ...formEntries,
    ...rootEntries,
  ],
};
