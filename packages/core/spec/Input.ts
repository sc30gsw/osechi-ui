import { expect } from "vite-plus/test";
import { computed, elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { fieldPartProps, fieldStatuses, inputMemberEntries } from "#/spec/input-members.ts";
import { settled } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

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

const ownSuite = memberSuite({
  component: "Input",
  id: (area) => `Input.${area}`,
  control: "input",
  reference: {
    props: [],
    parts: ["root", "input", "section", "bottomSection"],
    variables: ["--input-height"],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) =>
    unbuilt("Input", {
      "aria-label": "Field",
      leftSection: "L",
      bottomSection: "B",
      success: true,
      pointer: true,
      ...props,
    }),
  statuses: fieldStatuses,
});

const paddingOf = (root: HTMLElement, side: "left" | "right") => {
  const input = control(root);
  return input === null ? "" : computed(input, `padding-${side}`);
};

const events: string[] = [];

const ownEntries: readonly MemberEntry[] = [
  ...fieldPartProps("Input", (area) => `Input.${area}`),
  {
    id: "Input.render.defaults",
    says: "with no props the Input has the default variant and the sm size, takes the wiring of its error, and shows no section, no loader and no state",
    about: "every part",
    fixture: field(),
    assert: ({ root, all, update }) => {
      expect(root.getAttribute("data-variant"), "variant").toBe("default");
      expect(root.getAttribute("data-size"), "size").toBe("sm");
      expect(all({ part: "section" }), "sections").toEqual([]);
      expect(control(root)?.disabled, "disabled").toBe(false);
      for (const name of ["data-error", "data-success", "data-pointer", "data-multiline"]) {
        expect(root.hasAttribute(name), name).toBe(false);
      }
      update({ error: true });
      expect(control(root)?.getAttribute("aria-invalid"), "withAria").toBe("true");
      expect(root.hasAttribute("data-error"), "withErrorStyles").toBe(true);
      update({ error: undefined, success: true });
      expect(root.hasAttribute("data-success"), "withSuccessStyles").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Input.variant.values",
    says: "variant default and filled draw a box around the text, and unstyled draws no border and no padding",
    about: "every part",
    fixture: field({ variant: "default" }),
    assert: ({ at, update }) => {
      const input = at({ part: "input" });
      const box = () => [computed(input, "border-top-style"), computed(input, "padding-left")];
      expect(box(), "default").toEqual(["solid", "12px"]);
      update({ variant: "filled" });
      expect(box(), "filled").toEqual(["solid", "12px"]);
      update({ variant: "unstyled" });
      expect(box(), "unstyled").toEqual(["none", "0px"]);
    },
    status: "holds",
  },
  {
    id: "Input.radius.steps",
    says: "radius takes each step of xs to xl, each no smaller than the one before, and a number in px",
    about: "every part",
    fixture: field({ radius: "xs" }),
    assert: ({ at, update }) => {
      const corner = () =>
        Number.parseFloat(computed(at({ part: "input" }), "border-top-left-radius"));
      const steps = ["xs", "sm", "md", "lg", "xl"].map((radius) => {
        update({ radius });
        return corner();
      });
      expect(steps, "the steps in order").toEqual(steps.toSorted((one, other) => one - other));
      expect(new Set(steps).size, "different steps").toBeGreaterThan(1);
      update({ radius: 3 });
      expect(corner(), "a number").toBe(3);
    },
    status: "holds",
  },
  {
    id: "Input.size.steps",
    says: "size takes each step of xs to xl, each higher than the one before, and a length",
    about: "every part",
    fixture: field({ size: "xs" }),
    assert: ({ at, update }) => {
      const height = () => at({ part: "input" }).getBoundingClientRect().height;
      const steps = ["xs", "sm", "md", "lg", "xl"].map((size) => {
        update({ size });
        return height();
      });
      expect(steps, "the steps in order").toEqual(
        [...new Set(steps)].toSorted((one, other) => one - other),
      );
      update({ size: "61px" });
      expect(height(), "a length").toBe(61);
    },
    status: "holds",
  },
  {
    id: "Input.sections.width",
    says: "leftSectionWidth and rightSectionWidth set the width of their section and the padding that keeps the text clear of it, and with none a section is as wide as the Input is high",
    about: "every part",
    fixture: field({ leftSection: "L", rightSection: "R", size: "61px" }),
    assert: ({ root, all, update }) => {
      const widths = () => all({ part: "section" }).map((section) => section.offsetWidth);
      const paddings = () => [paddingOf(root, "left"), paddingOf(root, "right")];
      expect(widths(), "with no width").toEqual([61, 61]);
      expect(paddings(), "padding with no width").toEqual(["61px", "61px"]);
      update({ leftSectionWidth: 50, rightSectionWidth: "4rem" });
      expect(widths(), "widths").toEqual([50, 64]);
      expect(paddings(), "paddings").toEqual(["50px", "64px"]);
    },
    status: "holds",
  },
  {
    id: "Input.sections.pointer-events-default",
    says: "a section lets the pointer through to the input unless its pointer events prop says otherwise",
    about: "every part",
    fixture: field({ leftSection: "L", rightSection: "R" }),
    assert: ({ all, update }) => {
      const pointers = () =>
        all({ part: "section" }).map((section) => computed(section, "pointer-events"));
      expect(pointers(), "with no prop").toEqual(["none", "none"]);
      update({ leftSectionPointerEvents: "auto", rightSectionPointerEvents: "all" });
      expect(pointers(), "given").toEqual(["auto", "all"]);
    },
    status: "holds",
  },
  {
    id: "Input.sections.bottom",
    says: "bottomSection renders its part under the input inside the root, which carries data-with-bottom-section",
    about: "every part",
    fixture: field({ bottomSection: "B" }),
    assert: ({ root, at, update }) => {
      const bottom = at({ part: "bottomSection" });
      expect(bottom.textContent, "its content").toBe("B");
      expect(bottom.getBoundingClientRect().top, "under the input").toBeGreaterThanOrEqual(
        control(root)?.getBoundingClientRect().bottom ?? Infinity,
      );
      expect(root.hasAttribute("data-with-bottom-section"), "data attribute").toBe(true);
      update({ bottomSection: undefined });
      expect(root.hasAttribute("data-with-bottom-section"), "taken away").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Input.sections.bottom-inherits",
    says: "a bottom section under the input takes the colour of the root, and the padding a consumer gives it adds to its height",
    about: "every part",
    fixture: field({
      bottomSection: "B",
      c: "rgb(250, 128, 114)",
      styles: { bottomSection: { height: "30px", padding: "5px" } },
    }),
    assert: ({ root, at }) => {
      const bottom = at({ part: "bottomSection" });
      expect(computed(bottom, "color"), "the colour").toBe(computed(root, "color"));
      expect(computed(root, "color"), "the root's").toBe("rgb(250, 128, 114)");
      expect(bottom.offsetHeight, "the padding outside the height").toBe(40);
    },
    status: "holds",
  },
  {
    id: "Input.loading.size",
    says: "the loader is half as wide as its section, whatever the size of the Input, unless loaderProps give it a size, and loaderProps reach the loader",
    about: "every part",
    fixture: field({ loading: true, size: "60px" }),
    assert: ({ at, update }) => {
      const width = () => at({ of: "Loader", part: "root" }).getBoundingClientRect().width;
      expect(width(), "half of 60px").toBeCloseTo(30, 1);
      update({ size: "40px" });
      expect(width(), "half of 40px").toBeCloseTo(20, 1);
      update({ rightSectionWidth: 80 });
      expect(width(), "half of the section").toBeCloseTo(40, 1);
      update({ loaderProps: { size: "13px", "data-given": "given" } });
      expect(width(), "a size of its own").toBeCloseTo(13, 1);
      expect(
        at({ of: "Loader", part: "root" }).getAttribute("data-given"),
        "an attribute of loaderProps",
      ).toBe("given");
    },
    status: "holds",
  },
  {
    id: "Input.loading.replaces",
    says: "loading takes the place of the section on its side and leaves the other, and loading={false} shows both sections",
    about: "every part",
    fixture: field({ leftSection: "L", rightSection: "R", loading: true }),
    assert: ({ root, all, update }) => {
      const loaders = () => all({ of: "Loader", part: "root" }).length;
      expect([root.textContent, loaders()], "on the right").toEqual(["L", 1]);
      update({ loadingPosition: "left" });
      expect([root.textContent, loaders()], "on the left").toEqual(["R", 1]);
      update({ loading: false });
      expect([root.textContent, loaders()], "not loading").toEqual(["LR", 0]);
    },
    status: "holds",
  },
  {
    id: "Input.success.styles",
    says: "withSuccessStyles={false} keeps the success look off the root and the input, and withSuccessStyles={true} shows it",
    about: "every part",
    fixture: field({ success: true, withSuccessStyles: false }),
    assert: ({ root, update }) => {
      const marks = () => [root, control(root)].map((each) => each?.hasAttribute("data-success"));
      expect(marks(), "off").toEqual([false, false]);
      update({ withSuccessStyles: true });
      expect(marks(), "on").toEqual([true, true]);
    },
    status: "holds",
  },
  {
    id: "Input.direction.root",
    says: "dir on an Input turns its sections with its text: the left section and the space for it are at the start of the direction given, whatever the direction around it",
    about: "every part",
    fixture: field({ leftSection: "L", size: "36px", dir: "rtl" }),
    assert: ({ root, container, at, update }) => {
      const start = () => {
        const section = at({ part: "section" }).getBoundingClientRect();
        const around = root.getBoundingClientRect();
        return Math.abs(section.left - around.left) < 1 ? "left" : "right";
      };
      expect([start(), paddingOf(root, "right")], "rtl in ltr").toEqual(["right", "36px"]);
      container.dir = "rtl";
      update({ dir: "ltr" });
      expect([start(), paddingOf(root, "left")], "ltr in rtl").toEqual(["left", "36px"]);
    },
    status: "holds",
  },
  {
    id: "Input.required.native",
    says: "required makes the input required for the browser and required={false} does not",
    about: "every part",
    fixture: field({ required: true }),
    assert: ({ root, update }) => {
      expect(control(root)?.required, "required").toBe(true);
      update({ required: false });
      expect(control(root)?.required, "required={false}").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Input.aria.consumer",
    says: "an aria-describedby or aria-invalid the consumer gives an Input wins over its wrapper's messages and its own error",
    about: "every part",
    fixture: fixture("InputWrapper", { description: "Helps", error: "Wrong" }, [
      fixture("Input", { "aria-describedby": "hint", "aria-invalid": "false", error: true }),
    ]),
    assert: ({ root }) => {
      expect(control(root)?.getAttribute("aria-describedby"), "aria-describedby").toBe("hint");
      expect(control(root)?.getAttribute("aria-invalid"), "aria-invalid").toBe("false");
    },
    status: "holds",
  },
  {
    id: "Input.events.focus",
    says: "onFocus and onBlur of the input are called as it takes and loses focus",
    about: "every part",
    fixture: field({ onFocus: () => events.push("focus"), onBlur: () => events.push("blur") }),
    assert: ({ root }) => {
      events.length = 0;
      control(root)?.focus();
      expect(document.activeElement, "the focused element").toBe(control(root));
      control(root)?.blur();
      expect(events, "calls").toEqual(["focus", "blur"]);
    },
    status: "holds",
  },
  {
    id: "Input.accessibility.axe",
    says: "axe finds no violation in an Input named by aria-label, nor with an error",
    about: "every part",
    fixture: field(),
    assert: async ({ axe, update }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ error: true });
      expect(await axe(), "with an error").toEqual([]);
    },
    status: "holds",
  },
];

export const inputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "Input.field.own-id",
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
      id: "Input.field.one-holder",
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
      id: "Input.render.root-and-input",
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
      id: "Input.size.variables",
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
      id: "Input.sections.both",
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
      id: "Input.sections.pointer-events",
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
      id: "Input.states.data-attributes",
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
      id: "Input.error.look",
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
      id: "Input.success.look",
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
      id: "Input.loading.section",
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
      id: "Input.input-size.attribute",
      says: "inputSize writes the input's HTML size attribute",
      about: "prop inputSize",
      fixture: field({ inputSize: "12" }),
      assert: ({ root }) => {
        expect(control(root)?.getAttribute("size")).toBe("12");
      },
      status: "holds",
    },
    {
      id: "Input.with-aria.off",
      says: "withAria={false} writes no aria-invalid and no aria-busy, and the input stays required for the browser",
      about: "prop withAria",
      fixture: field({ withAria: false, error: true, loading: true, required: true }),
      assert: ({ root }) => {
        expect(control(root)?.hasAttribute("aria-invalid"), "aria-invalid").toBe(false);
        expect(control(root)?.hasAttribute("aria-busy"), "aria-busy").toBe(false);
        expect(control(root)?.required, "required").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Input.root.class-and-others",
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
      id: "Input.wrapper-label.ids",
      says: "Input.Wrapper renders a label for the Input inside it, with the id <input id>-label, and gives the Input its id",
      about: "prop label",
      fixture: wrapped({ label: "Mail" }),
      assert: ({ root }) => {
        const label = root.querySelector("label");
        const id = control(root)?.id ?? "";
        expect(root.hasAttribute("id"), "no id on the wrapper's root").toBe(false);
        expect(id, "the wrapper's id on the input").toBe("mail");
        expect(label?.getAttribute("for"), "for").toBe(id);
        expect(label?.getAttribute("id"), "id").toBe(`${id}-label`);
      },
      status: "holds",
    },
    {
      id: "Input.wrapper-label.element",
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
      id: "Input.wrapper-described-by.order",
      says: "the input's aria-describedby lists the error, or the success with no error, and then the description",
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
      id: "Input.wrapper-asterisk.required",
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
      id: "Input.wrapper-order.given",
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
      id: "Input.wrapper-container.input",
      says: "inputContainer wraps the input",
      about: "prop inputContainer",
      fixture: wrapped({ inputContainer: boxed }),
      assert: ({ root }) => {
        expect(control(root)?.closest("[data-container]"), "the container").not.toBeNull();
      },
      status: "holds",
    },
    {
      id: "Input.wrapper-size.label",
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
      id: "Input.root.root-ref",
      says: "rootRef receives the root",
      about: "prop rootRef",
      fixture: field({ rootRef: (element: HTMLElement) => roots.push(element) }),
      assert: ({ root }) => {
        expect(roots.at(-1)).toBe(root);
      },
      status: "holds",
    },
    {
      id: "Input.statics.members",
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
      id: "Input.component.button",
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
      id: "Input.component.button-look",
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
      id: "Input.component.textarea",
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
        expect(settled(area, "outline-width"), "the line of an error").toBe("1px");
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
      id: "Input.component.select",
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
      id: "Input.component.attributes-not-taken",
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
      id: "Input.component.disabled-click",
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
      id: "Input.component.custom-element",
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
      id: "Input.component.wrapper-wiring",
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
      id: "Input.render-root.control",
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
      id: "Input.component.native-children",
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
      id: "Input.clear-button.default",
      says: 'Input.ClearButton is a CloseButton: a native button with type="button", marked as transparent and as its default look when no variant is given, of the sm size when no Input gives it one, carrying the stable root classes of both',
      about: "export Input.ClearButton",
      fixture: fixture("Input.ClearButton", { "aria-label": "Clear" }),
      assert: ({ root }) => {
        expect(root.tagName, "tag").toBe("BUTTON");
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.getAttribute("data-variant"), "variant").toBe("transparent");
        expect(root.hasAttribute("data-default-look"), "its default look").toBe(true);
        expect(root.getAttribute("data-size"), "size").toBe("sm");
        expect(root.classList.contains("osechi-CloseButton-root"), "CloseButton class").toBe(true);
        expect(root.classList.contains("osechi-InputClearButton-root"), "own class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Input.clear-button.given",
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
      id: "Input.clear-button.component",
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
      id: "Input.clear-button.render-root",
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
      id: "Input.clear-button.axe",
      says: "axe finds no violation in an Input.ClearButton named by aria-label",
      about: "export Input.ClearButton",
      fixture: fixture("Input.ClearButton", { "aria-label": "Clear" }),
      assert: async ({ axe }) => {
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
    ...ownSuite,
    ...ownEntries,
    ...inputMemberEntries,
  ],
};
