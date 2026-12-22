import { expect } from "vite-plus/test";
import { elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";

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
      says: "description and error are shown together",
      about: "prop error",
      fixture: unbuilt("TextInput", {
        description: "Helps",
        error: "Wrong",
        "aria-label": "Name",
      }),
      assert: ({ root }) => {
        expect(root.textContent, "the field's text").toContain("Helps");
        expect(root.textContent, "the field's text").toContain("Wrong");
        const control = root.querySelector("input");
        const describedBy = control?.getAttribute("aria-describedby") ?? "";
        const errorId = root.querySelector(".osechi-TextInput-error")?.getAttribute("id") ?? "";
        const descriptionId =
          root.querySelector(".osechi-TextInput-description")?.getAttribute("id") ?? "";
        expect(describedBy, "error id precedes description id").toBe(`${errorId} ${descriptionId}`);
      },
      status: "holds",
      decision: "Q177",
    },
    {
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
      says: "label renders with for matching the input id and labelElement div drops for and sets aria-labelledby",
      about: "prop label",
      fixture: unbuilt("TextInput", { id: "email-field", label: "Email" }),
      assert: ({ root, update }) => {
        const label = root.querySelector("label");
        const control = root.querySelector("input");
        expect(label?.getAttribute("for"), "label for").toBe("email-field");
        expect(label?.getAttribute("id"), "label id").toBe("email-field-label");
        expect(control?.getAttribute("id"), "input id").toBe("email-field");
        update({ id: "email-field", label: "Email", labelElement: "div" });
        expect(root.querySelector("label"), "no label element when div").toBeNull();
        expect(control?.getAttribute("aria-labelledby"), "aria-labelledby").toBe(
          "email-field-label",
        );
      },
      status: "holds",
    },
    {
      says: "required and withAsterisk control the asterisk and aria-required",
      about: "prop required",
      fixture: unbuilt("TextInput", { label: "Name", required: true }),
      assert: ({ root, update }) => {
        expect(root.querySelector(".osechi-TextInput-required")?.textContent, "asterisk").toBe("*");
        expect(root.querySelector("input")?.hasAttribute("required"), "native required").toBe(true);
        expect(root.querySelector("input")?.hasAttribute("aria-required"), "no aria-required").toBe(
          false,
        );
        update({ label: "Name", required: true, withAsterisk: false });
        expect(root.querySelector(".osechi-TextInput-required"), "asterisk hidden").toBeNull();
        update({ label: "Name", required: false, withAsterisk: true });
        expect(
          root.querySelector(".osechi-TextInput-required")?.textContent,
          "asterisk shown",
        ).toBe("*");
        expect(root.querySelector("input")?.getAttribute("aria-required"), "aria-required").toBe(
          "true",
        );
      },
      status: "holds",
    },
    {
      says: "inputWrapperOrder reorders label, description, input and error",
      about: "prop inputWrapperOrder",
      fixture: unbuilt("TextInput", {
        label: "Name",
        description: "Hint",
        error: "Required",
        inputWrapperOrder: ["error", "input", "label", "description"],
      }),
      assert: ({ root }) => {
        const children = [...root.children];
        expect(children[0]?.classList.contains("osechi-TextInput-error"), "error first").toBe(true);
        expect(children[1]?.classList.contains("osechi-TextInput-wrapper"), "input second").toBe(
          true,
        );
        expect(children[2]?.classList.contains("osechi-TextInput-label"), "label third").toBe(true);
        expect(
          children[3]?.classList.contains("osechi-TextInput-description"),
          "description fourth",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      says: "the success message follows the whole inputWrapperOrder, whatever it lists, and the input is always described by it",
      about: "prop success",
      fixture: unbuilt("TextInput", {
        label: "Name",
        success: "Saved",
        inputWrapperOrder: ["label", "input"],
      }),
      assert: ({ root, update }) => {
        const control = () => root.querySelector("input");
        const success = () => root.querySelector(".osechi-TextInput-success");
        expect(success()?.textContent, "success outside the order").toBe("Saved");
        expect(control()?.getAttribute("aria-describedby"), "described by the success").toBe(
          success()?.getAttribute("id"),
        );
        update({
          label: "Name",
          success: "Saved",
          error: "Wrong",
          inputWrapperOrder: ["error", "label", "input"],
        });
        const children = [...root.children];
        expect(children[0]?.classList.contains("osechi-TextInput-error"), "error first").toBe(true);
        expect(
          children.at(-1)?.classList.contains("osechi-TextInput-success"),
          "success last",
        ).toBe(true);
      },
      status: "holds",
    },
    {
      says: "the --input-* variables are read where the reference sets them: one given on the wrapper part sizes the input, and one on the root is redeclared by the wrapper",
      about: "variable --input-height",
      fixture: unbuilt("TextInput", {
        "aria-label": "Name",
        styles: { wrapper: { "--input-height": "60px" } },
      }),
      assert: ({ root, update }) => {
        const height = () => getComputedStyle(root.querySelector("input") as Element).height;
        expect(height(), "a wrapper variable").toBe("60px");
        update({
          "aria-label": "Name",
          styles: undefined,
          style: { "--input-height": "60px" },
        });
        expect(height(), "a root variable").not.toBe("60px");
      },
      status: "holds",
    },
    {
      says: "aria-describedby lists the error, the success and the description, in that order",
      about: "prop success",
      fixture: unbuilt("TextInput", {
        id: "mail",
        description: "Helps",
        error: "Wrong",
        success: "Fine",
        "aria-label": "Mail",
      }),
      assert: ({ root }) => {
        expect(
          root.querySelector("input")?.getAttribute("aria-describedby"),
          "aria-describedby",
        ).toBe("mail-error mail-success mail-description");
        expect(root.querySelector("#mail-success")?.textContent, "the success message").toBe(
          "Fine",
        );
      },
      status: "holds",
    },
    {
      says: "error={true} renders no message, sets aria-invalid on the input and data-error on the root",
      about: "prop error",
      fixture: unbuilt("TextInput", { error: true, "aria-label": "Name" }),
      assert: ({ root }) => {
        expect(root.querySelector(".osechi-TextInput-error"), "no error message").toBeNull();
        expect(root.querySelector("input")?.getAttribute("aria-invalid"), "aria-invalid").toBe(
          "true",
        );
        expect(root.hasAttribute("data-error"), "data-error on the root").toBe(true);
      },
      status: "holds",
    },
    {
      says: "TextInput is InputBase with a text input: each part carries InputBase's stable class before TextInput's, and the input has type text",
      about: "shared attributes",
      fixture: unbuilt("TextInput", { label: "Name", class: "given" }),
      assert: ({ root }) => {
        const input = root.querySelector("input");
        const label = root.querySelector("label");
        expect([...root.classList].slice(-3), "the root's classes").toEqual([
          "osechi-InputBase-root",
          "osechi-TextInput-root",
          "given",
        ]);
        expect(input?.classList.contains("osechi-InputBase-input"), "InputBase's input").toBe(true);
        expect(input?.classList.contains("osechi-TextInput-input"), "TextInput's input").toBe(true);
        expect(label?.classList.contains("osechi-InputBase-label"), "InputBase's label").toBe(true);
        expect(input?.getAttribute("type"), "the type").toBe("text");
      },
      status: "holds",
    },
    {
      says: "mod and the data attributes given for the root land on the root, not on the input",
      about: "shared attributes",
      fixture: unbuilt("TextInput", {
        "aria-label": "Name",
        mod: { foo: true },
        attributes: { root: { "data-x": "1" } },
      }),
      assert: ({ root }) => {
        const input = root.querySelector("input");
        expect(root.hasAttribute("data-foo"), "mod on the root").toBe(true);
        expect(root.getAttribute("data-x"), "the root's attribute").toBe("1");
        expect(root.getAttribute("data-size"), "the size on the root").toBe("sm");
        expect(input?.hasAttribute("data-foo"), "no mod on the input").toBe(false);
        expect(input?.hasAttribute("data-x"), "no root attribute on the input").toBe(false);
        expect(input?.hasAttribute("data-size"), "no size on the input").toBe(false);
      },
      status: "holds",
    },
    {
      says: "a theme's defaultProps for InputBase reach a TextInput, which renders InputBase and has no default of its own for them",
      about: "shared attributes",
      fixture: {
        ...unbuilt("TextInput", { "aria-label": "Name", label: "Name" }),
        provider: {
          props: {
            theme: {
              components: {
                InputBase: { defaultProps: { size: "lg", variant: "filled", labelElement: "div" } },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.getAttribute("data-size"), "the size").toBe("lg");
        expect(root.querySelector("input")?.getAttribute("data-variant"), "the variant").toBe(
          "filled",
        );
        expect(root.querySelector("label"), "the label element").toBeNull();
      },
      status: "holds",
    },
    {
      says: "the class goes to the root, and every other attribute to the input",
      about: "shared attributes",
      fixture: unbuilt("TextInput", {
        class: "given",
        name: "email",
        placeholder: "you@example.com",
        "aria-label": "Mail",
      }),
      assert: ({ root }) => {
        const input = root.querySelector("input");
        expect(root.tagName, "the root").toBe("DIV");
        expect(root.classList.contains("given"), "the class on the root").toBe(true);
        expect(input?.classList.contains("given"), "no class on the input").toBe(false);
        expect(input?.getAttribute("name"), "name on the input").toBe("email");
        expect(input?.getAttribute("placeholder"), "placeholder on the input").toBe(
          "you@example.com",
        );
        expect(input?.getAttribute("aria-label"), "aria-label on the input").toBe("Mail");
        expect(root.hasAttribute("name"), "no name on the root").toBe(false);
      },
      status: "holds",
    },
    {
      says: "an aria-labelledby, aria-describedby or aria-invalid a consumer gives is kept on the input, with or without withAria",
      about: "shared attributes",
      fixture: unbuilt("TextInput", {
        "aria-labelledby": "heading",
        "aria-describedby": "hint",
        "aria-invalid": "true",
      }),
      assert: ({ root, update }) => {
        const input = root.querySelector("input");
        expect(input?.getAttribute("aria-labelledby"), "aria-labelledby").toBe("heading");
        expect(input?.getAttribute("aria-describedby"), "aria-describedby").toBe("hint");
        expect(input?.getAttribute("aria-invalid"), "aria-invalid").toBe("true");
        update({
          "aria-labelledby": "heading",
          "aria-describedby": "hint",
          "aria-invalid": "true",
          withAria: false,
          error: "Wrong",
        });
        expect(input?.getAttribute("aria-labelledby"), "aria-labelledby, no aria").toBe("heading");
        expect(input?.getAttribute("aria-describedby"), "aria-describedby, no aria").toBe("hint");
        expect(input?.getAttribute("aria-invalid"), "aria-invalid, no aria").toBe("true");
        update({
          "aria-labelledby": undefined,
          "aria-describedby": undefined,
          "aria-invalid": undefined,
          withAria: true,
          description: "Hint",
          error: "Wrong",
          id: "field",
        });
        expect(input?.getAttribute("aria-describedby"), "undefined gives the component's").toBe(
          "field-error field-description",
        );
        expect(input?.getAttribute("aria-invalid"), "undefined gives the component's").toBe("true");
      },
      status: "holds",
    },
    {
      says: "an aria attribute among the input's attributes, or a boolean aria-invalid, is kept, and the component's own value fills the one a consumer leaves out",
      about: "shared attributes",
      fixture: unbuilt("TextInput", {
        id: "box",
        attributes: { input: { "aria-describedby": "hint", "aria-labelledby": "heading" } },
        "aria-invalid": true,
      }),
      assert: ({ root, update }) => {
        const input = root.querySelector("input");
        expect(input?.getAttribute("aria-describedby"), "aria-describedby").toBe("hint");
        expect(input?.getAttribute("aria-labelledby"), "aria-labelledby").toBe("heading");
        expect(input?.getAttribute("aria-invalid"), "a boolean aria-invalid").toBe("true");
        update({
          attributes: { input: {} },
          "aria-invalid": undefined,
          description: "Help",
          error: "Wrong",
        });
        expect(input?.getAttribute("aria-describedby"), "own aria-describedby").toBe(
          "box-error box-description",
        );
        expect(input?.getAttribute("aria-invalid"), "own aria-invalid").toBe("true");
      },
      status: "holds",
    },
    {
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
  ],
};
