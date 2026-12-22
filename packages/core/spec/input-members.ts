import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

export const fieldStatuses = { ...layoutStatuses, "static classes": "holds" } as const;

const wrapperParts = ["root", "label", "required", "description", "error"] as const;

type EntryBody = Omit<MemberEntry, "id">;

const holds = { about: "every part", status: "holds" } as const;

const wrapper = (props: Props = {}, input: Props = {}): Fixture =>
  unbuilt("InputWrapper", props, [unbuilt("Input", { "aria-label": "Mail", ...input })]);

const wrapperSuite = memberSuite({
  component: "InputWrapper",
  id: (area) => `Input.wrapper-${area}`,
  reference: { props: [], parts: wrapperParts, variables: [], exports: [], polymorphic: false },
  fixture: (props) =>
    wrapper({ label: "Mail", description: "Helps", error: "Wrong", required: true, ...props }),
  statuses: fieldStatuses,
}).filter(({ id }) => id !== "Input.wrapper-statics.classes");

export function successStylesApi(fixtureOf: (props: Props) => Fixture): EntryBody {
  return {
    ...holds,
    says: "classes, styles and attributes reach the success part",
    fixture: fixtureOf({
      success: "Fine",
      classes: { success: "test-success" },
      styles: { success: { "text-align": "end" } },
      attributes: { success: { title: "Hint" } },
    }),
    assert: ({ at }) => {
      const success = at({ part: "success" });
      expect(success.classList.contains("test-success"), "classes").toBe(true);
      expect(computed(success, "text-align"), "styles").toBe("end");
      expect(success.getAttribute("title"), "attributes").toBe("Hint");
    },
  };
}

