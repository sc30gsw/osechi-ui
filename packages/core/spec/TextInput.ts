import { expect } from "vite-plus/test";
import { computed, elementRoot, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import {
  fieldPartProps,
  fieldStatuses,
  successStylesApi,
  wrapperPartProps,
} from "#/spec/input-members.ts";
import { type IdOf, type MemberEntry, memberSuite, named } from "#/spec/system-props.ts";

const reference = {
  props: ["label", "error", "success", "required", "inputWrapperOrder", "component", "renderRoot"],
  parts: [],
  variables: ["--input-height"],
  exports: [],
} as const satisfies Reference;

const parts = [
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

const events: string[] = [];

let rooted: unknown;

function fieldEntries(component: "TextInput" | "InputBase", id: IdOf): readonly MemberEntry[] {
  const holds = { about: "every part", status: "holds" } as const;
  const themed = (components: Partial<Record<ComponentName, object>>, props = {}) => ({
    ...unbuilt(component, { label: "Name", ...props }),
    provider: { unbuilt: { theme: { components } } },
  });
  const defaults = (defaultProps: object) => ({ defaultProps });
  const suite = memberSuite({
    component,
    id,
    control: "input",
    reference: { props: [], parts, variables: [], exports: [], polymorphic: false },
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
  const entries: readonly MemberEntry[] = [
    ...wrapperPartProps(id, (props) => unbuilt(component, { "aria-label": "Mail", ...props })),
    ...fieldPartProps(component, id),
    {
      ...holds,
      id: id("part-props.root-id"),
      says: "an id in wrapperProps names the input, as an id on Input.Wrapper does, and the root has none",
      fixture: unbuilt(component, { label: "Name", id: "own", wrapperProps: { id: "wrapped" } }),
      assert: ({ root, at }) => {
        expect(at({ part: "input" }).id, "the input").toBe("wrapped");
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
          Object.fromEntries([...parts, "success"].map((part) => [part, classOf({ part })])),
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
        inputSize: "12",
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
        expect(input.getAttribute("size"), "inputSize").toBe("12");
        expect(computed(input, "border-top-left-radius"), "radius").toBe("3px");
        expect(computed(input, "cursor"), "pointer").toBe("pointer");
        update({ loading: true, loadingPosition: "left", loaderProps: { "data-given": "given" } });
        const [loader] = all({ of: "Loader", part: "root" });
        expect(loader?.parentElement, "the loader").toBe(all({ part: "section" })[0]);
        expect(loader?.getAttribute("data-given"), "loaderProps").toBe("given");
        update({ disabled: true });
        expect(input.hasAttribute("disabled"), "disabled").toBe(true);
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
        rootRef: (element: unknown) => (rooted = element),
      }),
      assert: ({ root }) => {
        expect(rooted, "the element rootRef receives").toBe(root);
      },
      decision: "Q97",
    },
    {
      ...holds,
      id: id("with-aria.off"),
      says: "withAria={false} writes no aria attribute on the input, which keeps its id for the label, and stays disabled and required",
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
        const input = at({ part: "input" });
        expect(
          input.getAttributeNames().filter((name) => name.startsWith("aria-")),
          "aria attributes",
        ).toEqual([]);
        expect(input.id, "id").toBe("name");
        expect(at({ part: "label" }).getAttribute("for"), "the label's for").toBe("name");
        expect(input.hasAttribute("disabled"), "disabled").toBe(true);
        expect(input.hasAttribute("required"), "required").toBe(true);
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
        onFocus: () => events.push("focus"),
        onBlur: () => events.push("blur"),
      }),
      assert: ({ at }) => {
        events.length = 0;
        at({ part: "input" }).focus();
        at({ part: "input" }).blur();
        expect(events, "calls").toEqual(["focus", "blur"]);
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
  return [...suite, ...entries.map((entry) => named(component, entry))];
}

export const textInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "TextInput.messages.error-and-description",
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
      id: "TextInput.label.element",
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
      id: "TextInput.asterisk.required",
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
      id: "TextInput.order.given",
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
      id: "TextInput.success.in-the-order",
      says: "the success message renders in the error's place of inputWrapperOrder and describes the input, and an order with no error leaves both out",
      about: "prop success",
      fixture: unbuilt("TextInput", { label: "Name", success: "Saved" }),
      assert: ({ root, all, at, update }) => {
        const describedBy = () => root.querySelector("input")?.getAttribute("aria-describedby");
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
      id: "TextInput.variables.where-set",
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
      id: "TextInput.described-by.order",
      says: "aria-describedby lists the error and then the description, and the success in the error's place when there is no error",
      about: "prop success",
      fixture: unbuilt("TextInput", {
        id: "mail",
        description: "Helps",
        error: "Wrong",
        success: "Fine",
        "aria-label": "Mail",
      }),
      assert: ({ root, update }) => {
        const describedBy = () => root.querySelector("input")?.getAttribute("aria-describedby");
        expect(describedBy(), "with an error").toBe("mail-error mail-description");
        expect(root.querySelector("#mail-success"), "no success beside an error").toBeNull();
        update({ error: undefined });
        expect(describedBy(), "with no error").toBe("mail-success mail-description");
        expect(root.querySelector("#mail-success")?.textContent, "the success message").toBe(
          "Fine",
        );
      },
      status: "holds",
    },
    {
      id: "TextInput.error.boolean",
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
      id: "TextInput.parts.over-input-base",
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
      id: "TextInput.root.data-attributes",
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
      id: "TextInput.theme.input-base-defaults",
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
      id: "TextInput.theme.family-over-input-base",
      says: "a theme's defaultProps for InputWrapper and Input win over the ones for InputBase in a TextInput, which hands them to its InputBase as props",
      about: "shared attributes",
      fixture: {
        ...unbuilt("TextInput", { "aria-label": "Name", label: "Name" }),
        provider: {
          props: {
            theme: {
              components: {
                InputBase: { defaultProps: { size: "xs", variant: "filled", withAsterisk: false } },
                InputWrapper: { defaultProps: { withAsterisk: true } },
                Input: { defaultProps: { size: "lg" } },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        const input = root.querySelector("input");
        expect(root.getAttribute("data-size"), "the size, from Input").toBe("lg");
        expect(root.textContent, "the asterisk, from InputWrapper").toContain("*");
        expect(input?.getAttribute("data-variant"), "the variant, from InputBase").toBe("filled");
      },
      status: "holds",
    },
    {
      id: "TextInput.root.class-and-others",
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
      id: "TextInput.aria.consumer",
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
      id: "TextInput.aria.input-attributes",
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
    ...fieldEntries("TextInput", (area) => `TextInput.${area}`),
    ...fieldEntries("InputBase", (area) => `TextInput.base-${area}`),
  ],
};
