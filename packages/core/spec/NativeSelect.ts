import { expect } from "vite-plus/test";
import { computed, elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { fieldEntries } from "#/spec/input-members.ts";

const reference = {
  props: [
    "data",
    "value",
    "defaultValue",
    "multiple",
    "size",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
    "rightSection",
  ],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = { about: "shared attributes", status: "holds" } as const;

const cities = ["Tokyo", "Osaka", "Kyoto"];

const field = (props: Props = {}) =>
  unbuilt("NativeSelect", { "aria-label": "City", data: cities, ...props });

const themedField = (components: Props, props: Props = {}) => ({
  ...field({ label: "City", ...props }),
  provider: { unbuilt: { theme: { components } } },
});

const selectIn = (root: Element) => root.querySelector("select") as HTMLSelectElement;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const chosenIn = (root: Element) =>
  [...selectIn(root).selectedOptions].map((option) => option.value);

const optionsIn = (root: Element) =>
  [...root.querySelectorAll("option")].map(({ value, text, disabled }) => [value, text, disabled]);

const plain = (...values: readonly string[]) => values.map((value) => [value, value, false]);

const chevronIn = (root: Element) =>
  root.querySelector('[data-position="right"] > svg') as SVGElement;

async function choose(root: Element, ...values: readonly string[]) {
  const select = selectIn(root);
  for (const option of select.options) option.selected = values.includes(option.value);
  select.dispatchEvent(new Event("input", { bubbles: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await settled();
}

const optionElements =
  (...values: readonly string[]) =>
  () =>
    values.map((value) => new Option(value.toUpperCase(), value));

const describedBy = (root: Element) => selectIn(root).getAttribute("aria-describedby");

const wiringEntries: readonly Entry[] = [
  {
    about: "prop error",
    status: "holds",
    id: "NativeSelect.messages.error-and-description",
    says: "description and error are shown together, and the error comes first in the select's aria-describedby",
    fixture: field({ description: "Helps", error: "Wrong" }),
    assert: ({ root, at }) => {
      expect([at({ part: "description" }).textContent, at({ part: "error" }).textContent]).toEqual([
        "Helps",
        "Wrong",
      ]);
      expect(describedBy(root), "described by").toBe(
        `${at({ part: "error" }).id} ${at({ part: "description" }).id}`,
      );
    },
    decision: "Q177",
  },
  {
    about: "prop label",
    status: "holds",
    id: "NativeSelect.label.element",
    says: "a label names the select by its for, and by aria-labelledby with labelElement div",
    fixture: field({ id: "city", label: "City" }),
    assert: ({ root, at, update }) => {
      const label = () => at({ part: "label" });
      expect([label().localName, label().getAttribute("for"), label().id]).toEqual([
        "label",
        "city",
        "city-label",
      ]);
      expect(selectIn(root).id, "the select").toBe("city");
      update({ labelElement: "div" });
      expect([label().localName, label().getAttribute("for")], "a div").toEqual(["div", null]);
      expect(selectIn(root).getAttribute("aria-labelledby"), "labelled by").toBe("city-label");
    },
  },
  {
    about: "prop required",
    status: "holds",
    id: "NativeSelect.asterisk.required",
    says: "withAsterisk decides the asterisk when given and else required does, and the select is required natively, or by aria-required with an asterisk alone",
    fixture: field({ label: "City", required: true }),
    assert: ({ root, all, update }) => {
      const marks = () => [
        all({ part: "required" }).length,
        selectIn(root).required,
        selectIn(root).getAttribute("aria-required"),
      ];
      expect(marks(), "required").toEqual([1, true, null]);
      update({ withAsterisk: false });
      expect(marks(), "with no asterisk").toEqual([0, true, null]);
      update({ required: false, withAsterisk: true });
      expect(marks(), "an asterisk alone").toEqual([1, false, "true"]);
    },
  },
  {
    about: "prop inputWrapperOrder",
    status: "holds",
    id: "NativeSelect.order.given",
    says: "inputWrapperOrder orders the label, the description, the select and the error",
    fixture: field({
      label: "City",
      description: "Helps",
      error: "Wrong",
      inputWrapperOrder: ["error", "input", "label", "description"],
    }),
    assert: ({ root, at }) => {
      expect([...root.children], "the order").toEqual(
        ["error", "wrapper", "label", "description"].map((part) => at({ part })),
      );
    },
  },
  {
    about: "prop success",
    status: "holds",
    id: "NativeSelect.success.in-the-order",
    says: "the success message takes the error's place in inputWrapperOrder and describes the select, and an order with no error leaves both out",
    fixture: field({ label: "City", success: "Fine" }),
    assert: ({ root, all, at, update }) => {
      const success = () => at({ part: "success" });
      expect([root.lastElementChild, describedBy(root)]).toEqual([success(), success().id]);
      update({ inputWrapperOrder: ["error", "label", "input"] });
      expect(root.firstElementChild, "in the error's place").toBe(success());
      update({ inputWrapperOrder: ["label", "input"] });
      expect([all({ part: "success" }), describedBy(root)], "no place").toEqual([[], null]);
    },
  },
  {
    about: "variable --input-height",
    status: "holds",
    id: "NativeSelect.variables.where-set",
    says: "an --input-height given on the wrapper part sizes the select, and one on the root is declared again by the wrapper",
    fixture: field({ styles: { wrapper: { "--input-height": "60px" } } }),
    assert: ({ root, update }) => {
      expect(computed(selectIn(root), "height"), "on the wrapper").toBe("60px");
      update({ styles: undefined, style: { "--input-height": "60px" } });
      expect(computed(selectIn(root), "height"), "on the root").not.toBe("60px");
    },
  },
  {
    ...holds,
    id: "NativeSelect.described-by.order",
    says: "aria-describedby lists the error and then the description, and the success in the error's place when there is no error",
    fixture: field({ id: "city", description: "Helps", error: "Wrong", success: "Fine" }),
    assert: ({ root, all, update }) => {
      expect(describedBy(root), "with an error").toBe("city-error city-description");
      expect(all({ part: "success" }), "no success beside an error").toEqual([]);
      update({ error: undefined });
      expect(describedBy(root), "with none").toBe("city-success city-description");
    },
  },
  {
    about: "prop error",
    status: "holds",
    id: "NativeSelect.error.boolean",
    says: "error={true} shows no message, and sets aria-invalid on the select and data-error on the root",
    fixture: field({ error: true }),
    assert: ({ root, all }) => {
      expect(all({ part: "error" }), "no message").toEqual([]);
      expect(selectIn(root).getAttribute("aria-invalid"), "aria-invalid").toBe("true");
      expect(root.hasAttribute("data-error"), "data-error").toBe(true);
    },
  },
  {
    ...holds,
    id: "NativeSelect.root.data-attributes",
    says: "mod and the attributes of the root land on the root and not on the select",
    fixture: field({ mod: { foo: true }, attributes: { root: { "data-x": "1" } } }),
    assert: ({ root }) => {
      const marks = (element: Element) =>
        ["data-foo", "data-x", "data-size"].map((name) => element.getAttribute(name));
      expect(marks(root), "the root").toEqual(["", "1", "sm"]);
      expect(marks(selectIn(root)), "the select").toEqual([null, null, null]);
    },
  },
  {
    ...holds,
    id: "NativeSelect.root.class-and-others",
    says: "the class goes to the root, and every other attribute to the select",
    fixture: field({ class: "given", name: "city", autocomplete: "address-level2" }),
    assert: ({ root }) => {
      const marks = (element: Element) => [
        element.classList.contains("given"),
        element.getAttribute("name"),
        element.getAttribute("autocomplete"),
      ];
      expect(marks(root), "the root").toEqual([true, null, null]);
      expect(marks(selectIn(root)), "the select").toEqual([false, "city", "address-level2"]);
    },
  },
  {
    ...holds,
    id: "NativeSelect.aria.consumer",
    says: "an aria-labelledby, aria-describedby or aria-invalid the consumer gives is kept on the select, with or without withAria, and undefined gives the component's own back",
    fixture: field({
      id: "city",
      "aria-labelledby": "heading",
      "aria-describedby": "hint",
      "aria-invalid": "true",
    }),
    assert: ({ root, update }) => {
      const marks = () =>
        ["aria-labelledby", "aria-describedby", "aria-invalid"].map((name) =>
          selectIn(root).getAttribute(name),
        );
      expect(marks(), "given").toEqual(["heading", "hint", "true"]);
      update({ withAria: false, error: "Wrong" });
      expect(marks(), "without withAria").toEqual(["heading", "hint", "true"]);
      update({
        withAria: true,
        "aria-labelledby": undefined,
        "aria-describedby": undefined,
        "aria-invalid": undefined,
      });
      expect(marks(), "the component's own").toEqual([null, "city-error", "true"]);
    },
  },
  {
    ...holds,
    id: "NativeSelect.aria.input-attributes",
    says: "an aria attribute among the attributes of the input part is kept, and the component's own fills the one left out",
    fixture: field({
      id: "city",
      description: "Helps",
      error: "Wrong",
      attributes: { input: { "aria-describedby": "hint" } },
    }),
    assert: ({ root, update }) => {
      expect(describedBy(root), "given").toBe("hint");
      expect(selectIn(root).getAttribute("aria-invalid"), "left out").toBe("true");
      update({ attributes: { input: {} } });
      expect(describedBy(root), "the component's own").toBe("city-error city-description");
    },
  },
];

const themeEntries: readonly Entry[] = [
  {
    ...holds,
    id: "NativeSelect.parts.over-input-base",
    says: "each part carries InputBase's stable class before NativeSelect's, and the control is a select",
    fixture: field({ label: "City", class: "given" }),
    assert: ({ root, at }) => {
      expect([...root.classList].slice(-3), "the root").toEqual([
        "osechi-InputBase-root",
        "osechi-NativeSelect-root",
        "given",
      ]);
      for (const part of ["label", "wrapper", "input", "section"]) {
        const names = [...at({ part }).classList];
        const [base, own] = ["InputBase", "NativeSelect"].map((name) =>
          names.indexOf(`osechi-${name}-${part}`),
        );
        expect(base, `InputBase's ${part}`).toBeGreaterThan(-1);
        expect(own, `NativeSelect's ${part}`).toBeGreaterThan(Number(base));
      }
      expect(at({ part: "input" }), "the control").toBe(selectIn(root));
    },
    decision: "Q98",
  },
  {
    ...holds,
    id: "NativeSelect.theme.input-base-defaults",
    says: "a theme's defaultProps for InputBase reach a NativeSelect, but for the size and the right section's pointer events, which NativeSelect sets itself",
    fixture: themedField({
      InputBase: {
        defaultProps: {
          size: "lg",
          variant: "filled",
          labelElement: "div",
          rightSectionPointerEvents: "all",
        },
      },
    }),
    assert: ({ root, at }) => {
      expect(root.getAttribute("data-size"), "size").toBe("sm");
      expect(computed(at({ part: "section" }), "pointer-events"), "pointer events").toBe("none");
      expect(selectIn(root).getAttribute("data-variant"), "variant").toBe("filled");
      expect(at({ part: "label" }).localName, "labelElement").toBe("div");
    },
  },
  {
    ...holds,
    id: "NativeSelect.theme.family-over-input-base",
    says: "a theme's defaultProps for InputWrapper and Input win over the ones for InputBase",
    fixture: themedField({
      InputBase: { defaultProps: { size: "xs", variant: "filled", withAsterisk: false } },
      InputWrapper: { defaultProps: { withAsterisk: true } },
      Input: { defaultProps: { size: "lg" } },
    }),
    assert: ({ root, all }) => {
      expect(root.getAttribute("data-size"), "Input's size").toBe("lg");
      expect(all({ part: "required" }).length, "InputWrapper's asterisk").toBe(1);
      expect(selectIn(root).getAttribute("data-variant"), "InputBase's variant").toBe("filled");
    },
  },
  {
    ...holds,
    id: "NativeSelect.theme.input-base-element",
    says: "a component or a renderRoot that a theme gives Input or InputBase leaves the control a native select with its options and wiring",
    fixture: themedField(
      {
        Input: { defaultProps: { component: "textarea" } },
        InputBase: {
          defaultProps: { component: "textarea", renderRoot: elementRoot("button") },
        },
      },
      { required: true },
    ),
    assert: ({ root, at }) => {
      expect(at({ part: "input" }).localName, "the element").toBe("select");
      expect(selectIn(root).required, "required").toBe(true);
      expect(at({ part: "label" }).getAttribute("for"), "the label").toBe(selectIn(root).id);
      expect(optionsIn(root), "the options").toEqual(plain(...cities));
    },
  },
  {
    about: "prop size",
    status: "holds",
    id: "NativeSelect.defaults.own",
    says: "the size is sm and the right section lets the pointer through, until they are given",
    fixture: field(),
    assert: ({ root, at, update }) => {
      const marks = () => [
        root.getAttribute("data-size"),
        computed(at({ part: "section" }), "pointer-events"),
      ];
      expect(marks(), "unset").toEqual(["sm", "none"]);
      update({ size: "lg", rightSectionPointerEvents: "all" });
      expect(marks(), "given").toEqual(["lg", "all"]);
    },
  },
];

const dataEntries: readonly Entry[] = [
  {
    ...holds,
    id: "NativeSelect.element.native",
    says: "the control is the browser's own select: a form sends the chosen option under the select's name, and inputSize is its size attribute",
    fixture: field({ name: "city", inputSize: "4" }),
    assert: async ({ root }) => {
      const form = document.createElement("form");
      root.replaceWith(form);
      form.append(root);
      expect(selectIn(root), "the element").toBeInstanceOf(HTMLSelectElement);
      expect(selectIn(root).size, "inputSize").toBe(4);
      await choose(root, "Osaka");
      expect([...new FormData(form)], "what the form sends").toEqual([["city", "Osaka"]]);
      form.replaceWith(root);
    },
    decision: "Q499",
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.strings",
    says: "each string of data is an option, in order, with the string as value and text",
    fixture: fixture("NativeSelect", { "aria-label": "City", data: cities }),
    assert: ({ root }) => {
      expect(optionsIn(root), "the options").toEqual(plain(...cities));
    },
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.items",
    says: "each { value, label, disabled } of data is an option with that value and text, disabled when it says so",
    fixture: fixture("NativeSelect", {
      "aria-label": "City",
      data: [
        { value: "tyo", label: "Tokyo" },
        { value: "osa", label: "Osaka", disabled: true },
      ],
    }),
    assert: ({ root }) => {
      expect(optionsIn(root), "the options").toEqual([
        ["tyo", "Tokyo", false],
        ["osa", "Osaka", true],
      ]);
    },
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.value-alone",
    says: "an item with a value and no label shows the value, and keeps its disabled",
    fixture: field({ data: [{ group: "Kansai", items: [{ value: "Osaka", disabled: true }] }] }),
    assert: ({ root }) => {
      expect(optionsIn(root), "the option").toEqual([["Osaka", "Osaka", true]]);
    },
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.groups",
    says: "a group of data is an optgroup with its label around its own options, among the other entries in order",
    fixture: fixture("NativeSelect", {
      "aria-label": "City",
      data: ["Tokyo", { group: "Kansai", items: ["Osaka", { value: "kyo", label: "Kyoto" }] }],
    }),
    assert: ({ root }) => {
      const [first, second] = selectIn(root).children;
      expect([first?.localName, second?.localName], "in order").toEqual(["option", "optgroup"]);
      expect(second?.getAttribute("label"), "the group's label").toBe("Kansai");
      expect(optionsIn(second as Element), "the group's options").toEqual([
        ["Osaka", "Osaka", false],
        ["kyo", "Kyoto", false],
      ]);
    },
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.primitives",
    says: "a number, a bigint and a boolean of data are options whose value and text are their string",
    fixture: field({ data: [0, 7n, false] }),
    assert: ({ root }) => {
      expect(optionsIn(root), "the options").toEqual(plain("0", "7", "false"));
    },
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.none",
    says: "with data unset, null or empty the select has no option",
    fixture: field({ data: undefined }),
    assert: ({ root, update }) => {
      expect(optionsIn(root), "unset").toEqual([]);
      update({ data: null });
      expect(optionsIn(root), "null").toEqual([]);
      update({ data: ["Tokyo"] });
      expect(optionsIn(root), "given").toEqual(plain("Tokyo"));
      update({ data: [] });
      expect(optionsIn(root), "empty").toEqual([]);
    },
  },
  {
    about: "prop data",
    status: "holds",
    id: "NativeSelect.data.changes",
    says: "the options follow data, and the option a user chose stays chosen",
    fixture: field({ data: ["Tokyo", "Osaka"] }),
    assert: async ({ root, update }) => {
      await choose(root, "Osaka");
      update({ data: ["Tokyo", { value: "Osaka", label: "Osaka city" }, "Kyoto"] });
      await settled();
      expect(optionsIn(root), "the options").toEqual([
        ["Tokyo", "Tokyo", false],
        ["Osaka", "Osaka city", false],
        ["Kyoto", "Kyoto", false],
      ]);
      expect(chosenIn(root), "the choice").toEqual(["Osaka"]);
    },
  },
  {
    ...holds,
    id: "NativeSelect.children.over-data",
    says: "options given as children replace the ones of data, and children that render nothing leave them",
    fixture: field(),
    assert: ({ root, update }) => {
      update({ children: optionElements("nara", "kobe") });
      expect(optionsIn(root), "the children").toEqual([
        ["nara", "NARA", false],
        ["kobe", "KOBE", false],
      ]);
      update({ children: false });
      expect(optionsIn(root), "nothing").toEqual(plain(...cities));
    },
  },
];

const heard: string[] = [];

const valueEntries: readonly Entry[] = [
  {
    about: "prop value",
    status: "holds",
    id: "NativeSelect.value.uncontrolled",
    says: "with no value the first option is chosen, and then the one the user chooses",
    fixture: field(),
    assert: async ({ root }) => {
      expect(chosenIn(root), "at first").toEqual(["Tokyo"]);
      await choose(root, "Osaka");
      expect(chosenIn(root), "the user's").toEqual(["Osaka"]);
    },
  },
  {
    about: "prop value",
    status: "holds",
    id: "NativeSelect.value.held",
    says: "onChange hears a choice, and the select shows the value the app gives, before and after it follows the choice",
    fixture: field({
      value: "Osaka",
      onChange: (event: Event) => heard.push((event.currentTarget as HTMLSelectElement).value),
    }),
    assert: async ({ root, update }) => {
      heard.length = 0;
      await settled();
      expect(chosenIn(root), "the app's").toEqual(["Osaka"]);
      await choose(root, "Kyoto");
      expect(heard, "onChange").toEqual(["Kyoto"]);
      expect(chosenIn(root), "a choice the app did not follow").toEqual(["Osaka"]);
      update({ value: "Kyoto" });
      await settled();
      expect(chosenIn(root), "followed").toEqual(["Kyoto"]);
    },
  },
  {
    about: "prop value",
    status: "holds",
    id: "NativeSelect.value.data-changes",
    says: "a value whose option comes later, or moves, is shown once data has it",
    fixture: field({ data: [], value: "Osaka" }),
    assert: async ({ root, update }) => {
      update({ data: cities });
      await settled();
      expect(chosenIn(root), "data that arrives").toEqual(["Osaka"]);
      update({ data: ["Osaka", "Tokyo"] });
      await settled();
      expect(chosenIn(root), "another order").toEqual(["Osaka"]);
      update({ children: optionElements("Nara", "Osaka") });
      await settled();
      expect(chosenIn(root), "children that arrive").toEqual(["Osaka"]);
    },
  },
  {
    about: "prop value",
    status: "holds",
    id: "NativeSelect.value.unmatched",
    says: "a value that no option has shows the first option that is not disabled",
    fixture: field({
      data: [{ value: "Tokyo", label: "Tokyo", disabled: true }, "Osaka"],
      value: "Nara",
    }),
    assert: async ({ root, update }) => {
      await settled();
      expect(chosenIn(root), "data").toEqual(["Osaka"]);
      update({ children: optionElements("Kobe", "Himeji") });
      await settled();
      expect(chosenIn(root), "children").toEqual(["Kobe"]);
    },
  },
  {
    about: "prop value",
    status: "holds",
    id: "NativeSelect.value.children",
    says: "a value and a defaultValue choose among options given as children",
    fixture: field({ children: optionElements("Nara", "Kobe"), value: "Kobe" }),
    assert: async ({ root, beside }) => {
      await settled();
      expect(chosenIn(root), "value").toEqual(["Kobe"]);
      beside(
        field({
          children: optionElements("Nara", "Kobe"),
          defaultValue: "Kobe",
          "data-beside": "",
        }),
      );
      await settled();
      const other = document.querySelector<HTMLSelectElement>("select[data-beside]");
      expect(other?.value, "defaultValue").toBe("Kobe");
    },
  },
  {
    about: "prop multiple",
    status: "holds",
    id: "NativeSelect.value.multiple",
    says: "with multiple every option of the value's list is chosen and no other, also after a choice the app did not follow",
    fixture: field({ multiple: true, value: ["Tokyo", "Kyoto"] }),
    assert: async ({ root, update }) => {
      await settled();
      expect(chosenIn(root), "the list").toEqual(["Tokyo", "Kyoto"]);
      await choose(root, "Osaka");
      expect(chosenIn(root), "not followed").toEqual(["Tokyo", "Kyoto"]);
      update({ value: ["Osaka"] });
      await settled();
      expect(chosenIn(root), "another list").toEqual(["Osaka"]);
      update({ value: [] });
      await settled();
      expect(chosenIn(root), "an empty list").toEqual([]);
    },
  },
  {
    about: "prop defaultValue",
    status: "holds",
    id: "NativeSelect.value.default",
    says: "defaultValue is chosen first, the user's choice stays through a change of a prop, and a reset of the form brings the default back",
    fixture: field({ defaultValue: "Osaka" }),
    assert: async ({ root, update }) => {
      const form = document.createElement("form");
      root.replaceWith(form);
      form.append(root);
      await settled();
      expect(chosenIn(root), "the default").toEqual(["Osaka"]);
      await choose(root, "Kyoto");
      update({ size: "lg", defaultValue: "Tokyo" });
      await settled();
      expect(chosenIn(root), "the user's").toEqual(["Kyoto"]);
      form.reset();
      expect(chosenIn(root), "after a reset").toEqual(["Osaka"]);
      form.replaceWith(root);
    },
  },
  {
    about: "prop defaultValue",
    status: "holds",
    id: "NativeSelect.value.default-unmatched",
    says: "a defaultValue that no option has chooses the first option that is not disabled, also in a list of several rows",
    fixture: field({
      data: [{ value: "Tokyo", label: "Tokyo", disabled: true }, "Osaka"],
      defaultValue: "Nara",
      inputSize: "4",
    }),
    assert: async ({ root }) => {
      await settled();
      expect(chosenIn(root)).toEqual(["Osaka"]);
    },
  },
];

const chevronEntries: readonly Entry[] = [
  {
    about: "prop rightSection",
    status: "holds",
    id: "NativeSelect.chevron.default",
    says: "with no rightSection, or one that renders nothing, the right section holds a chevron hidden from assistive technology, which grows with size and has no class of the look with unstyled",
    fixture: field(),
    assert: ({ root, update }) => {
      const width = () => chevronIn(root).getBoundingClientRect().width;
      expect(chevronIn(root).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      const widths = ["xs", "sm", "md", "lg", "xl"].map((size) => {
        update({ size });
        return width();
      });
      expect(widths, "with size").toEqual([...new Set(widths)].toSorted((a, b) => a - b));
      for (const rightSection of [null, false, ""]) {
        update({ rightSection });
        expect(chevronIn(root), `rightSection ${JSON.stringify(rightSection)}`).not.toBeNull();
      }
      update({ unstyled: true });
      expect(chevronIn(root).hasAttribute("class"), "unstyled").toBe(false);
    },
  },
  {
    about: "prop rightSection",
    status: "holds",
    id: "NativeSelect.chevron.disabled",
    says: "the chevron fades as much as the select it belongs to when the select is disabled, and an error leaves it as it is",
    fixture: field(),
    assert: ({ root, update }) => {
      const look = () => ["stroke", "opacity"].map((name) => computed(chevronIn(root), name));
      const [colour] = look();
      update({ error: "Wrong" });
      expect(look(), "with an error").toEqual([colour, "1"]);
      update({ disabled: true });
      expect(look(), "disabled").toEqual([colour, computed(selectIn(root), "opacity")]);
      expect(computed(selectIn(root), "opacity"), "the select's").not.toBe("1");
    },
  },
  {
    about: "prop rightSection",
    status: "holds",
    id: "NativeSelect.chevron.replaced",
    says: "a rightSection or a loader at the right takes the chevron's place, and an Input.ClearButton given as rightSection takes the field's size",
    fixture: field({ size: "lg" }),
    assert: ({ root, exports, all, at, update }) => {
      const clearButton = exports["InputClearButton"] as (props: Props) => unknown;
      update({ rightSection: () => clearButton({ "aria-label": "Clear" }) });
      expect(chevronIn(root), "a rightSection").toBeNull();
      expect(
        at({ of: "InputClearButton", part: "root" }).getAttribute("data-size"),
        "the clear button's size",
      ).toBe("lg");
      update({ rightSection: undefined, loading: true });
      expect(chevronIn(root), "a loader").toBeNull();
      expect(all({ of: "Loader", part: "root" }).length, "the loader").toBe(1);
      expect(all({ part: "section" }).length, "one section").toBe(1);
    },
  },
  {
    ...holds,
    id: "NativeSelect.pointer.always",
    says: "the select shows a pointer cursor, whatever pointer it is given",
    fixture: field(),
    assert: ({ root, update }) => {
      expect(computed(selectIn(root), "cursor"), "unset").toBe("pointer");
      update({ pointer: false });
      expect(computed(selectIn(root), "cursor"), "pointer={false}").toBe("pointer");
    },
  },
];

export const nativeSelectSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...wiringEntries,
    ...themeEntries,
    ...dataEntries,
    ...valueEntries,
    ...chevronEntries,
    ...fieldEntries("NativeSelect", (area) => `NativeSelect.${area}`, "select"),
  ],
};
