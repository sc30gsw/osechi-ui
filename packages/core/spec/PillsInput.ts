import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { fieldStatuses, successStylesApi } from "#/spec/input-members.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
import { type IdOf, memberSuite } from "#/spec/system-props.ts";

const reference = {
  props: ["type", "pointer", "disabled", "error", "required", "size", "variant"],
  parts: [],
  variables: [],
  exports: ["PillsInputField", "PillsInput.Field"],
  polymorphic: false,
} as const satisfies Reference;

const frameParts = [
  "root",
  "label",
  "required",
  "description",
  "wrapper",
  "input",
  "section",
  "bottomSection",
  "error",
] as const;

const id: IdOf = (area) => `PillsInput.${area}`;
const fieldId: IdOf = (area) => `PillsInput.field-${area}`;

const fieldPart = { of: "PillsInputField", part: "root" } as const;
const framePart = { part: "input" } as const;

const named = { "aria-label": "Skills" } as const;

const field = (props: Props = {}) => unbuilt("PillsInput.Field", props);

const pillsInput = (props: Props = {}, inside: Props = {}, pills = ["Solid"]): Fixture =>
  unbuilt("PillsInput", props, [
    unbuilt("Pill.Group", {}, [
      ...pills.map((text) => unbuilt("Pill", {}, text)),
      field({ ...named, ...inside }),
    ]),
  ]);

const calls: string[] = [];
const recorded = (name: string) => () => calls.push(name);

const mouse = (target: Element, type: "mousedown" | "click") => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

const hasFocus = (element: Element) => element === document.activeElement;

const inAFieldset = (root: HTMLElement, disabled: boolean, read: () => void) => {
  const fieldset = document.createElement("fieldset");
  fieldset.disabled = disabled;
  root.before(fieldset);
  fieldset.append(root);
  try {
    read();
  } finally {
    fieldset.before(root);
    fieldset.remove();
  }
};

const frameSuite = memberSuite({
  component: "PillsInput",
  id,
  control: "[data-no-overflow]",
  reference: { props: [], parts: frameParts, variables: [], exports: [], polymorphic: false },
  fixture: (props) =>
    unbuilt(
      "PillsInput",
      {
        label: "Skills",
        description: "Helps",
        error: "Wrong",
        required: true,
        leftSection: "L",
        bottomSection: "B",
        ...props,
      },
      [field()],
    ),
  statuses: fieldStatuses,
}).filter((entry) => ![id("statics.classes"), id("root.others")].includes(entry.id));

const fieldSuite = memberSuite({
  component: "PillsInputField",
  id: fieldId,
  reference: { props: [], parts: ["root"], variables: [], exports: [], polymorphic: false },
  fixture: (props) => unbuilt("PillsInputField", { ...named, ...props }),
  statuses: { ...layoutStatuses, "static classes": "holds" },
});

const described = ({ at }: Rendered) => at(fieldPart).getAttribute("aria-describedby");

