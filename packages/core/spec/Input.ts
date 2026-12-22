import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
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
