import { expect } from "vite-plus/test";
import { elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";

const reference = {
  props: ["label", "error", "success", "required", "inputWrapperOrder", "component", "renderRoot"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

export const textInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "TextInput.attributes.under-own-type",
      says: "the input's attributes sit under the TextInput's own type, and under the type the caller gives",
      about: "shared attributes",
      fixture: fixture("TextInput", {
        "aria-label": "Name",
        attributes: { input: { type: "number" } },
      }),
      assert: ({ root, update }) => {
        const control = () => root.querySelector("input");
        expect(control()?.getAttribute("type"), "the TextInput's own type").toBe("text");
        update({
          "aria-label": "Name",
          type: "password",
          attributes: { input: { type: "number" } },
        });
        expect(control()?.getAttribute("type"), "the caller's type").toBe("password");
      },
      status: "holds",
    },
    {
      id: "TextInput.input-base.component",
      says: "InputBase gives component, its children and that element's attributes to the control, and labels and describes it",
      about: "prop component",
      fixture: unbuilt(
        "InputBase",
        {
          component: "button",
          type: "button",
          pointer: true,
          class: "given",
          label: "City",
          error: "Pick one",
        },
        "Pick a city",
      ),
      assert: ({ root }) => {
        const button = root.querySelector("button");
        const id = button?.id ?? "";
        expect(root.localName, "the root").toBe("div");
        expect(root.classList.contains("given"), "the class on the root").toBe(true);
        expect(root.querySelector("input"), "no input").toBeNull();
        expect(button?.textContent, "its children").toBe("Pick a city");
        expect(button?.getAttribute("type"), "its type").toBe("button");
        expect(root.querySelector("label")?.getAttribute("for"), "the label").toBe(id);
        expect(button?.getAttribute("aria-describedby"), "the error").toBe(`${id}-error`);
        expect(button?.classList.contains("osechi-InputBase-input"), "the input part").toBe(true);
      },
      status: "holds",
    },
    {
      id: "TextInput.input-base.render-root",
      says: "InputBase gives renderRoot to the control, with its attributes and class",
      about: "prop renderRoot",
      fixture: unbuilt("InputBase", {
        renderRoot: elementRoot("button"),
        label: "City",
        "data-given": "yes",
      }),
      assert: ({ root }) => {
        const button = root.querySelector("button");
        expect(root.localName, "the root").toBe("div");
        expect(root.querySelector("input"), "no input").toBeNull();
        expect(button?.getAttribute("data-given"), "a given attribute").toBe("yes");
        expect(button?.classList.contains("osechi-InputBase-input"), "the input part").toBe(true);
      },
      status: "holds",
    },
    {
      id: "TextInput.input-base.disabled-click",
      says: "a disabled InputBase whose component takes no disabled prevents a click and runs no onClick",
      about: "prop component",
      fixture: unbuilt("InputBase", { component: "a", href: "#went", label: "City" }, "Go"),
      assert: ({ root, update }) => {
        let clicks = 0;
        update({ disabled: true, onClick: () => (clicks += 1) });
        const event = new MouseEvent("click", { bubbles: true, cancelable: true });
        root.querySelector("a")?.dispatchEvent(event);
        expect(event.defaultPrevented, "the click is prevented").toBe(true);
        expect(clicks, "onClick").toBe(0);
      },
      status: "holds",
    },
    {
      id: "TextInput.input-base.labelled-by",
      says: "InputBase names a control that a label's for cannot name, such as a div with a role, by aria-labelledby too, and one it can name by for alone",
      about: "prop label",
      fixture: unbuilt("InputBase", {
        component: "div",
        role: "combobox",
        "aria-expanded": "false",
        tabindex: 0,
        id: "city",
        label: "City",
      }),
      assert: async ({ root, update, axe }) => {
        const labelledBy = () =>
          root.querySelector(".osechi-InputBase-input")?.getAttribute("aria-labelledby");
        expect(labelledBy(), "a div").toBe("city-label");
        expect(await axe(), "axe").toEqual([]);
        update({ component: "input" });
        expect(labelledBy(), "an input").toBeNull();
        update({ component: "div", withAria: false });
        expect(labelledBy(), "without withAria").toBeNull();
      },
      status: "holds",
    },
    {
      id: "TextInput.attributes.no-children",
      says: "a TextInput shows no children it is given",
      about: "shared attributes",
      fixture: unbuilt("TextInput", { "aria-label": "Name" }, "Words"),
      assert: ({ root }) => {
        expect(root.textContent, "no children").toBe("");
        expect(root.querySelector("input")?.childNodes.length, "none in the input").toBe(0);
      },
      status: "holds",
    },
    ...(["Input", "InputBase"] as const).flatMap((name) =>
      [
        { given: "component", defaultProps: { component: "textarea" } },
        { given: "renderRoot", defaultProps: { renderRoot: elementRoot("button") } },
      ].map(({ given, defaultProps }) => ({
        id: `TextInput.theme.${name}-${given}` as const,
        says: `a theme's ${given} for ${name} leaves a TextInput a native input of type text`,
        about: "shared attributes" as const,
        fixture: {
          ...unbuilt("TextInput", { label: "Name", required: true }),
          provider: { unbuilt: { theme: { components: { [name]: { defaultProps } } } } },
        },
        assert: ({ root }: Rendered) => {
          const control = root.querySelector(".osechi-TextInput-input");
          expect(control?.localName, "the element").toBe("input");
          expect(control?.getAttribute("type"), "its type").toBe("text");
          expect(control?.hasAttribute("required"), "required").toBe(true);
          expect(root.querySelector("label")?.getAttribute("for"), "the label").toBe(control?.id);
        },
        status: "holds" as const,
      })),
    ),
    ...entriesOverInputBase("TextInput", (area) => `TextInput.${area}`),
    ...fieldEntries("TextInput", (area) => `TextInput.${area}`),
    ...fieldEntries("InputBase", (area) => `TextInput.base-${area}`),
  ],
};
