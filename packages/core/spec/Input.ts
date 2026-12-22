import { expect } from "vite-plus/test";
import { elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";

const reference = {
  props: [
    "label",
    "description",
    "success",
    "withAsterisk",
    "inputContainer",
    "inputWrapperOrder",
    "labelElement",
    "variant",
    "leftSection",
    "leftSectionPointerEvents",
    "disabled",
    "withErrorStyles",
    "inputSize",
    "loading",
    "withAria",
    "rootRef",
    "component",
    "renderRoot",
  ],
  parts: [],
  variables: ["--input-height", "--input-label-size"],
  exports: ["Input.Wrapper", "Input.ClearButton"],
} as const satisfies Reference;

const field = (props: PropsOf<"Input"> = {}) =>
  fixture("Input", { "aria-label": "Field", ...props });

const wrapped = (props: PropsOf<"InputWrapper">, inputProps: PropsOf<"Input"> = {}) =>
  fixture("InputWrapper", { id: "mail", ...props }, [fixture("Input", inputProps)]);

const control = (root: HTMLElement) => root.querySelector("input");

const boxed = (child: unknown) => {
  const box = document.createElement("div");
  box.setAttribute("data-container", "");
  box.append(...[child].flat().filter((node): node is Node => node instanceof Node));
  return box;
};

const roots: HTMLElement[] = [];

export const inputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "an id given to the Input wins over the wrapper's, and the label and the messages follow it",
      about: "prop label",
      fixture: fixture("InputWrapper", { label: "Email", description: "Work mail" }, [
        fixture("Input", { id: "email" }),
      ]),
      assert: ({ root }) => {
        expect(control(root)?.id, "the Input's id").toBe("email");
        expect(root.querySelector("label")?.getAttribute("for"), "the label's for").toBe("email");
        expect(control(root)?.getAttribute("aria-describedby"), "described by").toBe(
          "email-description",
        );
        expect(root.querySelector("p")?.id, "the description's id").toBe("email-description");
      },
      status: "holds",
    },
    {
      says: "only the first Input under a wrapper takes the wrapper's id and messages, so no two inputs share an id",
      about: "prop label",
      fixture: fixture("InputWrapper", { label: "Name", error: "Wrong" }, [
        fixture("Input", { "aria-label": "First" }),
        fixture("Input", { "aria-label": "Second" }),
      ]),
      assert: ({ root }) => {
        const [first, second] = [...root.querySelectorAll("input")];
        const label = root.querySelector("label");
        expect(first?.id, "the first input has the wrapper's id").not.toBe("");
        expect(label?.getAttribute("for"), "the label names the first input").toBe(first?.id);
        expect(second?.id ?? "", "the second input has no id of the wrapper").toBe("");
        expect(second?.hasAttribute("aria-describedby"), "the second is not described").toBe(false);
      },
      status: "holds",
    },
    {
      says: "Input renders its root around a native input, with data-variant and data-size on both",
      about: "prop variant",
      fixture: field({ variant: "filled" }),
      assert: ({ root }) => {
        expect(root.localName, "the root").toBe("div");
        expect(root.getAttribute("data-variant"), "the root's variant").toBe("filled");
        expect(root.getAttribute("data-size"), "the root's size").toBe("sm");
        expect(control(root)?.getAttribute("data-variant"), "the input's variant").toBe("filled");
      },
      status: "holds",
    },
    {
      says: "size and radius set --input-height and --input-radius on the root",
      about: "variable --input-height",
      fixture: field({ size: "lg", radius: "xs" }),
      assert: ({ root, update }) => {
        const height = () => getComputedStyle(root).getPropertyValue("--input-height");
        const large = height();
        expect(large, "--input-height").not.toBe("");
        expect(
          getComputedStyle(root).getPropertyValue("--input-radius"),
          "--input-radius",
        ).not.toBe("");
        update({ "aria-label": "Field", size: "xs" });
        expect(height(), "another size").not.toBe(large);
      },
      status: "holds",
    },
    {
      says: "leftSection and rightSection render sections with data-position, and the root and the input carry data-with-*-section",
      about: "prop leftSection",
      fixture: field({ leftSection: "L", rightSection: "R" }),
      assert: ({ root, at }) => {
        const sections = [...root.querySelectorAll("[data-position]")];
        expect(
          sections.map((section) => section.getAttribute("data-position")),
          "positions",
        ).toEqual(["left", "right"]);
        expect(at({ part: "section" }).textContent, "the left section").toBe("L");
        expect(root.hasAttribute("data-with-left-section"), "root left").toBe(true);
        expect(control(root)?.hasAttribute("data-with-right-section"), "input right").toBe(true);
      },
      status: "holds",
    },
    {
      says: "leftSectionPointerEvents sets the section's pointer-events variable",
      about: "prop leftSectionPointerEvents",
      fixture: field({ leftSection: "L", leftSectionPointerEvents: "all" }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--input-left-section-pointer-events")).toBe(
          "all",
        );
      },
      status: "holds",
    },
    {
      says: "disabled, pointer and multiline set their data attributes, and disabled the input's own",
      about: "prop disabled",
      fixture: field({ disabled: true, pointer: true, multiline: true }),
      assert: ({ root }) => {
        expect(control(root)?.disabled, "the input is disabled").toBe(true);
        for (const name of ["data-disabled", "data-pointer", "data-multiline"]) {
          expect(root.hasAttribute(name), name).toBe(true);
        }
      },
      status: "holds",
    },
    {
      says: "error sets aria-invalid and data-error, and withErrorStyles={false} keeps aria-invalid without the error look",
      about: "prop withErrorStyles",
      fixture: field({ error: true }),
      assert: ({ root, update }) => {
        expect(control(root)?.getAttribute("aria-invalid"), "aria-invalid").toBe("true");
        expect(root.hasAttribute("data-error"), "data-error").toBe(true);
        update({ "aria-label": "Field", error: true, withErrorStyles: false });
        expect(control(root)?.getAttribute("aria-invalid"), "still invalid").toBe("true");
        expect(root.hasAttribute("data-error"), "no error look").toBe(false);
      },
      status: "holds",
    },
    {
      says: "success sets data-success unless an error is given",
      about: "prop success",
      fixture: field({ success: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-success"), "success look").toBe(true);
        update({ "aria-label": "Field", success: true, error: true });
        expect(root.hasAttribute("data-success"), "the error wins").toBe(false);
      },
      status: "holds",
    },
    {
      says: "loading renders a loader in the right section, or the left one with loadingPosition left",
      about: "prop loading",
      fixture: field({ loading: true }),
      assert: ({ root, update }) => {
        const position = () =>
          root.querySelector('[role="status"], .osechi-Loader-root')?.closest("[data-position]");
        expect(position()?.getAttribute("data-position"), "right").toBe("right");
        update({ "aria-label": "Field", loading: true, loadingPosition: "left" });
        expect(position()?.getAttribute("data-position"), "left").toBe("left");
      },
      status: "holds",
    },
    {
      says: "inputSize writes the input's HTML size attribute",
      about: "prop inputSize",
      fixture: field({ inputSize: "12" }),
      assert: ({ root }) => {
        expect(control(root)?.getAttribute("size")).toBe("12");
      },
      status: "holds",
    },
    {
      says: "withAria={false} writes no aria-invalid and no required",
      about: "prop withAria",
      fixture: field({ withAria: false, error: true, required: true }),
      assert: ({ root }) => {
        expect(control(root)?.hasAttribute("aria-invalid"), "aria-invalid").toBe(false);
        expect(control(root)?.hasAttribute("required"), "required").toBe(false);
      },
      status: "holds",
    },
    {
      says: "class and style go to the root, every other attribute to the input",
      about: "every part",
      fixture: field({ class: "mine", title: "Hint", "data-x": "1" }),
      assert: ({ root }) => {
        expect(root.classList.contains("mine"), "class on the root").toBe(true);
        expect(control(root)?.getAttribute("title"), "title on the input").toBe("Hint");
        expect(control(root)?.getAttribute("data-x"), "data-x on the input").toBe("1");
      },
      status: "holds",
    },
    {
      says: "Input.Wrapper renders a label for the Input inside it, with the id <input id>-label, and takes its own id on its root",
      about: "prop label",
      fixture: wrapped({ label: "Mail" }, { id: "given" }),
      assert: ({ root }) => {
        const label = root.querySelector("label");
        const id = control(root)?.id ?? "";
        expect(root.id, "the wrapper's own id").toBe("mail");
        expect(id, "the Input's own id").toBe("given");
        expect(label?.getAttribute("for"), "for").toBe(id);
        expect(label?.getAttribute("id"), "id").toBe(`${id}-label`);
      },
      status: "holds",
    },
    {
      says: 'labelElement="div" renders the label as a div with no for, and the input is labelled by it',
      about: "prop labelElement",
      fixture: wrapped({ label: "Mail", labelElement: "div" }),
      assert: ({ root }) => {
        const labelledBy = control(root)?.getAttribute("aria-labelledby") ?? "";
        expect(root.querySelector("label"), "no label element").toBeNull();
        expect(labelledBy, "aria-labelledby").toBe(`${control(root)?.id}-label`);
        expect(root.querySelector(`[id="${labelledBy}"]`)?.localName, "the label").toBe("div");
      },
      status: "holds",
    },
    {
      says: "the input's aria-describedby lists the error, the success and the description, in that order, for those given",
      about: "prop description",
      fixture: wrapped({ description: "Helps", error: "Wrong" }),
      assert: ({ root, update }) => {
        const ids = (...parts: string[]) => parts.map((part) => `${control(root)?.id}-${part}`);
        expect(control(root)?.getAttribute("aria-describedby"), "error first").toBe(
          ids("error", "description").join(" "),
        );
        update({ id: "mail", description: "Helps", error: undefined, success: "Fine" });
        expect(control(root)?.getAttribute("aria-describedby"), "success").toBe(
          ids("success", "description").join(" "),
        );
      },
      status: "holds",
    },
    {
      says: "required shows the asterisk, hidden from assistive technology, and marks the Input aria-required, and withAsterisk decides both alone",
      about: "prop withAsterisk",
      fixture: wrapped({ label: "Mail", required: true }),
      assert: ({ root, update }) => {
        const asterisk = () => root.querySelector('[aria-hidden="true"]');
        expect(asterisk()?.textContent, "required").toBe("*");
        expect(control(root)?.getAttribute("aria-required"), "wrapper required").toBe("true");
        update({ id: "mail", label: "Mail", required: true, withAsterisk: false });
        expect(asterisk(), "withAsterisk false").toBeNull();
        update({ id: "mail", label: "Mail", required: false, withAsterisk: true });
        expect(asterisk()?.textContent, "withAsterisk alone").toBe("*");
        expect(control(root)?.getAttribute("aria-required"), "aria-required").toBe("true");
      },
      status: "holds",
    },
    {
      says: "inputWrapperOrder renders the label, the description, the input and the error in its order, and leaves out what it does not list",
      about: "prop inputWrapperOrder",
      fixture: wrapped({
        label: "Mail",
        description: "Helps",
        error: "Wrong",
        inputWrapperOrder: ["error", "input", "label"],
      }),
      assert: ({ root }) => {
        const children = [...root.children];
        expect(
          children.map((child) => child.localName),
          "the order",
        ).toEqual(["p", "div", "label"]);
        expect(root.textContent, "no description").not.toContain("Helps");
      },
      status: "holds",
    },
    {
      says: "inputContainer wraps the input",
      about: "prop inputContainer",
      fixture: wrapped({ inputContainer: boxed }),
      assert: ({ root }) => {
        expect(control(root)?.closest("[data-container]"), "the container").not.toBeNull();
      },
      status: "holds",
    },
    {
      says: "the wrapper's size sets --input-label-size on its label",
      about: "variable --input-label-size",
      fixture: wrapped({ label: "Mail", size: "lg" }),
      assert: ({ root, update }) => {
        const label = () => root.querySelector("label");
        const size = () => {
          const found = label();
          return found === null
            ? ""
            : getComputedStyle(found).getPropertyValue("--input-label-size");
        };
        const large = size();
        expect(large, "--input-label-size").not.toBe("");
        update({ id: "mail", label: "Mail", size: "xs" });
        expect(size(), "another size").not.toBe(large);
      },
      status: "holds",
    },
    {
      says: "rootRef receives the root",
      about: "prop rootRef",
      fixture: field({ rootRef: (element: HTMLElement) => roots.push(element) }),
      assert: ({ root }) => {
        expect(roots.at(-1)).toBe(root);
      },
      status: "holds",
    },
    {
      says: "Input carries Wrapper, ClearButton, Label, Description, Error, Success and Placeholder as static members",
      about: "export Input.Wrapper",
      fixture: field(),
      assert: ({ exports }) => {
        const input = exports["Input"] as Record<string, unknown>;
        for (const member of [
          "Wrapper",
          "ClearButton",
          "Label",
          "Description",
          "Error",
          "Success",
          "Placeholder",
        ]) {
          expect(input[member], member).toBe(exports[`Input${member}`]);
        }
      },
      status: "holds",
    },
    {
      says: 'component="button" with pointer renders the control as a button that keeps its own type and children, and the root stays a div',
      about: "prop component",
      fixture: unbuilt(
        "Input",
        {
          component: "button",
          pointer: true,
          type: "button",
          id: "city",
          name: "city",
          class: "on-root",
        },
        "Pick a city",
      ),
      assert: ({ root }) => {
        const button = root.querySelector("button");
        expect(root.localName, "the root").toBe("div");
        expect(root.classList.contains("on-root"), "the class on the root").toBe(true);
        expect(control(root), "no input").toBeNull();
        expect(button?.textContent, "its children").toBe("Pick a city");
        expect(button?.getAttribute("type"), "its own type").toBe("button");
        expect(button?.id, "the id").toBe("city");
        expect(button?.getAttribute("name"), "the name").toBe("city");
        expect(button?.hasAttribute("data-pointer"), "data-pointer").toBe(true);
        expect(button?.classList.contains("osechi-Input-input"), "the input part").toBe(true);
      },
      status: "holds",
    },
    {
      says: 'component="button" keeps the look of a field: the height of the size, text at the start, and the pointer cursor',
      about: "prop component",
      fixture: unbuilt(
        "Input",
        { component: "button", pointer: true, type: "button", size: "lg" },
        "Pick a city",
      ),
      assert: ({ root }) => {
        const button = root.querySelector("button") as Element;
        expect(getComputedStyle(button).height, "the height").toBe(getComputedStyle(root).height);
        expect(getComputedStyle(button).textAlign, "the text's side").toBe("start");
        expect(getComputedStyle(button).cursor, "the cursor").toBe("pointer");
      },
      status: "holds",
    },
    {
      says: 'component="textarea" with multiline renders a textarea that takes rows, required and disabled, and is as high as an input when it has one row, with an error too',
      about: "prop component",
      fixture: unbuilt("Input", {
        component: "textarea",
        multiline: true,
        rows: 1,
        required: true,
        disabled: true,
        "aria-label": "Notes",
      }),
      assert: ({ root, update }) => {
        const area = root.querySelector("textarea") as HTMLTextAreaElement;
        const height = () => area.getBoundingClientRect().height;
        expect(area.required, "required").toBe(true);
        expect(area.disabled, "disabled").toBe(true);
        expect(getComputedStyle(area).resize, "no handle to drag").toBe("none");
        for (const size of ["xs", "sm", "md", "lg", "xl"]) {
          update({ size });
          const field = Number.parseFloat(getComputedStyle(area).minHeight);
          expect(Math.abs(height() - field), `one row at ${size}`).toBeLessThan(1);
        }
        const plain = height();
        update({ error: true });
        expect(getComputedStyle(area).borderTopWidth, "the border of an error").toBe("2px");
        expect(height(), "one row with an error").toBe(plain);
        update({ error: false });
        update({ rows: 4 });
        expect(height(), "four rows").toBeGreaterThan(plain * 1.5);
        expect(getComputedStyle(area).alignContent, "the text starts at the top").toBe("normal");
        expect(getComputedStyle(area).paddingTop, "space over the first line").not.toBe("0px");
        update({ variant: "unstyled" });
        expect(getComputedStyle(area).paddingTop, "none when unstyled").toBe("0px");
      },
      status: "holds",
    },
    {
      says: 'component="select" renders a select with the options it is given, its value, required, disabled and size',
      about: "prop component",
      fixture: unbuilt("Input", {
        component: "select",
        value: "b",
        required: true,
        inputSize: "2",
        "aria-label": "Tea",
        children: () =>
          ["a", "b"].map((value) => Object.assign(document.createElement("option"), { value })),
      }),
      assert: ({ root }) => {
        const select = root.querySelector("select") as HTMLSelectElement;
        expect(select.options.length, "the options").toBe(2);
        expect(select.value, "the value").toBe("b");
        expect(select.required, "required").toBe(true);
        expect(select.size, "the size").toBe(2);
      },
      status: "holds",
    },
    {
      says: "an attribute the element does not take is left out: a button gets no required, aria-required or size, and a div no disabled but aria-disabled",
      about: "prop component",
      fixture: unbuilt("InputWrapper", { label: "City", required: true }, [
        unbuilt(
          "Input",
          { component: "button", type: "button", required: true, inputSize: "3", disabled: true },
          "Pick a city",
        ),
        unbuilt("Input", { component: "button", type: "button" }, "Second"),
        unbuilt("Input", { component: "div", disabled: true, required: true }, "Third"),
      ]),
      assert: ({ root }) => {
        const [first] = root.querySelectorAll("button");
        const div = root.querySelector("div.osechi-Input-input");
        for (const name of ["required", "aria-required", "size", "aria-disabled"]) {
          expect(first?.hasAttribute(name), `${name} on a button`).toBe(false);
        }
        expect(first?.disabled, "a button's disabled").toBe(true);
        expect(first?.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(div?.hasAttribute("disabled"), "disabled on a div").toBe(false);
        expect(div?.hasAttribute("required"), "required on a div").toBe(false);
        expect(div?.getAttribute("aria-disabled"), "aria-disabled on a div").toBe("true");
      },
      status: "holds",
    },
    {
      says: "a disabled control that takes no disabled, a link or a div with a role, prevents a click and runs no onClick, which it runs again once enabled",
      about: "prop component",
      fixture: unbuilt("Input", { component: "a", href: "#went", disabled: true }, "Go"),
      assert: ({ root, update }) => {
        let clicks = 0;
        const click = () => {
          const event = new MouseEvent("click", { bubbles: true, cancelable: true });
          root.querySelector(".osechi-Input-input")?.dispatchEvent(event);
          return event.defaultPrevented;
        };
        const onClick = (event: Event) => {
          clicks += 1;
          event.preventDefault();
        };
        for (const given of [
          { component: "a" },
          { component: "div", role: "button", tabindex: 0 },
        ]) {
          clicks = 0;
          update({ ...given, disabled: true, onClick });
          expect(click(), "a disabled click is prevented").toBe(true);
          expect(clicks, "onClick while disabled").toBe(0);
        }
        update({ component: "a", disabled: false, onClick });
        click();
        expect(clicks, "onClick while enabled").toBe(1);
      },
      status: "holds",
    },
    {
      says: "a custom element takes disabled, required and size as they are given, and no aria-disabled",
      about: "prop component",
      fixture: unbuilt("Input", {
        component: "city-field",
        disabled: true,
        required: true,
        inputSize: "3",
      }),
      assert: ({ root }) => {
        const field = root.querySelector("city-field");
        for (const name of ["disabled", "required", "size"]) {
          expect(field?.hasAttribute(name), name).toBe(true);
        }
        expect(field?.hasAttribute("aria-disabled"), "aria-disabled").toBe(false);
      },
      status: "holds",
    },
    {
      says: "a control of another element takes the wrapper's id, label and messages, and aria-invalid",
      about: "prop component",
      fixture: unbuilt(
        "InputWrapper",
        { label: "City", description: "Where you live", error: "Pick one" },
        [unbuilt("Input", { component: "button", type: "button", error: true }, "Pick a city")],
      ),
      assert: async ({ root, axe }) => {
        const button = root.querySelector("button");
        const id = button?.id ?? "";
        expect(id, "the wrapper's id").not.toBe("");
        expect(root.querySelector("label")?.getAttribute("for"), "the label").toBe(id);
        expect(button?.getAttribute("aria-describedby"), "the messages").toBe(
          `${id}-error ${id}-description`,
        );
        expect(button?.getAttribute("aria-invalid"), "aria-invalid").toBe("true");
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
    {
      says: "renderRoot renders the control, given its attributes, id, required and disabled, and the root keeps the class",
      about: "prop renderRoot",
      fixture: unbuilt("Input", {
        renderRoot: elementRoot("select"),
        class: "on-root",
        id: "city",
        required: true,
        disabled: true,
        "data-given": "yes",
        "aria-label": "City",
      }),
      assert: ({ root }) => {
        const select = root.querySelector("select");
        expect(root.localName, "the root").toBe("div");
        expect(root.classList.contains("on-root"), "the class on the root").toBe(true);
        expect(control(root), "no input").toBeNull();
        expect(select?.id, "the id").toBe("city");
        expect(select?.required, "required").toBe(true);
        expect(select?.disabled, "disabled").toBe(true);
        expect(select?.getAttribute("data-given"), "a given attribute").toBe("yes");
        expect(select?.classList.contains("osechi-Input-input"), "the input part").toBe(true);
      },
      status: "holds",
    },
    {
      says: "a native input shows no children it is given",
      about: "prop component",
      fixture: unbuilt("Input", { "aria-label": "Field" }, "Words"),
      assert: ({ root }) => {
        expect(root.textContent, "no children").toBe("");
        expect(control(root)?.childNodes.length, "none in the input").toBe(0);
      },
      status: "holds",
    },
    {
      says: 'Input.ClearButton is a CloseButton: a native button with type="button", the transparent variant and the sm size when no Input gives it one, carrying the stable root classes of both',
      about: "export Input.ClearButton",
      fixture: fixture("Input.ClearButton", { "aria-label": "Clear" }),
      assert: ({ root }) => {
        expect(root.tagName, "tag").toBe("BUTTON");
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("data-variant"), "variant").toBe("transparent");
        expect(root.getAttribute("data-size"), "size").toBe("sm");
        expect(root.classList.contains("osechi-CloseButton-root"), "CloseButton class").toBe(true);
        expect(root.classList.contains("osechi-InputClearButton-root"), "own class").toBe(true);
      },
      status: "holds",
    },
    {
      says: "Input.ClearButton keeps the size and the variant it is given, and disabled disables it",
      about: "export Input.ClearButton",
      fixture: fixture("Input.ClearButton", {
        "aria-label": "Clear",
        size: "lg",
        variant: "subtle",
        disabled: true,
      }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-size"), "size").toBe("lg");
        expect(root.getAttribute("data-variant"), "variant").toBe("subtle");
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(root.getAttribute("type"), "type").toBe("button");
      },
      status: "holds",
    },
    {
      says: 'Input.ClearButton component="a" renders a link with its href and no type',
      about: "export Input.ClearButton",
      fixture: unbuilt("Input.ClearButton", {
        component: "a",
        href: "#clear",
        "aria-label": "Clear",
      }),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "its href").toBe("#clear");
        expect(root.hasAttribute("type"), "no type").toBe(false);
        expect(root.classList.contains("osechi-InputClearButton-root"), "own class").toBe(true);
      },
      status: "holds",
    },
    {
      says: "Input.ClearButton renders the element renderRoot returns, given its attributes and class",
      about: "export Input.ClearButton",
      fixture: unbuilt("Input.ClearButton", {
        renderRoot: elementRoot("article"),
        "aria-label": "Clear",
      }),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("article");
        expect(root.getAttribute("aria-label"), "its label").toBe("Clear");
        expect(root.classList.contains("osechi-InputClearButton-root"), "own class").toBe(true);
      },
      status: "holds",
    },
    {
      says: "axe finds no violation in an Input.ClearButton named by aria-label",
      about: "export Input.ClearButton",
      fixture: fixture("Input.ClearButton", { "aria-label": "Clear" }),
      assert: async ({ axe }) => {
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
  ],
};