export const pillsInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...frameSuite,
    ...fieldSuite,
    {
      ...successStylesApi((props) => pillsInput(props)),
      id: id("success.styles-api"),
      about: "every part",
      status: "holds",
    },
    {
      id: id("statics.classes"),
      says: "PillsInput.classes maps each part to its stable class, success among them",
      about: "every part",
      fixture: pillsInput(),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports["PillsInput"]), "classes"), "static classes").toEqual(
          Object.fromEntries([...frameParts, "success"].map((part) => [part, classOf({ part })])),
        );
      },
      status: "holds",
    },
    {
      id: id("statics.members"),
      says: "PillsInput.Field is the PillsInputField the library exports",
      about: "export PillsInputField",
      fixture: pillsInput(),
      assert: ({ exports }) => {
        expect(exports["PillsInputField"], "PillsInputField").toBeInstanceOf(Function);
        expect(Reflect.get(Object(exports["PillsInput"]), "Field"), "PillsInput.Field").toBe(
          exports["PillsInputField"],
        );
      },
      status: "holds",
    },
    {
      id: id("frame.element"),
      says: "the input part is a div that holds the pills and the field, and takes every attribute the component does not read",
      about: "every part",
      fixture: pillsInput({ title: "Hint", "data-given": "given" }),
      assert: ({ at }) => {
        const frame = at(framePart);
        expect(frame.localName, "the frame").toBe("div");
        expect(frame.contains(at(fieldPart)), "the field in it").toBe(true);
        expect(frame.contains(at({ of: "Pill", part: "root" })), "the pill in it").toBe(true);
        expect([frame.title, frame.dataset["given"]], "attributes").toEqual(["Hint", "given"]);
        expect(
          frame.getAttributeNames().filter((name) => name.startsWith("aria-") || name === "id"),
          "no name of its own",
        ).toEqual([]);
      },
      status: "holds",
    },
    {
      id: id("frame.height"),
      says: "at each size a frame with one line is as high as a TextInput, also with an error, and a second line makes it higher",
      about: "prop size",
      fixture: unbuilt("Box", {}, [
        unbuilt("TextInput", { "aria-label": "Name" }),
        pillsInput({ w: 320 }),
      ]),
      assert: ({ all, update }) => {
        const [frame] = all({ of: "PillsInput", part: "input" });
        const [input] = all({ of: "TextInput", part: "input" });
        const heights = () => [frame, input].map((each) => each?.getBoundingClientRect().height);
        for (const size of ["xs", "sm", "md", "lg", "xl"]) {
          update({ size }, 1);
          update({ size }, 2);
          const [ofTheFrame, ofTheInput] = heights();
          expect(ofTheFrame, size).toBe(ofTheInput);
          update({ size, error: true }, 2);
          expect(heights()[0], `${size} with an error`).toBe(ofTheInput);
          update({ size, error: undefined, w: 130 }, 2);
          expect(heights()[0], `${size} on two lines`).toBeGreaterThan(ofTheInput ?? 0);
          update({ size, w: 320 }, 2);
        }
      },
      status: "holds",
    },
    {
      id: id("pills.size-and-variant"),
      says: "the pills and their group take a named size of the PillsInput over the group's own, and a filled PillsInput gives its pills the contrast look",
      about: "prop variant",
      fixture: unbuilt("PillsInput", { size: "lg", variant: "filled" }, [
        unbuilt("Pill.Group", { size: "xs" }, [unbuilt("Pill", {}, "Solid"), field(named)]),
      ]),
      assert: ({ at, update }) => {
        const pill = at({ of: "Pill", part: "root" });
        const read = () => [pill.dataset["size"], pill.dataset["variant"]];
        expect(read(), "large and filled").toEqual(["lg", "contrast"]);
        update({ size: "60px", variant: "default" });
        expect(read(), "a length and the default variant").toEqual(["xs", "default"]);
      },
      status: "holds",
    },
    {
      id: id("field-wiring.id"),
      says: "the label names the field, which takes the id of the PillsInput, and neither the frame nor the root has one",
      about: "export PillsInput.Field",
      fixture: unbuilt("PillsInput", { label: "Skills" }, [field()]),
      assert: ({ root, at, update }) => {
        const read = () => [at({ part: "label" }).getAttribute("for"), at(fieldPart).id];
        const [first, second] = read();
        expect(first, "a made id").toBe(second);
        expect(second, "a made id").not.toBe("");
        update({ id: "skills" });
        expect(read(), "id").toEqual(["skills", "skills"]);
        update({ wrapperProps: { id: "wrapped" } });
        expect(read(), "an id in wrapperProps").toEqual(["wrapped", "wrapped"]);
        expect([root.id, at(framePart).id], "the root and the frame").toEqual(["", ""]);
      },
      status: "holds",
    },
    {
      id: id("field-wiring.div-label"),
      says: "a label that is a div names the field by aria-labelledby",
      about: "every part",
      fixture: unbuilt("PillsInput", { label: "Skills", labelElement: "div" }, [field()]),
      assert: ({ at }) => {
        expect(at(fieldPart).getAttribute("aria-labelledby")).toBe(at({ part: "label" }).id);
      },
      status: "holds",
    },
    {
      id: id("field-wiring.messages"),
      says: "the field is described by the error and the description, then by the success once the error goes, and what the field is given wins",
      about: "prop error",
      fixture: pillsInput({ id: "skills", description: "Helps", error: "Wrong", success: "Fine" }),
      assert: (rendered) => {
        const { at, update } = rendered;
        const invalid = () => at(fieldPart).getAttribute("aria-invalid");
        expect(described(rendered), "an error").toBe("skills-error skills-description");
        expect(invalid(), "an error").toBe("true");
        update({ error: undefined });
        expect(described(rendered), "a success").toBe("skills-success skills-description");
        expect(invalid(), "no error").toBeNull();
        update({ error: true });
        expect([described(rendered), invalid()], "an error with no text").toEqual([
          "skills-description",
          "true",
        ]);
      },
      status: "holds",
    },
    {
      id: id("field-wiring.busy"),
      says: "the field is aria-busy while the PillsInput is loading",
      about: "every part",
      fixture: pillsInput({ loading: true }),
      assert: ({ at, update }) => {
        const busy = () => at(fieldPart).getAttribute("aria-busy");
        expect(busy(), "loading").toBe("true");
        update({ loading: false });
        expect(busy(), "loaded").toBeNull();
      },
      status: "holds",
    },
    {
      id: fieldId("aria.consumer"),
      says: "an aria-describedby and an aria-invalid given to the field are kept",
      about: "every part",
      fixture: pillsInput(
        { error: "Wrong" },
        { "aria-describedby": "hint", "aria-invalid": "false" },
      ),
      assert: (rendered) => {
        expect(described(rendered), "aria-describedby").toBe("hint");
        expect(rendered.at(fieldPart).getAttribute("aria-invalid"), "aria-invalid").toBe("false");
      },
      status: "holds",
      decision: "Q501",
    },
    {
      id: id("field-wiring.required"),
      says: "required gives the label its asterisk and the field aria-required, and never the native required, which would refuse a form whose pills are chosen",
      about: "prop required",
      fixture: unbuilt("PillsInput", { label: "Skills", required: true }, [field()]),
      assert: ({ at, all, update }) => {
        const read = () => [
          all({ part: "required" }).length,
          at(fieldPart).getAttribute("aria-required"),
          at(fieldPart).hasAttribute("required"),
        ];
        expect(read(), "required").toEqual([1, "true", false]);
        update({ withAsterisk: false });
        expect(read(), "with no asterisk").toEqual([0, null, false]);
        update({ required: undefined, withAsterisk: true });
        expect(read(), "an asterisk alone").toEqual([1, "true", false]);
      },
      status: "holds",
      decision: "Q102",
    },
    {
      id: id("field-wiring.disabled"),
      says: "a disabled PillsInput disables its field, and a field disabled itself stays so",
      about: "prop disabled",
      fixture: pillsInput({ disabled: true }),
      assert: ({ at, update }) => {
        const read = () => [
          at(fieldPart).matches(":disabled"),
          "disabled" in at(fieldPart).dataset,
        ];
        expect(read(), "disabled").toEqual([true, true]);
        update({ disabled: false });
        expect(read(), "not disabled").toEqual([false, false]);
      },
      status: "holds",
    },
    {
      id: id("focus.press"),
      says: "a mouse that goes down on the frame or on a pill keeps its default from the browser, calls onMouseDown and then focuses the field",
      about: "every part",
      fixture: pillsInput({
        onMouseDown: () => calls.push(String(document.activeElement?.localName)),
      }),
      assert: ({ at }) => {
        for (const target of [at(framePart), at({ of: "Pill", part: "root" })]) {
          calls.length = 0;
          at(fieldPart).blur();
          expect(mouse(target, "mousedown").defaultPrevented, "the default").toBe(true);
          expect(calls, "called before the focus").toEqual(["body"]);
          expect(hasFocus(at(fieldPart)), "focus").toBe(true);
        }
      },
      status: "holds",
    },
    {
      id: id("focus.click"),
      says: "a click on the frame focuses the field and then calls onClick, and in a disabled fieldset it does neither",
      about: "every part",
      fixture: pillsInput({ onClick: () => calls.push(String(document.activeElement?.localName)) }),
      assert: ({ root, at }) => {
        calls.length = 0;
        inAFieldset(root, true, () => mouse(at(framePart), "click"));
        expect(calls, "in a disabled fieldset").toEqual([]);
        inAFieldset(root, false, () => mouse(at(framePart), "click"));
        expect(calls, "in a fieldset").toEqual(["input"]);
      },
      status: "holds",
    },
    {
      id: id("focus.disabled"),
      says: "a disabled PillsInput says so with aria-disabled, so that its pills count as inactive, calls onMouseDown and not onClick, and its field takes no focus",
      about: "prop disabled",
      fixture: pillsInput({
        disabled: true,
        onMouseDown: recorded("mousedown"),
        onClick: recorded("click"),
      }),
      assert: ({ at }) => {
        calls.length = 0;
        mouse(at(framePart), "mousedown");
        mouse(at(framePart), "click");
        expect(calls).toEqual(["mousedown"]);
        expect(at(framePart).getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        expect(hasFocus(at(fieldPart)), "focus").toBe(false);
      },
      status: "holds",
      decision: "Q499",
    },
    {
      id: id("look.fieldset"),
      says: "in a disabled fieldset the frame looks as a disabled Input does",
      about: "every part",
      fixture: pillsInput(),
      assert: ({ root, at, update }) => {
        const look = () =>
          ["opacity", "cursor"].map((name) => settled(at(framePart), name)).join(" ");
        const enabled = look();
        let inside = "";
        inAFieldset(root, true, () => {
          inside = look();
        });
        update({ disabled: true });
        expect(inside, "in the fieldset").toBe(look());
        expect(inside, "enabled").not.toBe(enabled);
      },
      status: "holds",
    },
    {
      id: id("field-wiring.first"),
      says: "of two fields the first takes the label and the focus of a press on the frame, and a press on a field stays with it",
      about: "every part",
      fixture: unbuilt("PillsInput", { label: "Skills" }, [
        field(),
        field({ "aria-label": "More", pointer: true }),
      ]),
      assert: ({ at, all }) => {
        const [first, second] = all(fieldPart);
        if (first === undefined || second === undefined) throw new Error("A field is missing.");
        expect(at({ part: "label" }).getAttribute("for"), "the label").toBe(first.id);
        mouse(at(framePart), "mousedown");
        expect(hasFocus(first), "a press on the frame").toBe(true);
        mouse(second, "mousedown");
        mouse(second, "click");
        expect(hasFocus(second), "a press on the second").toBe(true);
      },
      status: "holds",
    },
    {
      id: id("focus.no-field"),
      says: "with no field a press and a click call the handlers and move no focus",
      about: "every part",
      fixture: unbuilt(
        "PillsInput",
        { onMouseDown: recorded("mousedown"), onClick: recorded("click") },
        "Nothing chosen",
      ),
      assert: ({ at }) => {
        calls.length = 0;
        mouse(at(framePart), "mousedown");
        mouse(at(framePart), "click");
        expect(calls).toEqual(["mousedown", "click"]);
        expect(document.activeElement).toBe(document.body);
      },
      status: "holds",
    },
    {
      id: fieldId("press.pointer"),
      says: "a press on the field is its own and calls its onMouseDown, and one on a field with pointer goes on to the frame",
      about: "prop pointer",
      fixture: unbuilt("PillsInput", { onMouseDown: recorded("frame") }, [
        field({ ...named, onMouseDown: recorded("field") }),
      ]),
      assert: ({ at, update }) => {
        calls.length = 0;
        expect(mouse(at(fieldPart), "mousedown").defaultPrevented, "the field").toBe(false);
        expect(calls, "the field").toEqual(["field"]);
        update({ pointer: true }, 1);
        expect(mouse(at(fieldPart), "mousedown").defaultPrevented, "with pointer").toBe(true);
        expect(calls, "with pointer").toEqual(["field", "field", "frame"]);
        expect(computed(at(fieldPart), "cursor"), "the cursor").toBe("pointer");
      },
      status: "holds",
    },
    {
      id: fieldId("type.look"),
      says: "a visible field shows, an auto one shows only while it has focus, and a hidden one never does, while each is a text input that takes focus",
      about: "prop type",
      fixture: unbuilt("PillsInput", {}, [field(named)]),
      assert: ({ at, update }) => {
        const input = at(fieldPart);
        const shown = () => computed(input, "opacity") === "1" && input.offsetWidth > 1;
        const read = () => {
          input.blur();
          const atRest = shown();
          input.focus();
          return [
            input.dataset["type"],
            input.getAttribute("type"),
            atRest,
            shown(),
            hasFocus(input),
          ];
        };
        expect(read(), "not given").toEqual(["visible", "text", true, true, true]);
        update({ type: "auto" }, 1);
        expect(read(), "auto").toEqual(["auto", "text", false, true, true]);
        update({ type: "hidden" }, 1);
        expect(read(), "hidden").toEqual(["hidden", "text", false, false, true]);
      },
      status: "holds",
    },
    {
      id: id("look.field-focus"),
      says: "the frame has the ring and the border of a focused Input while its field has focus, the border of an error staying",
      about: "every part",
      fixture: unbuilt("Box", {}, [unbuilt("TextInput", { "aria-label": "Name" }), pillsInput()]),
      assert: ({ all, update }) => {
        const [frame] = all({ of: "PillsInput", part: "input" });
        const [input] = all({ of: "TextInput", part: "input" });
        const [inside] = all(fieldPart);
        if (frame === undefined || input === undefined || inside === undefined) {
          throw new Error("The fixture lost a part.");
        }
        const look = (element: HTMLElement) =>
          ["outline-style", "outline-width", "outline-color", "border-top-color"].map((name) =>
            settled(element, name),
          );
        for (const props of [{}, { error: true }, { variant: "filled", error: undefined }]) {
          update(props, 1);
          update(props, 2);
          input.focus();
          const expected = look(input);
          inside.focus();
          expect(look(frame), JSON.stringify(props)).toEqual(expected);
          expect(computed(inside, "outline-style"), "the field's own ring").toBe("none");
        }
      },
      status: "holds",
    },
    {
      id: fieldId("alone.wrapper"),
      says: "a field with no PillsInput keeps its id, and in an Input.Wrapper it is what the label names",
      about: "every part",
      fixture: unbuilt("InputWrapper", { label: "Skills", description: "Helps", id: "skills" }, [
        field({ id: "own" }),
      ]),
      assert: (rendered) => {
        expect(rendered.at(fieldPart).id, "id").toBe("skills");
        expect(described(rendered), "the description").toBe("skills-description");
      },
      status: "holds",
    },
    {
      id: id("accessibility.axe"),
      says: "axe finds no violation in a PillsInput with a label, a description, an error and pills",
      about: "every part",
      fixture: unbuilt("PillsInput", { label: "Skills", description: "Helps", error: "Wrong" }, [
        unbuilt("Pill.Group", {}, [unbuilt("Pill", { withRemoveButton: true }, "Solid"), field()]),
      ]),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
      status: "holds",
    },
  ],
};
