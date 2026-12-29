import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { inTheNextTask } from "#/spec/inline-control-readings.ts";
import type { IdOf } from "#/spec/system-props.ts";

const reference = {
  props: [
    "visible",
    "autocomplete",
    "defaultVisible",
    "onVisibilityChange",
    "visibilityToggleIcon",
    "visibilityToggleButtonProps",
    "visibilityToggleFocusable",
    "rightSection",
    "size",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: ["innerInput", "visibilityToggle"],
  variables: ["--psi-button-size", "--psi-icon-size", "--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const id: IdOf = (area) => `PasswordInput.${area}`;

const password = (props: Props = {}) =>
  unbuilt("PasswordInput", { "aria-label": "Password", ...props });

const inputOf = ({ at }: Pick<Rendered, "at">) => at({ part: "input" }) as HTMLInputElement;

const toggleOf = ({ at }: Pick<Rendered, "at">) => at({ part: "visibilityToggle" });

const press = async (field: Pick<Rendered, "at">) => {
  toggleOf(field).click();
  await inTheNextTask();
};

const shownIn = (field: Pick<Rendered, "at">) => [
  inputOf(field).type,
  toggleOf(field).getAttribute("aria-pressed"),
];

const sizesIn = (field: Pick<Rendered, "at">) => [
  computed(toggleOf(field), "width"),
  computed(toggleOf(field).querySelector("svg") as Element, "width"),
];

const hidden = ["password", "false"];
const shown = ["text", "true"];

const asked: unknown[] = [];
const heard: string[] = [];

const visibilityEntries: readonly Entry[] = [
  {
    id: id("visible.toggled"),
    says: "a press of the toggle shows the password as text, the next one hides it, and each calls onVisibilityChange",
    about: "prop onVisibilityChange",
    fixture: password({ onVisibilityChange: (visible: boolean) => asked.push(visible) }),
    assert: async (field) => {
      asked.length = 0;
      expect(shownIn(field), "at the start").toEqual(hidden);
      await press(field);
      expect(shownIn(field), "after a press").toEqual(shown);
      await press(field);
      expect(shownIn(field), "after another").toEqual(hidden);
      expect(asked, "the calls").toEqual([true, false]);
    },
    status: "holds",
  },
  {
    id: id("visible.default"),
    says: "defaultVisible shows the password at the start, and a press hides it",
    about: "prop defaultVisible",
    fixture: password({ defaultVisible: true }),
    assert: async (field) => {
      expect(shownIn(field), "at the start").toEqual(shown);
      await press(field);
      expect(shownIn(field), "after a press").toEqual(hidden);
    },
    status: "holds",
  },
  {
    id: id("visible.held"),
    says: "visible holds what is shown: a press only asks for the other value",
    about: "prop visible",
    fixture: password({
      visible: false,
      onVisibilityChange: (visible: boolean) => asked.push(visible),
    }),
    assert: async (field) => {
      asked.length = 0;
      await press(field);
      expect(asked, "the call").toEqual([true]);
      expect(shownIn(field), "refused").toEqual(hidden);
      field.update({ visible: true });
      expect(shownIn(field), "taken").toEqual(shown);
    },
    status: "holds",
  },
];

const toggleEntries: readonly Entry[] = [
  {
    id: id("toggle.button"),
    says: "the toggle is a button with a name that submits no form, and Tab reaches it unless visibilityToggleFocusable is false",
    about: "prop visibilityToggleFocusable",
    fixture: password(),
    assert: (field) => {
      const toggle = toggleOf(field);
      expect(
        [toggle.localName, toggle.getAttribute("type"), toggle.getAttribute("aria-label")],
        "the button",
      ).toEqual(["button", "button", "Toggle password visibility"]);
      expect(toggle.tabIndex, "in the tab order").toBe(0);
      field.update({ visibilityToggleFocusable: false });
      expect(toggle.tabIndex, "out of it").toBe(-1);
    },
    status: "holds",
    decision: "Q102",
  },
  {
    id: id("toggle.props"),
    says: "visibilityToggleButtonProps give the toggle its name, its attributes and its class, a handler hears the press first, and one that prevents the default keeps the password hidden",
    about: "prop visibilityToggleButtonProps",
    fixture: password({
      visibilityToggleButtonProps: {
        "aria-label": "Show the password",
        class: "given",
        style: { opacity: "0.25" },
        onMouseDown: () => heard.push("mousedown"),
        onClick: () => heard.push("click"),
      },
      onVisibilityChange: () => heard.push("asked"),
    }),
    assert: (field) => {
      heard.length = 0;
      const toggle = toggleOf(field);
      expect(toggle.getAttribute("aria-label"), "the name").toBe("Show the password");
      expect(
        ["given", field.classOf({ part: "visibilityToggle" })].map((name) =>
          toggle.classList.contains(name),
        ),
        "the classes",
      ).toEqual([true, true]);
      expect(computed(toggle, "opacity"), "the style").toBe("0.25");
      toggle.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      toggle.click();
      expect(heard, "the order").toEqual(["mousedown", "click", "asked"]);
      field.update({
        visibilityToggleButtonProps: { onClick: (event: Event) => event.preventDefault() },
      });
      toggle.click();
      expect(heard.length, "prevented").toBe(3);
    },
    status: "holds",
  },
  {
    id: id("toggle.icon"),
    says: "visibilityToggleIcon draws the icon from reveal, which follows what is shown",
    about: "prop visibilityToggleIcon",
    fixture: password({
      visibilityToggleIcon: (props: { readonly reveal: boolean }) => () =>
        props.reveal ? "Hide" : "Show",
    }),
    assert: async (field) => {
      expect(toggleOf(field).textContent, "hidden").toBe("Show");
      await press(field);
      expect(toggleOf(field).textContent, "shown").toBe("Hide");
      field.update({ visibilityToggleIcon: undefined });
      expect(toggleOf(field).querySelectorAll("svg").length, "the eye").toBe(1);
    },
    status: "holds",
  },
  {
    id: id("toggle.replaced"),
    says: "a rightSection takes the toggle's place, and visible still shows the password",
    about: "prop rightSection",
    fixture: password({ rightSection: "R", visible: true }),
    assert: (field) => {
      expect(field.all({ part: "visibilityToggle" }), "no toggle").toEqual([]);
      expect(field.at({ part: "section" }).textContent, "the section").toBe("R");
      expect(inputOf(field).type, "the type").toBe("text");
    },
    status: "holds",
  },
  {
    id: id("toggle.disabled"),
    says: "a disabled field shows no toggle, also when a fieldset disables it",
    about: "part visibilityToggle",
    fixture: password(),
    assert: (field) => {
      const display = () => computed(toggleOf(field), "display");
      expect(display(), "enabled").not.toBe("none");
      field.update({ disabled: true });
      expect(display(), "disabled").toBe("none");
      field.update({ disabled: false });
      const fieldset = document.createElement("fieldset");
      field.root.replaceWith(fieldset);
      fieldset.append(field.root);
      fieldset.disabled = true;
      expect(display(), "in a disabled fieldset").toBe("none");
      fieldset.replaceWith(field.root);
    },
    status: "holds",
  },
  {
    id: id("toggle.press-area"),
    says: "a press at any corner of the right section, as high as the field, presses the toggle",
    about: "part visibilityToggle",
    fixture: password({ style: { width: "300px" } }),
    assert: (field) => {
      const toggle = toggleOf(field);
      for (const size of ["xs", "sm", "xl"]) {
        field.update({ size });
        const { left, right, top, bottom } = field.at({ part: "section" }).getBoundingClientRect();
        for (const [x, y] of [
          [left + 2, top + 2],
          [right - 2, bottom - 2],
        ] as const) {
          expect(toggle.contains(document.elementFromPoint(x, y)), `${size} at ${x}, ${y}`).toBe(
            true,
          );
        }
      }
    },
    status: "holds",
  },
];

const inputEntries: readonly Entry[] = [
  {
    id: id("input.inner"),
    says: "innerInput and input name the one input: the classes, the styles and the attributes of both reach it",
    about: "part innerInput",
    fixture: password({
      classes: { input: "outer", innerInput: "inner" },
      styles: { input: { "letter-spacing": "1px" }, innerInput: { "word-spacing": "2px" } },
      attributes: { innerInput: { title: "Inner" } },
    }),
    assert: (field) => {
      const input = inputOf(field);
      expect(field.at({ part: "innerInput" }), "one element").toBe(input);
      expect(
        ["outer", "inner"].map((name) => input.classList.contains(name)),
        "classes",
      ).toEqual([true, true]);
      expect(
        [computed(input, "letter-spacing"), computed(input, "word-spacing"), input.title],
        "styles and attributes",
      ).toEqual(["1px", "2px", "Inner"]);
    },
    status: "holds",
  },
  {
    id: id("input.autocomplete"),
    says: "autocomplete is current-password until it is given",
    about: "prop autocomplete",
    fixture: password(),
    assert: (field) => {
      expect(inputOf(field).getAttribute("autocomplete"), "unset").toBe("current-password");
      field.update({ autocomplete: "new-password" });
      expect(inputOf(field).getAttribute("autocomplete"), "given").toBe("new-password");
    },
    status: "holds",
    decision: "Q102",
  },
  {
    id: id("size.steps"),
    says: "each size step gives the toggle and its icon a size of their own, and a size that is no step makes the toggle as high as the field",
    about: "prop size",
    fixture: password(),
    assert: (field) => {
      const sizes = ["xs", "sm", "md", "lg", "xl", "60px"].map((size) => {
        field.update({ size });
        return sizesIn(field);
      });
      expect(sizes, "the toggle and its icon").toEqual([
        ["24px", "14px"],
        ["26px", "16px"],
        ["28px", "18px"],
        ["32px", "20px"],
        ["40px", "22px"],
        ["60px", "16px"],
      ]);
    },
    status: "holds",
  },
  {
    id: id("variables.button-size"),
    says: "--psi-button-size sets the size of the toggle, and the size of visibilityToggleButtonProps comes first",
    about: "variable --psi-button-size",
    fixture: password({ vars: () => ({ root: { "--psi-button-size": "30px" } }) }),
    assert: (field) => {
      expect(sizesIn(field), "given").toEqual(["30px", "16px"]);
      field.update({ visibilityToggleButtonProps: { size: 36 } });
      expect(sizesIn(field), "the toggle's own").toEqual(["36px", "16px"]);
    },
    status: "holds",
  },
  {
    id: id("variables.icon-size"),
    says: "--psi-icon-size sets the size of the eye and leaves the toggle as it is",
    about: "variable --psi-icon-size",
    fixture: password({ vars: () => ({ root: { "--psi-icon-size": "10px" } }) }),
    assert: (field) => {
      expect(sizesIn(field), "given").toEqual(["26px", "10px"]);
    },
    status: "holds",
  },
  {
    id: id("section.pointer-events"),
    says: "the right section takes the pointer and the left one lets it through until they are told otherwise",
    about: "prop rightSection",
    fixture: password({ leftSection: "L", rightSection: "R" }),
    assert: (field) => {
      expect(
        field.all({ part: "section" }).map((section) => computed(section, "pointer-events")),
        "pointer-events",
      ).toEqual(["none", "all"]);
    },
    status: "holds",
  },
];

const ownVersions: ReadonlySet<string> = new Set([
  id("sections.pointer-events-default"),
  id("statics.classes"),
  id("parts.stable-class"),
]);

export const passwordInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...visibilityEntries,
    ...toggleEntries,
    ...inputEntries,
    {
      id: id("parts.drawn"),
      says: "renders a field's parts, with innerInput on the input and the toggle in the right section, each with its stable class",
      about: "part visibilityToggle",
      fixture: password({
        label: "Name",
        description: "Helps",
        error: "Wrong",
        required: true,
        bottomSection: "B",
      }),
      assert: ({ parts }) => {
        expect(parts(), "parts").toEqual([
          "bottomSection",
          "description",
          "error",
          "innerInput",
          "input",
          "label",
          "required",
          "root",
          "section",
          "visibilityToggle",
          "wrapper",
        ]);
      },
      status: "holds",
    },
    {
      id: id("statics.parts"),
      says: "PasswordInput.classes maps each part to its stable class",
      about: "shared attributes",
      fixture: password(),
      assert: ({ exports, classOf }) => {
        const classes = Reflect.get(Object(exports["PasswordInput"]), "classes") as object;
        expect(Object.keys(classes), "its own parts").toEqual(
          expect.arrayContaining(["input", "innerInput", "visibilityToggle", "success"]),
        );
        expect(classes, "static classes").toEqual(
          Object.fromEntries(Object.keys(classes).map((part) => [part, classOf({ part })])),
        );
      },
      status: "holds",
    },
    ...entriesOverInputBase("PasswordInput", id, { size: "sm", rightSectionPointerEvents: "all" }),
    ...fieldEntries("PasswordInput", id).filter((entry) => !ownVersions.has(entry.id)),
  ],
};
