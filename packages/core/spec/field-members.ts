import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, Props } from "#/spec/format.ts";
import {
  fieldPartProps,
  fieldStatuses,
  holds,
  successStylesApi,
  wrapperPartProps,
  isPickerInput,
  labelIdBesideFor,
  type PickerInputName,
} from "#/spec/input-members.ts";
import { type IdOf, type MemberEntry, memberSuite, named } from "#/spec/system-props.ts";

type Field =
  | "Autocomplete"
  | "Cascader"
  | "InputBase"
  | "JsonInput"
  | "MaskInput"
  | "Mentions"
  | "MultiSelect"
  | "NativeSelect"
  | "NumberInput"
  | "PasswordInput"
  | "PhoneInput"
  | "Select"
  | "TagsInput"
  | "TextInput"
  | "Textarea"
  | "TimeInput"
  | PickerInputName;

type WrapperProp = "label" | "error" | "success" | "required" | "inputWrapperOrder";

type FieldEntry = MemberEntry<"every part" | "shared attributes" | `prop ${WrapperProp}`>;

const fieldParts = [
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

const boxed = (child: unknown) => {
  const box = document.createElement("div");
  box.setAttribute("data-container", "");
  box.append(...[child].flat().filter((node): node is Node => node instanceof Node));
  return box;
};

const focusEvents: string[] = [];

const popupNames = ["aria-haspopup", "aria-expanded"];

let fieldRoot: unknown;

const ariaNames = ["aria-labelledby", "aria-describedby", "aria-invalid"] as const;

const ariaOfItsOwn: Partial<Record<Field, readonly string[]>> = {
  Autocomplete: [...popupNames, "aria-autocomplete"],
  Cascader: popupNames,
  Mentions: ["aria-haspopup", "aria-autocomplete"],
  MultiSelect: popupNames,
  Select: popupNames,
  TagsInput: [...popupNames, "aria-autocomplete"],
};

const partsInTheBox: Partial<
  Record<Field | "TimePicker", readonly [control: string, ...others: string[]]>
> = {
  Mentions: ["field", "highlighter"],
  MultiSelect: ["inputField", "pillsList"],
  TagsInput: ["inputField", "pillsList"],
};

const controlIn = (component: Field | "TimePicker") => ({
  part: partsInTheBox[component]?.[0] ?? "input",
});

const isTheControl = (component: Field) => partsInTheBox[component] === undefined;

const baseOf = (component: Field) =>
  partsInTheBox[component]?.includes("pillsList") === true ? "PillsInput" : "InputBase";

function wrapperEntries(component: Field, id: IdOf): readonly FieldEntry[] {
  const field = (props: Props) => unbuilt(component, { "aria-label": "Mail", ...props });
  return [
    {
      id: id("messages.error-and-description"),
      says: "description and error are shown together, and aria-describedby names the error first",
      about: "prop error",
      fixture: field({ description: "Helps", error: "Wrong" }),
      assert: ({ at }) => {
        const [description, error] = [at({ part: "description" }), at({ part: "error" })];
        expect([description.textContent, error.textContent], "the messages").toEqual([
          "Helps",
          "Wrong",
        ]);
        expect(at(controlIn(component)).getAttribute("aria-describedby"), "aria-describedby").toBe(
          `${error.id} ${description.id}`,
        );
      },
      status: "holds",
      decision: "Q177",
    },
    {
      id: id("label.element"),
      says: "a label names the input by for, and labelElement div by aria-labelledby",
      about: "prop label",
      fixture: unbuilt(component, { id: "mail", label: "Mail" }),
      assert: ({ root, at, update }) => {
        expect(root.querySelector("label"), "the label").toBe(at({ part: "label" }));
        expect(at({ part: "label" }).getAttribute("for"), "for").toBe("mail");
        expect(at({ part: "label" }).id, "the label's id").toBe("mail-label");
        expect(at(controlIn(component)).id, "id").toBe("mail");
        update({ labelElement: "div" });
        expect(root.querySelector("label"), "no label element").toBeNull();
        expect(at({ part: "label" }).hasAttribute("for"), "no for").toBe(false);
        expect(labelIdBesideFor(at(controlIn(component))), "aria-labelledby").toBe("mail-label");
      },
      status: "holds",
    },
    {
      id: id("asterisk.required"),
      says: isPickerInput(component)
        ? "required marks the label and not the button, which takes no such attribute, and withAsterisk decides the asterisk when given"
        : "required marks the label and the input, and withAsterisk decides the asterisk when given",
      about: "prop required",
      fixture: unbuilt(component, { label: "Mail", required: true }),
      assert: ({ at, all, update }) => {
        const marks = () => [
          all({ part: "required" }).map((asterisk) => asterisk.textContent),
          at(controlIn(component)).hasAttribute("required"),
          at(controlIn(component)).getAttribute("aria-required"),
        ];
        const native = !isPickerInput(component);
        expect(marks(), "required").toEqual([["*"], native, null]);
        update({ withAsterisk: false });
        expect(marks(), "with no asterisk").toEqual([[], native, null]);
        update({ required: false, withAsterisk: true });
        expect(marks(), "an asterisk alone").toEqual([["*"], false, native ? "true" : null]);
      },
      status: "holds",
    },
    {
      id: id("order.given"),
      says: "inputWrapperOrder orders the label, the description, the input and the error",
      about: "prop inputWrapperOrder",
      fixture: field({
        label: "Mail",
        description: "Helps",
        error: "Wrong",
        inputWrapperOrder: ["error", "input", "label", "description"],
      }),
      assert: ({ root, at }) => {
        expect([...root.children], "the order").toEqual(
          ["error", "wrapper", "label", "description"].map((part) => at({ part })),
        );
      },
      status: "holds",
    },
    {
      id: id("success.in-the-order"),
      says: "the success message renders in the error's place and describes the input, and an order with no error leaves both out",
      about: "prop success",
      fixture: field({ success: "Saved", label: "Mail" }),
      assert: ({ root, at, all, update }) => {
        const describedBy = () => at(controlIn(component)).getAttribute("aria-describedby");
        expect(root.lastElementChild, "after the input").toBe(at({ part: "success" }));
        expect(describedBy(), "described by the success").toBe(at({ part: "success" }).id);
        update({ inputWrapperOrder: ["error", "label", "input"] });
        expect(root.firstElementChild, "in the error's place").toBe(at({ part: "success" }));
        update({ inputWrapperOrder: ["label", "input"] });
        expect(all({ part: "success" }), "with no place for the error").toEqual([]);
        expect(describedBy(), "not described").toBeNull();
      },
      status: "holds",
    },
    {
      id: id("error.boolean"),
      says: "error={true} shows no message, sets aria-invalid on the input and data-error on the root",
      about: "prop error",
      fixture: field({ error: true }),
      assert: ({ root, at, all }) => {
        expect(all({ part: "error" }), "no message").toEqual([]);
        expect(at(controlIn(component)).getAttribute("aria-invalid"), "aria-invalid").toBe("true");
        expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      },
      status: "holds",
    },
    {
      id: id("root.data-attributes"),
      says: "mod, the size and the data attributes given for the root land on the root, not on the input",
      about: "shared attributes",
      fixture: field({ mod: { foo: true }, attributes: { root: { "data-x": "1" } } }),
      assert: ({ root, at }) => {
        const marks = (element: HTMLElement) =>
          ["data-foo", "data-x", "data-size"].map((name) => element.getAttribute(name));
        expect(marks(root), "on the root").toEqual(["", "1", "sm"]);
        expect(marks(at(controlIn(component))), "on the input").toEqual([null, null, null]);
      },
      status: "holds",
    },
    {
      id: id("root.class-and-others"),
      says: "the class goes to the root, and every other attribute to the input",
      about: "shared attributes",
      fixture: field({ class: "given", title: "mail", autocomplete: "email" }),
      assert: ({ root, at }) => {
        const marks = (element: HTMLElement) => [
          element.classList.contains("given"),
          ...["title", "autocomplete", "aria-label"].map((name) => element.getAttribute(name)),
        ];
        expect(root.localName, "the root").toBe("div");
        expect(marks(root), "on the root").toEqual([true, null, null, null]);
        expect(marks(at(controlIn(component))), "on the input").toEqual([
          false,
          "mail",
          "email",
          "Mail",
        ]);
      },
      status: "holds",
      decision: "Q97",
    },
    {
      id: id("aria.consumer"),
      says: "an aria-labelledby, aria-describedby or aria-invalid a consumer gives is kept on the input, with or without withAria, and undefined gives the component's own back",
      about: "shared attributes",
      fixture: unbuilt(component, {
        id: "mail",
        "aria-labelledby": "heading",
        "aria-describedby": "hint",
        "aria-invalid": "true",
      }),
      assert: ({ at, update }) => {
        const read = () => ariaNames.map((name) => at(controlIn(component)).getAttribute(name));
        expect(read(), "given").toEqual(["heading", "hint", "true"]);
        update({ withAria: false, error: "Wrong" });
        expect(read(), "without withAria").toEqual(["heading", "hint", "true"]);
        update({
          withAria: true,
          description: "Helps",
          ...Object.fromEntries(ariaNames.map((name) => [name, undefined])),
        });
        expect(read(), "undefined").toEqual([null, "mail-error mail-description", "true"]);
      },
      status: "holds",
      decision: "Q501",
    },
  ];
}

const wrappedIn = (component: Field) =>
  isPickerInput(component) && component !== "PickerInputBase" ? "PickerInputBase" : "InputBase";

function overInputBase(component: Exclude<Field, "InputBase">, id: IdOf): FieldEntry {
  return {
    id: id("parts.over-input-base"),
    says: `each part carries InputBase's stable class before ${component}'s, and the root's class comes after both`,
    about: "shared attributes",
    fixture: unbuilt(component, { label: "Mail", leftSection: "L", class: "given" }),
    assert: ({ root, at }) => {
      const box = isTheControl(component) ? wrappedIn(component) : baseOf(component);
      const names = [`osechi-${box}-root`, `osechi-${component}-root`, "given"];
      expect(
        [...root.classList].filter((name) => names.includes(name)),
        "the root's classes",
      ).toEqual(names);
      expect([...root.classList].at(-1), "the last one").toBe("given");
      for (const part of ["label", "wrapper", "input", "section"]) {
        expect(
          [...at({ part }).classList].filter((name) =>
            [`osechi-InputBase-${part}`, `osechi-${component}-${part}`].includes(name),
          ),
          part,
        ).toEqual([`osechi-InputBase-${part}`, `osechi-${component}-${part}`]);
      }
    },
    status: "holds",
    decision: "Q98",
  };
}

export function fieldEntries(
  component: Field,
  id: IdOf,
  control = "input",
  otherParts: readonly string[] = [],
): readonly FieldEntry[] {
  const themed = (components: Partial<Record<ComponentName, object>>, props = {}) => ({
    ...unbuilt(component, { label: "Name", ...props }),
    provider: { unbuilt: { theme: { components } } },
  });
  const defaults = (defaultProps: object) => ({ defaultProps });
  const suite = memberSuite({
    component,
    id,
    control,
    reference: {
      props: [],
      parts: [...fieldParts, ...(partsInTheBox[component] ?? [])],
      variables: [],
      exports: [],
      polymorphic: false,
    },
    fixture: (props) =>
      unbuilt(component, {
        label: "Name",
        description: "Helps",
        error: "Wrong",
        required: true,
        leftSection: "L",
        bottomSection: "B",
        ...props,
      }),
    statuses: fieldStatuses,
  }).filter((entry) => entry.id !== id("statics.classes"));
  const entries: readonly FieldEntry[] = [
    ...wrapperEntries(component, id),
    ...(component === "InputBase" ? [] : [overInputBase(component, id)]),
    ...wrapperPartProps(id, (props) => unbuilt(component, { "aria-label": "Mail", ...props })),
    ...fieldPartProps(component, id),
    {
      ...holds,
      id: id("part-props.root-id"),
      says: "an id in wrapperProps names the input, as an id on Input.Wrapper does, and the root has none",
      fixture: unbuilt(component, { label: "Name", id: "own", wrapperProps: { id: "wrapped" } }),
      assert: ({ root, at }) => {
        expect(at(controlIn(component)).id, "the input").toBe("wrapped");
        expect(at({ part: "label" }).getAttribute("for"), "for").toBe("wrapped");
        expect(root.hasAttribute("id"), "the root").toBe(false);
      },
    },
    {
      ...successStylesApi((props) => unbuilt(component, { label: "Name", ...props })),
      id: id("success.styles-api"),
    },
    {
      ...holds,
      id: id("statics.classes"),
      says: `${component}.classes maps each part to its stable class, success among them`,
      fixture: unbuilt(component, { label: "Name" }),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports[component]), "classes"), "static classes").toEqual(
          Object.fromEntries(
            [...fieldParts, "success", ...otherParts].map((part) => [part, classOf({ part })]),
          ),
        );
      },
    },
    {
      ...holds,
      id: id("field.props"),
      says: "every prop of the Input reaches the Input it renders: the sections and their widths, the loader, disabled, pointer, radius, inputSize and the look of an error and a success",
      fixture: unbuilt(component, {
        label: "Name",
        leftSection: "L",
        leftSectionWidth: 50,
        leftSectionPointerEvents: "all",
        rightSection: "R",
        rightSectionWidth: 40,
        rightSectionPointerEvents: "auto",
        ...(isTheControl(component) ? { inputSize: "12" } : {}),
        radius: 3,
        pointer: true,
      }),
      assert: ({ root, at, all, update }) => {
        const input = at({ part: "input" });
        const [left, right] = all({ part: "section" });
        expect(
          [left, right].map((section) => [
            section?.textContent,
            section?.offsetWidth,
            section === undefined ? "" : computed(section, "pointer-events"),
          ]),
          "the sections",
        ).toEqual([
          ["L", 50, "all"],
          ["R", 40, "auto"],
        ]);
        if (isTheControl(component)) {
          expect(input.getAttribute("size"), "inputSize").toBe(
            isPickerInput(component) ? null : "12",
          );
        }
        expect(computed(input, "border-top-left-radius"), "radius").toBe("3px");
        expect(computed(input, "cursor"), "pointer").toBe(
          component === "Autocomplete" || component === "TagsInput" ? "text" : "pointer",
        );
        update({ loading: true, loadingPosition: "left", loaderProps: { "data-given": "given" } });
        const [loader] = all({ of: "Loader", part: "root" });
        expect(loader?.parentElement, "the loader").toBe(all({ part: "section" })[0]);
        expect(loader?.getAttribute("data-given"), "loaderProps").toBe("given");
        const isBusy = () => at(controlIn(component)).getAttribute("aria-busy");
        expect(isBusy(), "busy while loading").toBe("true");
        update({ loading: false });
        expect(isBusy(), "busy after loading").toBeNull();
        update({ disabled: true });
        expect(at(controlIn(component)).hasAttribute("disabled"), "disabled").toBe(true);
        update({ error: "Wrong" });
        expect(
          [root, input].map((each) => each.hasAttribute("data-error")),
          "error",
        ).toEqual([true, true]);
        update({ withErrorStyles: false });
        expect(
          [root, input].map((each) => each.hasAttribute("data-error")),
          "withErrorStyles={false} keeps the mark of the root alone",
        ).toEqual([true, false]);
        update({ error: undefined, success: "Fine" });
        expect(input.hasAttribute("data-success"), "success").toBe(true);
        update({ withSuccessStyles: false });
        expect(input.hasAttribute("data-success"), "no success look").toBe(false);
      },
    },
    {
      ...holds,
      id: id("variant.data-given"),
      says: "the root carries data-variant only for a variant it is given, and the input the default one with none",
      fixture: unbuilt(component, { label: "Name" }),
      assert: ({ root, at, update }) => {
        expect(root.hasAttribute("data-variant"), "none on the root").toBe(false);
        expect(at({ part: "input" }).getAttribute("data-variant"), "the input's").toBe("default");
        update({ variant: "filled" });
        for (const part of ["root", "label", "input"]) {
          expect(at({ part }).getAttribute("data-variant"), part).toBe("filled");
        }
      },
    },
    {
      ...holds,
      id: id("root.root-ref"),
      says: "rootRef receives the root of the field",
      fixture: unbuilt(component, {
        label: "Name",
        rootRef: (element: unknown) => (fieldRoot = element),
      }),
      assert: ({ root }) => {
        expect(fieldRoot, "the element rootRef receives").toBe(root);
      },
      decision: "Q97",
    },
    {
      ...holds,
      id: id("with-aria.off"),
      says: "withAria={false} writes no aria attribute of the field on the input, which keeps its id for the label, and stays disabled and required",
      fixture: unbuilt(component, {
        id: "name",
        label: "Name",
        description: "Helps",
        error: "Wrong",
        required: true,
        disabled: true,
        withAria: false,
      }),
      assert: ({ at }) => {
        const input = at(controlIn(component));
        expect(
          input.getAttributeNames().filter((name) => name.startsWith("aria-")),
          "aria attributes",
        ).toEqual(isPickerInput(component) ? popupNames : (ariaOfItsOwn[component] ?? []));
        expect(input.id, "id").toBe("name");
        expect(at({ part: "label" }).getAttribute("for"), "the label's for").toBe("name");
        expect(input.hasAttribute("disabled"), "disabled").toBe(true);
        expect(input.hasAttribute("required"), "required").toBe(!isPickerInput(component));
      },
    },
    {
      ...holds,
      id: id("sections.pointer-events-default"),
      says: "a section lets the pointer through to the input when its pointer events prop is not given",
      fixture: unbuilt(component, { label: "Name", leftSection: "L", rightSection: "R" }),
      assert: ({ all }) => {
        expect(
          all({ part: "section" }).map((section) => computed(section, "pointer-events")),
          "pointer-events",
        ).toEqual(["none", "none"]);
      },
    },
    {
      ...holds,
      id: id("direction.input"),
      says: "dir reaches the Input, whose sections and text turn with it, and not the root of the field",
      fixture: unbuilt(component, { label: "Name", leftSection: "L", size: "36px", dir: "rtl" }),
      assert: ({ root, at }) => {
        expect(root.hasAttribute("dir"), "dir on the root").toBe(false);
        expect(at({ part: "wrapper" }).getAttribute("dir"), "dir on the Input").toBe("rtl");
        const section = at({ part: "section" }).getBoundingClientRect();
        expect(section.right, "the left section at the start").toBeCloseTo(
          at({ part: "wrapper" }).getBoundingClientRect().right,
          1,
        );
        expect(computed(at({ part: "input" }), "padding-right"), "the space for it").toBe("36px");
      },
    },
    {
      ...holds,
      id: id("error.live"),
      says: "the error is a polite live region read as a whole",
      fixture: unbuilt(component, { label: "Name", error: "Wrong" }),
      assert: ({ at }) => {
        expect(at({ part: "error" }).getAttribute("aria-live"), "aria-live").toBe("polite");
        expect(at({ part: "error" }).getAttribute("aria-atomic"), "aria-atomic").toBe("true");
      },
      decision: "Q102",
    },
    {
      ...holds,
      id: id("container.input"),
      says: "inputContainer wraps the Input alone",
      fixture: unbuilt(component, { label: "Name", inputContainer: boxed }),
      assert: ({ root, at }) => {
        const box = root.querySelector("[data-container]");
        expect([...(box?.children ?? [])], "in the container").toEqual([at({ part: "wrapper" })]);
      },
    },
    {
      ...holds,
      id: id("events.focus"),
      says: "onFocus and onBlur are called as the input takes and loses focus",
      fixture: unbuilt(component, {
        label: "Name",
        onFocus: () => focusEvents.push("focus"),
        onBlur: () => focusEvents.push("blur"),
      }),
      assert: ({ at }) => {
        focusEvents.length = 0;
        at(controlIn(component)).focus();
        at(controlIn(component)).blur();
        expect(focusEvents, "calls").toEqual(["focus", "blur"]);
      },
    },
    {
      ...holds,
      id: id("accessibility.axe"),
      says: "axe finds no violation in a field with a label, a description and an error",
      fixture: unbuilt(component, { label: "Name", description: "Helps", error: "Wrong" }),
      assert: async ({ axe }) => {
        expect(await axe(), "axe").toEqual([]);
      },
    },
    {
      ...holds,
      id: id("theme.input-defaults"),
      says: "a theme's defaultProps for Input reach the field",
      fixture: themed({ Input: defaults({ size: "lg", radius: 3 }) }),
      assert: ({ root, at }) => {
        expect(root.getAttribute("data-size"), "the size on the root").toBe("lg");
        expect(at({ part: "wrapper" }).getAttribute("data-size"), "the Input's size").toBe("lg");
        expect(computed(at({ part: "input" }), "border-top-left-radius"), "radius").toBe("3px");
      },
    },
    {
      ...holds,
      id: id("theme.wrapper-defaults"),
      says: "a theme's defaultProps for InputWrapper reach the field, over the ones for Input",
      fixture: themed({
        InputWrapper: defaults({ withAsterisk: true, size: "xl" }),
        Input: defaults({ size: "lg" }),
      }),
      assert: ({ root, at }) => {
        expect(at({ part: "required" }).textContent, "withAsterisk").toBe("*");
        expect(root.getAttribute("data-size"), "size").toBe("xl");
      },
    },
    {
      ...holds,
      id: id("theme.own-over-family"),
      says: `a theme's defaultProps for ${component} win over the ones for Input and InputWrapper, and the caller's prop wins over all`,
      fixture: themed({
        [component]: defaults({ size: "xs" }),
        InputWrapper: defaults({ size: "xl" }),
        Input: defaults({ size: "lg" }),
      }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-size"), `${component}'s default`).toBe("xs");
        update({ size: "md" });
        expect(root.getAttribute("data-size"), "the caller's").toBe("md");
      },
    },
  ];
  const taken = entries.filter(
    (entry) => isTheControl(component) || entry.id !== id("with-aria.off"),
  );
  return [...suite, ...taken.map((entry) => named(component, entry))];
}