const wrapperEntries: readonly MemberEntry[] = [
  { ...successStylesApi(wrapper), id: "Input.wrapper-success.styles-api" },
  {
    ...holds,
    id: "Input.wrapper-statics.classes",
    says: "InputWrapper.classes maps each part to its stable class, success among them",
    fixture: wrapper(),
    assert: ({ exports, classOf }) => {
      expect(Reflect.get(Object(exports["InputWrapper"]), "classes"), "static classes").toEqual(
        Object.fromEntries([...wrapperParts, "success"].map((part) => [part, classOf({ part })])),
      );
    },
  },
  {
    ...holds,
    id: "Input.wrapper-success.place",
    says: "the success message renders where inputWrapperOrder places the error, and nowhere when the order leaves the error out, the input then described by no success",
    fixture: wrapper({ label: "Mail", success: "Fine" }),
    assert: ({ root, at, all, update }) => {
      const input = () => root.querySelector("input");
      expect(root.lastElementChild, "after the input").toBe(at({ part: "success" }));
      expect(at({ part: "success" }).textContent, "the message").toBe("Fine");
      expect(input()?.getAttribute("aria-describedby"), "described by it").toBe(
        at({ part: "success" }).id,
      );
      update({ inputWrapperOrder: ["error", "input", "label"] });
      expect(root.firstElementChild, "in the error's place").toBe(at({ part: "success" }));
      update({ inputWrapperOrder: ["label", "input"] });
      expect(all({ part: "success" }), "with no place for the error").toEqual([]);
      expect(input()?.hasAttribute("aria-describedby"), "not described").toBe(false);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-success.under-error",
    says: "an error, error={true} among them, takes the place of the success message, its data-success and its id in aria-describedby",
    fixture: wrapper({ error: "Wrong", success: "Fine" }),
    assert: ({ root, all, at, update }) => {
      const describedBy = () => root.querySelector("input")?.getAttribute("aria-describedby");
      expect(all({ part: "success" }), "no success beside an error").toEqual([]);
      expect(describedBy(), "described by the error alone").toBe(at({ part: "error" }).id);
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      expect(root.hasAttribute("data-success"), "no data-success").toBe(false);
      update({ error: true });
      expect(all({ part: "success" }), "no success beside error={true}").toEqual([]);
      update({ error: undefined });
      expect(at({ part: "success" }).textContent, "the success with no error").toBe("Fine");
      expect(root.hasAttribute("data-error"), "no data-error").toBe(false);
      expect(root.hasAttribute("data-success"), "data-success").toBe(true);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-messages.boolean",
    says: "error={true} and success={true} set data-error and data-success, and render no message and no id in aria-describedby",
    fixture: wrapper({ error: true }),
    assert: ({ root, all, update }) => {
      const nothing = (part: string) => {
        expect(all({ part }), `no ${part} message`).toEqual([]);
        expect(root.querySelector("input")?.hasAttribute("aria-describedby"), part).toBe(false);
      };
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      nothing("error");
      update({ error: undefined, success: true });
      expect(root.hasAttribute("data-success"), "data-success").toBe(true);
      nothing("success");
    },
  },
  {
    ...holds,
    id: "Input.wrapper-described-by.omitted",
    says: "a description or an error that inputWrapperOrder leaves out is not in the input's aria-describedby",
    fixture: wrapper({
      description: "Helps",
      error: "Wrong",
      inputWrapperOrder: ["input", "error"],
    }),
    assert: ({ root, at, update }) => {
      const describedBy = () => root.querySelector("input")?.getAttribute("aria-describedby");
      expect(describedBy(), "no description").toBe(at({ part: "error" }).id);
      update({ inputWrapperOrder: ["description", "input"] });
      expect(describedBy(), "no error").toBe(at({ part: "description" }).id);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-order.default",
    says: "with no inputWrapperOrder the label, the description, the input and the error render in that order",
    fixture: wrapper({ label: "Mail", description: "Helps", error: "Wrong" }),
    assert: ({ root, at }) => {
      expect([...root.children], "the order").toEqual([
        at({ part: "label" }),
        at({ part: "description" }),
        at({ of: "Input", part: "root" }),
        at({ part: "error" }),
      ]);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-variant.members",
    says: "the wrapper's variant and size reach its label, description, error and success as data-variant and data-size",
    fixture: wrapper({
      label: "Mail",
      description: "Helps",
      error: "Wrong",
      variant: "spec",
      size: "lg",
    }),
    assert: ({ at, update }) => {
      const marks = (part: string) =>
        ["data-variant", "data-size"].map((name) => at({ part }).getAttribute(name));
      for (const part of ["label", "description", "error"]) {
        expect(marks(part), part).toEqual(["spec", "lg"]);
      }
      update({ error: undefined, success: "Fine" });
      expect(marks("success"), "success").toEqual(["spec", "lg"]);
    },
  },
  {
    ...holds,
    id: "Input.wrapper-children.input",
    says: "the wrapper renders its children in the input's place",
    fixture: wrapper({ label: "Mail" }),
    assert: ({ root, at }) => {
      expect(at({ of: "Input", part: "root" }).parentElement, "the child's parent").toBe(root);
    },
  },
];

const labelSuite = memberSuite({
  component: "InputLabel",
  id: (area) => `Input.label-${area}`,
  reference: {
    props: [],
    parts: ["root", "required"],
    variables: ["--input-label-size"],
    exports: [],
  },
  fixture: (props) => unbuilt("InputLabel", { required: true, ...props }, "Mail"),
  statuses: fieldStatuses,
});

const pressed = (root: HTMLElement, detail: number) => {
  const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true, detail });
  root.dispatchEvent(press);
  return press.defaultPrevented;
};

let presses = 0;

const labelEntries: readonly MemberEntry[] = [
  {
    ...holds,
    id: "Input.label-required.asterisk",
    says: "required renders an asterisk hidden from assistive technology after the children, and sets data-required",
    fixture: unbuilt("InputLabel", { required: true }, "Mail"),
    assert: ({ root, at, all, update }) => {
      expect(root.hasAttribute("data-required"), "data-required").toBe(true);
      expect(at({ part: "required" }).textContent, "the asterisk").toBe("*");
      expect(at({ part: "required" }).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(root.lastElementChild, "after the children").toBe(at({ part: "required" }));
      update({ required: false });
      expect(root.hasAttribute("data-required"), "no data-required").toBe(false);
      expect(all({ part: "required" }), "no asterisk").toEqual([]);
      expect(root.textContent, "the children").toBe("Mail");
    },
  },
  {
    ...holds,
    id: "Input.label-element.for",
    says: "the root is a label with the for it is given",
    fixture: fixture("InputLabel", { for: "target" }, "Mail"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("label");
      expect(root.getAttribute("for"), "for").toBe("target");
    },
  },
  {
    ...holds,
    id: "Input.label-element.div",
    says: 'component="div" makes the root a div, which takes no for',
    fixture: unbuilt("InputLabel", { component: "div", for: "target" }, "Mail"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("div");
      expect(root.hasAttribute("for"), "no for on a div").toBe(false);
    },
  },
  {
    ...holds,
    id: "Input.label-events.double-press",
    says: "a second press of the mouse on the label selects no text, one press keeps its default, and onMouseDown is called for both",
    fixture: unbuilt("InputLabel", { onMouseDown: () => (presses += 1) }, "Mail"),
    assert: ({ root }) => {
      presses = 0;
      expect(pressed(root, 1), "one press").toBe(false);
      expect(pressed(root, 2), "a second press").toBe(true);
      expect(presses, "onMouseDown calls").toBe(2);
    },
  },
  {
    ...holds,
    id: "Input.label-size.variable",
    says: "size sets --input-label-size on the root, a step to the scale's font size and a length as it is",
    fixture: unbuilt("InputLabel", { size: "20px" }, "Mail"),
    assert: ({ root, update }) => {
      expect(computed(root, "font-size"), "a length").toBe("20px");
      update({ size: "xs" });
      const small = Number.parseFloat(computed(root, "font-size"));
      update({ size: "xl" });
      expect(Number.parseFloat(computed(root, "font-size")), "a larger step").toBeGreaterThan(
        small,
      );
    },
  },
];

const messages = [
  ["description", "InputDescription", "--input-description-size"],
  ["error", "InputError", "--input-error-size"],
  ["success", "InputSuccess", "--input-success-size"],
] as const satisfies readonly (readonly [string, string, `--${string}`])[];

const messageEntries = messages.flatMap(([area, component, variable]): readonly MemberEntry[] => [
  ...memberSuite({
    component,
    id: (name) => `Input.${area}-${name}`,
    reference: {
      props: [],
      parts: ["root"],
      variables: [variable],
      exports: [],
      polymorphic: false,
    } as const satisfies Reference,
    fixture: (props) => unbuilt(component, props, "Text"),
    statuses: fieldStatuses,
  }),
  {
    ...holds,
    id: `Input.${area}-size.variable`,
    says: `size sets ${variable} on the root, 2px under the length or the step's font size, and with no size the root is 2px under the sm step`,
    fixture: unbuilt(component, { size: "20px" }, "Text"),
    assert: ({ root, update }) => {
      expect(computed(root, "font-size"), "a length").toBe("18px");
      update({ size: "sm" });
      const small = computed(root, "font-size");
      update({ size: undefined });
      expect(computed(root, "font-size"), "with no size").toBe(small);
    },
  },
  {
    ...holds,
    id: `Input.${area}-children.text`,
    says: `${component} renders a paragraph around its children`,
    fixture: fixture(component, {}, "Text"),
    assert: ({ root }) => {
      expect(root.localName, "the element").toBe("p");
      expect(root.textContent, "children").toBe("Text");
    },
  },
]);

const errorLive: MemberEntry = {
  ...holds,
  id: "Input.error-live.region",
  says: "the error is a polite live region read as a whole, and an aria-live the consumer gives wins",
  fixture: fixture("InputError", {}, "Wrong"),
  assert: ({ root, update }) => {
    expect(root.getAttribute("aria-live"), "aria-live").toBe("polite");
    expect(root.getAttribute("aria-atomic"), "aria-atomic").toBe("true");
    update({ "aria-live": "assertive" });
    expect(root.getAttribute("aria-live"), "the consumer's").toBe("assertive");
  },
  decision: "Q102",
};

const placeholderEntries: readonly MemberEntry[] = [
  ...memberSuite({
    component: "InputPlaceholder",
    id: (area) => `Input.placeholder-${area}`,
    reference: { props: [], parts: ["root"], variables: [], exports: [], polymorphic: false },
    fixture: (props) => unbuilt("InputPlaceholder", { error: true, ...props }, "Pick one"),
    statuses: fieldStatuses,
  }),
  {
    ...holds,
    id: "Input.placeholder-error.data",
    says: "the root is a span around the children, with data-error when error is true",
    fixture: fixture("InputPlaceholder", { error: true }, "Pick one"),
    assert: ({ root, update }) => {
      expect(root.localName, "the element").toBe("span");
      expect(root.textContent, "children").toBe("Pick one");
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      update({ error: false });
      expect(root.hasAttribute("data-error"), "error={false}").toBe(false);
    },
  },
];

const clearButtonEntries: readonly MemberEntry[] = [
  ...memberSuite({
    component: "InputClearButton",
    id: (area) => `Input.clear-button-${area}`,
    reference: { props: [], parts: ["root"], variables: [], exports: [], polymorphic: false },
    fixture: (props) => unbuilt("InputClearButton", { "aria-label": "Clear", ...props }),
    statuses: fieldStatuses,
  }),
  {
    ...holds,
    id: "Input.clear-button.input-size",
    says: "in an Input's section a button with no size takes the Input's, and one with a size keeps it",
    fixture: unbuilt("Input", { "aria-label": "Search", size: "lg" }),
    assert: ({ exports, at, update }) => {
      const clearButton = exports["InputClearButton"] as (props: Props) => unknown;
      const button = (props: Props) => () => clearButton({ "aria-label": "Clear", ...props });
      const size = () => at({ of: "InputClearButton", part: "root" }).getAttribute("data-size");
      update({ rightSection: button({}) });
      expect(size(), "with no size").toBe("lg");
      update({ rightSection: button({ size: "xs" }) });
      expect(size(), "with a size").toBe("xs");
    },
  },
  {
    ...holds,
    id: "Input.clear-button.pointer",
    says: "the button takes the pointer itself, with or without its look, so that it works in a section that lets the pointer through",
    fixture: unbuilt("InputClearButton", { "aria-label": "Clear" }),
    assert: ({ root, update }) => {
      expect(computed(root, "pointer-events"), "pointer-events").toBe("all");
      update({ unstyled: true });
      expect(computed(root, "pointer-events"), "unstyled").toBe("all");
    },
  },
];

export const inputMemberEntries: readonly MemberEntry[] = [
  ...wrapperSuite,
  ...wrapperEntries,
  ...labelSuite,
  ...labelEntries,
  ...messageEntries,
  errorLive,
  ...placeholderEntries,
  ...clearButtonEntries,
];