type OwnDefaults = { readonly size?: string; readonly rightSectionPointerEvents?: string };

export function entriesOverInputBase(
  component: Exclude<Field, "InputBase" | "JsonInput" | "Textarea"> | "TimePicker",
  id: IdOf,
  own: OwnDefaults = {},
): readonly MemberEntry<"shared attributes" | "prop success" | "variable --input-height">[] {
  const field = (props: Props) => unbuilt(component, { "aria-label": "Name", ...props });
  const themed = (components: Partial<Record<ComponentName, object>>) => ({
    ...field({ label: "Name", rightSection: "R" }),
    provider: { unbuilt: { theme: { components } } },
  });
  const ownNames = Object.keys(own);
  return [
    {
      id: id("variables.where-set"),
      says: "an --input-height given on the wrapper part sizes the input, and one on the root is declared again by the wrapper",
      about: "variable --input-height",
      fixture: field({ styles: { wrapper: { "--input-height": "60px" } } }),
      assert: ({ at, update }) => {
        const height = () => computed(at({ part: "input" }), "height");
        expect(height(), "a wrapper variable").toBe("60px");
        update({ styles: undefined, style: { "--input-height": "60px" } });
        expect(height(), "a root variable").not.toBe("60px");
      },
      status: "holds",
    },
    {
      id: id("described-by.order"),
      says: "an error keeps the success message away, and the success takes its place before the description in aria-describedby once the error goes",
      about: "prop success",
      fixture: field({ id: "mail", description: "Helps", error: "Wrong", success: "Fine" }),
      assert: ({ at, all, update }) => {
        expect(all({ part: "success" }), "no success beside an error").toEqual([]);
        update({ error: undefined });
        expect(at(controlIn(component)).getAttribute("aria-describedby"), "with no error").toBe(
          "mail-success mail-description",
        );
        expect(at({ part: "success" }).textContent, "the success message").toBe("Fine");
      },
      status: "holds",
    },
    {
      id: id("aria.input-attributes"),
      says: "an aria attribute among the input's attributes, or a boolean aria-invalid, is kept, and the component's own value fills the one a consumer leaves out",
      about: "shared attributes",
      fixture: unbuilt(component, {
        id: "box",
        attributes: {
          [controlIn(component).part]: { "aria-describedby": "hint", "aria-labelledby": "heading" },
        },
        "aria-invalid": true,
      }),
      assert: ({ at, update }) => {
        const read = () => ariaNames.map((name) => at(controlIn(component)).getAttribute(name));
        expect(read(), "given").toEqual(["heading", "hint", "true"]);
        update({ "aria-invalid": undefined, description: "Help", error: "Wrong" });
        expect(read(), "aria-invalid left out").toEqual(["heading", "hint", "true"]);
        update({ attributes: { [controlIn(component).part]: {} } });
        expect(read(), "all left out").toEqual([null, "box-error box-description", "true"]);
      },
      status: "holds",
    },
    {
      id: id("theme.input-base-defaults"),
      says:
        ownNames.length === 0
          ? `a theme's defaultProps for InputBase reach a ${component}, which has no default of its own for them`
          : `a theme's defaultProps for InputBase reach a ${component}, but for its own defaults of ${ownNames.join(" and ")}`,
      about: "shared attributes",
      fixture: themed({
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
        expect(root.getAttribute("data-size"), "size").toBe(own.size ?? "lg");
        expect(computed(at({ part: "section" }), "pointer-events"), "the right section").toBe(
          own.rightSectionPointerEvents ?? "all",
        );
        expect(at({ part: "input" }).getAttribute("data-variant"), "variant").toBe("filled");
        expect(at({ part: "label" }).localName, "labelElement").toBe("div");
      },
      status: "holds",
    },
    {
      id: id("theme.wrapper-block"),
      says: "a theme's withBlockChildren for InputWrapper reaches no element of a field",
      about: "shared attributes",
      fixture: themed({ InputWrapper: { defaultProps: { withBlockChildren: true } } }),
      assert: ({ root }) => {
        const given = [root, ...root.querySelectorAll("*")].filter((element) =>
          element.hasAttribute("withblockchildren"),
        );
        expect(given.map(({ localName }) => localName)).toEqual([]);
      },
      status: "holds",
    },
    {
      id: id("theme.family-over-input-base"),
      says: "a theme's defaultProps for InputWrapper and Input win over the ones for InputBase",
      about: "shared attributes",
      fixture: themed({
        InputBase: { defaultProps: { size: "xs", variant: "filled", withAsterisk: false } },
        InputWrapper: { defaultProps: { withAsterisk: true } },
        Input: { defaultProps: { size: "lg" } },
      }),
      assert: ({ root, at }) => {
        expect(root.getAttribute("data-size"), "the size, from Input").toBe("lg");
        expect(at({ part: "required" }).textContent, "the asterisk, from InputWrapper").toBe("*");
        expect(at({ part: "input" }).getAttribute("data-variant"), "from InputBase").toBe("filled");
      },
      status: "holds",
    },
  ];
}
