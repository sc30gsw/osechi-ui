import { expect } from "vite-plus/test";
import { computed, elementRoot, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { fieldEntries } from "#/spec/input-members.ts";

const reference = {
  props: [
    "autosize",
    "minRows",
    "maxRows",
    "resize",
    "bottomSection",
    "bottomSectionProps",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: ["input"],
  variables: ["--input-resize"],
  exports: [],
} as const satisfies Reference;

const textarea = (props: Props = {}, children?: string) =>
  unbuilt("Textarea", { "aria-label": "Notes", ...props }, children);

const autosize = (props: Props = {}) =>
  textarea({ autosize: true, style: { width: "300px" }, ...props });

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `line ${at + 1}`).join("\n");

const wrapping = "The quick brown fox jumps over the lazy dog. ".repeat(8).trim();

const areaOf = ({ at }: Pick<Rendered, "at">) => at({ part: "input" }) as HTMLTextAreaElement;

const heightOf = (field: Pick<Rendered, "at">) => areaOf(field).getBoundingClientRect().height;

function rowsOf(field: Pick<Rendered, "at">): number {
  const area = areaOf(field);
  const px = (property: string) => Number.parseFloat(computed(area, property));
  const around =
    px("padding-top") + px("padding-bottom") + px("border-top-width") + px("border-bottom-width");
  return (heightOf(field) - around) / px("line-height");
}

const isAsHighAs = (field: Pick<Rendered, "at">, rows: number, when: string) =>
  expect(Math.abs(rowsOf(field) - rows), `${when}: ${rowsOf(field)} rows`).toBeLessThan(0.1);

function type(area: HTMLTextAreaElement, text: string): void {
  area.value = text;
  area.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

function userScrolls(area: HTMLTextAreaElement): boolean {
  area.scrollTop = area.scrollHeight;
  return area.scrollTop > 0 && !["hidden", "clip"].includes(computed(area, "overflow-y"));
}

function bareHeights(area: HTMLTextAreaElement): string {
  const look = "field-sizing:content;font:14px/21px Arial;margin:0;width:200px;";
  const height = (css: string, given: { placeholder?: string; value?: string }) => {
    const bare = Object.assign(document.createElement("textarea"), { rows: 1, ...given });
    bare.style.cssText = look + css;
    document.body.append(bare);
    const measured = bare.getBoundingClientRect().height;
    bare.remove();
    return `${css}: ${measured}`;
  };
  const inside = "padding:0;border:0;";
  return [
    `line-height ${getComputedStyle(area, "::placeholder").lineHeight}`,
    `inside ${area.clientHeight}, content ${area.scrollHeight}`,
    `value ${height(inside, { value: lines(4) })}`,
    height(inside, { placeholder: lines(4) }),
    height(inside, { placeholder: lines(8) }),
    height(`${inside}overflow:hidden;`, { placeholder: lines(4) }),
    height("padding:10px 0;border:0;", { placeholder: lines(4) }),
    height("padding:10px 0;border:0;box-sizing:border-box;", { placeholder: lines(4) }),
    height("padding:0;border:5px solid;box-sizing:border-box;", { placeholder: lines(4) }),
  ].join("; ");
}

const typed: string[] = [];
const pressed: string[] = [];

export const textareaSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "Textarea.messages.error-and-description",
      says: "description and error are shown together, and aria-describedby names the error first",
      about: "prop error",
      fixture: textarea({ description: "Helps", error: "Wrong" }),
      assert: ({ root, at }) => {
        expect(root.textContent, "the description").toContain("Helps");
        expect(root.textContent, "the error").toContain("Wrong");
        expect(at({ part: "input" }).getAttribute("aria-describedby"), "aria-describedby").toBe(
          `${at({ part: "error" }).id} ${at({ part: "description" }).id}`,
        );
      },
      status: "holds",
      decision: "Q177",
    },
    {
      id: "Textarea.label.element",
      says: "a label names the textarea by for, and labelElement div by aria-labelledby",
      about: "prop label",
      fixture: unbuilt("Textarea", { id: "notes", label: "Notes" }),
      assert: ({ root, at, update }) => {
        expect(at({ part: "label" }).getAttribute("for"), "for").toBe("notes");
        expect(at({ part: "input" }).id, "id").toBe("notes");
        update({ labelElement: "div" });
        expect(root.querySelector("label"), "no label element").toBeNull();
        expect(at({ part: "input" }).getAttribute("aria-labelledby"), "aria-labelledby").toBe(
          at({ part: "label" }).id,
        );
      },
      status: "holds",
    },
    {
      id: "Textarea.asterisk.required",
      says: "required marks the label and the textarea, and withAsterisk decides the asterisk when given",
      about: "prop required",
      fixture: unbuilt("Textarea", { label: "Notes", required: true }),
      assert: ({ at, all, update }) => {
        const area = at({ part: "input" });
        expect(all({ part: "required" }).length, "asterisk").toBe(1);
        expect(area.hasAttribute("required"), "native required").toBe(true);
        update({ withAsterisk: false });
        expect(all({ part: "required" }), "asterisk hidden").toEqual([]);
        update({ required: false, withAsterisk: true });
        expect(all({ part: "required" }).length, "asterisk alone").toBe(1);
        expect(area.getAttribute("aria-required"), "aria-required").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Textarea.order.given",
      says: "inputWrapperOrder orders the label, the description, the textarea and the error",
      about: "prop inputWrapperOrder",
      fixture: textarea({
        label: "Notes",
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
      id: "Textarea.success.in-the-order",
      says: "the success message renders in the error's place and describes the textarea, and an order with no error leaves both out",
      about: "prop success",
      fixture: textarea({ success: "Saved", label: "Notes" }),
      assert: ({ root, at, all, update }) => {
        const describedBy = () => at({ part: "input" }).getAttribute("aria-describedby");
        expect(root.lastElementChild, "after the textarea").toBe(at({ part: "success" }));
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
      id: "Textarea.error.boolean",
      says: "error={true} shows no message, sets aria-invalid on the textarea and data-error on the root",
      about: "prop error",
      fixture: textarea({ error: true }),
      assert: ({ root, at, all }) => {
        expect(all({ part: "error" }), "no message").toEqual([]);
        expect(at({ part: "input" }).getAttribute("aria-invalid"), "aria-invalid").toBe("true");
        expect(root.hasAttribute("data-error"), "data-error").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Textarea.parts.over-input-base",
      says: "Textarea is InputBase with a textarea: each part carries InputBase's stable class before Textarea's, and the control has no type",
      about: "shared attributes",
      fixture: unbuilt("Textarea", { label: "Notes", class: "given" }),
      assert: ({ root, at }) => {
        expect([...root.classList].slice(-3), "the root's classes").toEqual([
          "osechi-InputBase-root",
          "osechi-Textarea-root",
          "given",
        ]);
        expect([...at({ part: "input" }).classList].slice(-2), "the control's classes").toEqual([
          "osechi-InputBase-input",
          "osechi-Textarea-input",
        ]);
        expect(at({ part: "input" }).hasAttribute("type"), "type").toBe(false);
      },
      status: "holds",
      decision: "Q98",
    },
    {
      id: "Textarea.root.data-attributes",
      says: "mod and the data attributes given for the root land on the root, not on the textarea",
      about: "shared attributes",
      fixture: textarea({ mod: { foo: true }, attributes: { root: { "data-x": "1" } } }),
      assert: ({ root, at }) => {
        const names = (element: HTMLElement) =>
          ["data-foo", "data-x"].filter((name) => element.hasAttribute(name));
        expect(names(root), "on the root").toEqual(["data-foo", "data-x"]);
        expect(names(at({ part: "input" })), "on the textarea").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Textarea.root.class-and-others",
      says: "the class goes to the root, and every other attribute to the textarea",
      about: "shared attributes",
      fixture: textarea({ class: "given", name: "notes", placeholder: "Write" }),
      assert: ({ root, at }) => {
        const area = at({ part: "input" });
        expect(root.classList.contains("given"), "the class on the root").toBe(true);
        expect(area.classList.contains("given"), "no class on the textarea").toBe(false);
        expect(
          ["name", "placeholder", "aria-label"].map((name) => area.getAttribute(name)),
          "the attributes on the textarea",
        ).toEqual(["notes", "Write", "Notes"]);
        expect(root.hasAttribute("name"), "no name on the root").toBe(false);
      },
      status: "holds",
      decision: "Q97",
    },
    {
      id: "Textarea.aria.consumer",
      says: "an aria-labelledby, aria-describedby or aria-invalid a consumer gives is kept on the textarea, and undefined gives the component's own back",
      about: "shared attributes",
      fixture: unbuilt("Textarea", {
        "aria-labelledby": "heading",
        "aria-describedby": "hint",
        "aria-invalid": "true",
        withAria: false,
      }),
      assert: ({ at, update }) => {
        const read = () =>
          ["aria-labelledby", "aria-describedby", "aria-invalid"].map((name) =>
            at({ part: "input" }).getAttribute(name),
          );
        expect(read(), "without withAria").toEqual(["heading", "hint", "true"]);
        update({ withAria: true });
        expect(read(), "with withAria").toEqual(["heading", "hint", "true"]);
        update({ "aria-describedby": undefined, error: "Wrong", id: "notes" });
        expect(read(), "undefined").toEqual(["heading", "notes-error", "true"]);
      },
      status: "holds",
      decision: "Q501",
    },
    {
      id: "Textarea.control.native",
      says: "the control is a native textarea of several lines that takes rows, a name and children, its text starting at the top",
      about: "part input",
      fixture: textarea({ rows: 4, name: "notes" }, "Written before"),
      assert: (field) => {
        const area = areaOf(field);
        expect(area.localName, "the element").toBe("textarea");
        expect([area.rows, area.name, area.value], "its attributes").toEqual([
          4,
          "notes",
          "Written before",
        ]);
        isAsHighAs(field, 4, "rows={4}");
        expect(field.at({ part: "wrapper" }).hasAttribute("data-multiline"), "multiline").toBe(
          true,
        );
        expect(computed(area, "align-content"), "the text at the top").toBe("normal");
      },
      status: "holds",
    },
    {
      id: "Textarea.control.theme-component",
      says: "a theme's component or renderRoot for Input and InputBase leaves a Textarea a textarea",
      about: "shared attributes",
      fixture: {
        ...unbuilt("Textarea", { label: "Notes", required: true }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Input: { defaultProps: { component: "button" } },
                InputBase: {
                  defaultProps: { component: "button", renderRoot: elementRoot("button") },
                },
              },
            },
          },
        },
      },
      assert: (field) => {
        expect(areaOf(field).localName, "the element").toBe("textarea");
        expect(areaOf(field).required, "required").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.off",
      says: "without autosize the height is the one of its rows whatever it holds, and minRows and maxRows have no effect",
      about: "prop autosize",
      fixture: textarea({ defaultValue: lines(6), minRows: 4, maxRows: 5 }),
      assert: (field) => {
        isAsHighAs(field, 2, "six lines, no rows");
        expect(areaOf(field).hasAttribute("rows"), "rows").toBe(false);
        field.update({ autosize: false, rows: 3 });
        isAsHighAs(field, 3, "rows={3}");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.content",
      says: "autosize makes the textarea as high as its text, from one line up, a trailing line break and wrapped text counted, at each size and without the look too",
      about: "prop autosize",
      fixture: autosize(),
      assert: (field) => {
        const area = areaOf(field);
        for (const props of [{ size: "xs" }, { size: "xl" }, { size: "sm" }, { error: true }]) {
          field.update(props);
          for (const count of [0, 1, 2, 6]) {
            area.value = lines(count);
            isAsHighAs(field, Math.max(count, 1), `${JSON.stringify(props)}, ${count} lines`);
          }
        }
        area.value = "one\n";
        isAsHighAs(field, 2, "a trailing line break");
        area.value = wrapping;
        expect(rowsOf(field), "wrapped text").toBeGreaterThan(4);
        expect(area.scrollHeight, "nothing is cut off").toBeLessThanOrEqual(area.clientHeight + 1);
        area.value = lines(6);
        field.update({ unstyled: true });
        expect(area.scrollHeight, "without the look").toBeLessThanOrEqual(area.clientHeight + 1);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.min-rows",
      says: "an autosize textarea is never lower than minRows, with each variant, at a size whose text is higher than its control and without the look too",
      about: "prop minRows",
      fixture: autosize({ minRows: 3 }),
      assert: (field) => {
        for (const props of [
          {},
          { variant: "unstyled" },
          { variant: "unstyled", error: true },
          { variant: "filled", error: true },
          { size: "60px" },
        ]) {
          field.update(props);
          isAsHighAs(field, 3, `empty, ${JSON.stringify(props)}`);
        }
        field.update({ size: "sm" });
        areaOf(field).value = lines(5);
        isAsHighAs(field, 5, "five lines");
        areaOf(field).value = "";
        field.update({
          unstyled: true,
          error: undefined,
          styles: { input: { "line-height": "20px" } },
        });
        expect(areaOf(field).clientHeight, "without the look").toBeGreaterThanOrEqual(60);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.max-rows",
      says: "an autosize textarea is never higher than maxRows and scrolls, and follows a changed maxRows",
      about: "prop maxRows",
      fixture: autosize({ maxRows: 4, defaultValue: lines(6) }),
      assert: (field) => {
        const area = areaOf(field);
        isAsHighAs(field, 4, "six lines");
        expect(userScrolls(area), "the rest scrolls").toBe(true);
        field.update({ maxRows: 2 });
        isAsHighAs(field, 2, "maxRows={2}");
        field.update({ maxRows: undefined });
        isAsHighAs(field, 6, "no maxRows");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.max-under-min",
      says: "a maxRows under minRows wins",
      about: "prop maxRows",
      fixture: autosize({ minRows: 5, maxRows: 2 }),
      assert: (field) => {
        isAsHighAs(field, 2, "empty");
        areaOf(field).value = lines(6);
        isAsHighAs(field, 2, "six lines");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.typed",
      says: "the height of an autosize textarea follows the lines the user types and takes away, and onInput is called for each",
      about: "prop autosize",
      fixture: autosize({
        onInput: (event: InputEvent) =>
          typed.push((event.currentTarget as HTMLTextAreaElement).value),
      }),
      assert: (field) => {
        typed.length = 0;
        type(areaOf(field), lines(5));
        isAsHighAs(field, 5, "five lines typed");
        type(areaOf(field), "a");
        isAsHighAs(field, 1, "down to one");
        expect(typed, "onInput").toEqual([lines(5), "a"]);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.value",
      says: "the height of an autosize textarea follows the value its consumer holds",
      about: "prop autosize",
      fixture: autosize({ value: "a" }),
      assert: (field) => {
        isAsHighAs(field, 1, "one line");
        field.update({ value: lines(6) });
        expect(areaOf(field).value, "the value").toBe(lines(6));
        isAsHighAs(field, 6, "six lines");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.script-value",
      says: "the height of an uncontrolled autosize textarea follows a value a script writes",
      about: "prop autosize",
      fixture: autosize({ defaultValue: "a" }),
      assert: (field) => {
        areaOf(field).value = lines(6);
        isAsHighAs(field, 6, "six lines");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.placeholder",
      says: "an empty autosize textarea is as high as its placeholder, and a value takes its place",
      about: "prop autosize",
      fixture: autosize({ placeholder: lines(4) }),
      assert: (field) => {
        isAsHighAs(field, 4, `the placeholder, ${bareHeights(areaOf(field))}`);
        type(areaOf(field), "a");
        isAsHighAs(field, 1, "a value of one line");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.width",
      says: "the height of an autosize textarea follows its wrapped text as the width changes and as it is shown after being hidden",
      about: "prop autosize",
      fixture: autosize({ defaultValue: wrapping, display: "none" }),
      assert: (field) => {
        field.update({ display: undefined });
        const wide = rowsOf(field);
        expect(wide, "shown").toBeGreaterThan(4);
        field.update({ style: { width: "150px" } });
        expect(rowsOf(field), "at half the width").toBeGreaterThan(wide * 1.5);
        field.update({ style: { width: "300px" } });
        isAsHighAs(field, wide, "wide again");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.font",
      says: "the height of an autosize textarea follows its wrapped text as its letters change size",
      about: "prop autosize",
      fixture: autosize({ defaultValue: wrapping }),
      assert: (field) => {
        const before = rowsOf(field);
        field.update({ styles: { input: { "letter-spacing": "6px" } } });
        expect(rowsOf(field), "wider letters").toBeGreaterThan(before * 1.3);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.reset",
      says: "a form reset brings the height of an uncontrolled autosize textarea back",
      about: "prop autosize",
      fixture: autosize({ defaultValue: "a" }),
      assert: (field) => {
        const form = document.createElement("form");
        field.container.append(form);
        areaOf(field).setAttribute("form", (form.id = "textarea-reset"));
        type(areaOf(field), lines(6));
        isAsHighAs(field, 6, "typed");
        form.reset();
        expect(areaOf(field).value, "the value").toBe("a");
        isAsHighAs(field, 1, "reset");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.rows-attribute",
      says: "with autosize the rows attribute is minRows, 1 with none, or the rows given, and the text decides the height",
      about: "prop minRows",
      fixture: autosize({ minRows: 2 }),
      assert: (field) => {
        const rows = () => areaOf(field).getAttribute("rows");
        expect(rows(), "minRows").toBe("2");
        field.update({ rows: 5 });
        expect(rows(), "rows").toBe("5");
        isAsHighAs(field, 2, "rows={5}");
        field.update({ rows: undefined, minRows: undefined });
        expect(rows(), "neither").toBe("1");
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.toggled",
      says: "autosize turned on and off keeps the element and what the user typed",
      about: "prop autosize",
      fixture: textarea({ defaultValue: "a" }),
      assert: (field) => {
        const area = areaOf(field);
        type(area, lines(6));
        field.update({ autosize: true });
        isAsHighAs(field, 6, "on");
        field.update({ autosize: false });
        isAsHighAs(field, 2, "off");
        expect([areaOf(field), area.value], "the element and its text").toEqual([area, lines(6)]);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.test-env",
      says: 'under a provider with env="test" autosize does not follow the text and writes no rows, and data-no-overflow stays',
      about: "prop autosize",
      fixture: {
        ...autosize({ minRows: 4, defaultValue: lines(6) }),
        provider: { props: { env: "test" } },
      },
      assert: (field) => {
        isAsHighAs(field, 2, "six lines");
        expect(areaOf(field).hasAttribute("rows"), "rows").toBe(false);
        expect(areaOf(field).hasAttribute("data-no-overflow"), "data-no-overflow").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.no-overflow",
      says: "autosize with no maxRows writes data-no-overflow on the textarea and hides its overflow, and either alone does not",
      about: "prop autosize",
      fixture: autosize({ defaultValue: lines(6) }),
      assert: (field) => {
        const read = () => [
          areaOf(field).hasAttribute("data-no-overflow"),
          userScrolls(areaOf(field)),
        ];
        expect(read(), "autosize").toEqual([true, false]);
        areaOf(field).style.height = "20px";
        expect(read(), "cut off by a height").toEqual([true, false]);
        areaOf(field).style.height = "";
        field.update({ maxRows: 4 });
        expect(read(), "with maxRows").toEqual([false, true]);
        field.update({ autosize: false, maxRows: undefined });
        expect(read(), "no autosize").toEqual([false, true]);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.over-height",
      says: "a height the consumer gives the input part wins over autosize, as every style of a consumer does",
      about: "prop autosize",
      fixture: autosize({ defaultValue: lines(6), styles: { input: { height: "80px" } } }),
      assert: (field) => {
        expect(heightOf(field), "the height").toBe(80);
      },
      status: "holds",
    },
    {
      id: "Textarea.resize.values",
      says: "a textarea can not be resized unless resize says so",
      about: "prop resize",
      fixture: textarea(),
      assert: (field) => {
        expect(computed(areaOf(field), "resize"), "no resize").toBe("none");
        for (const resize of ["vertical", "horizontal", "both", "none"]) {
          field.update({ resize });
          expect(computed(areaOf(field), "resize"), resize).toBe(resize);
        }
        field.update({ resize: undefined });
        expect(computed(areaOf(field), "resize"), "taken away").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Textarea.resize.variable",
      says: "resize is written as --input-resize on the control, which a variable the consumer writes there overrides",
      about: "variable --input-resize",
      fixture: textarea({ resize: "vertical" }),
      assert: (field) => {
        expect(computed(areaOf(field), "--input-resize"), "the variable").toBe("vertical");
        field.update({ styles: { input: { "--input-resize": "both" } } });
        expect(computed(areaOf(field), "resize"), "overridden").toBe("both");
      },
      status: "holds",
    },
    {
      id: "Textarea.bottom-section.inside",
      says: "the bottom section is inside the border, under the text of a textarea that makes room for it, at each size and with autosize",
      about: "prop bottomSection",
      fixture: textarea({ bottomSection: "0/500" }),
      assert: (field) => {
        const area = areaOf(field);
        const plain = Number.parseFloat(computed(area, "padding-top"));
        for (const props of [{ size: "xs" }, { size: "xl" }, { autosize: true, minRows: 3 }]) {
          field.update(props);
          const outer = area.getBoundingClientRect();
          const bottom = field.at({ part: "bottomSection" }).getBoundingClientRect();
          const said = JSON.stringify(props);
          expect(bottom.bottom, `inside the border, ${said}`).toBeLessThan(outer.bottom);
          expect(bottom.left, `inside the border, ${said}`).toBeGreaterThan(outer.left);
          expect(bottom.right, `inside the border, ${said}`).toBeLessThan(outer.right);
          const room = Number.parseFloat(computed(area, "padding-bottom"));
          expect(room, `room for it, ${said}`).toBeGreaterThanOrEqual(bottom.height);
        }
        isAsHighAs(field, 3, "minRows={3}");
        const atItsEnd = () => {
          const { right, bottom } = area.getBoundingClientRect();
          return document.elementFromPoint(right - 4, bottom - 4);
        };
        const section = field.at({ part: "bottomSection" });
        expect(atItsEnd(), "it reaches the end").toBe(section);
        field.update({ resize: "vertical" });
        expect(atItsEnd(), "the corner a user drags is free").toBe(area);
        field.update({ resize: "none" });
        expect(atItsEnd(), "it reaches the end again").toBe(section);
        expect(computed(field.at({ part: "bottomSection" }), "pointer-events"), "a press").toBe(
          "auto",
        );
        expect(computed(section, "font-family"), "the font of the field").toBe(
          computed(area, "font-family"),
        );
        const { classList } = field.at({ part: "wrapper" });
        expect(classList.contains("osechi-Textarea-wrapper"), "the wrapper").toBe(true);
        expect(
          field.at({ part: "wrapper" }).hasAttribute("data-with-bottom-section"),
          "data-with-bottom-section",
        ).toBe(true);
        field.update({ bottomSection: undefined, size: "sm" });
        expect(Number.parseFloat(computed(area, "padding-bottom")), "taken away").toBe(
          Number.parseFloat(computed(area, "padding-top")),
        );
        expect(plain, "space over the first line").toBeGreaterThan(0);
      },
      status: "holds",
    },
    {
      id: "Textarea.bottom-section.props",
      says: "bottomSectionProps name the bottom section inside the border and hear a press on it",
      about: "prop bottomSectionProps",
      fixture: textarea({
        bottomSection: "0/500",
        bottomSectionProps: {
          role: "status",
          class: "given",
          onClick: () => pressed.push("bottom"),
        },
      }),
      assert: ({ at }) => {
        pressed.length = 0;
        const bottom = at({ part: "bottomSection" });
        expect(
          [bottom.getAttribute("role"), bottom.classList.contains("given")],
          "its attributes",
        ).toEqual(["status", true]);
        bottom.click();
        expect(pressed, "the press").toEqual(["bottom"]);
      },
      status: "holds",
    },
    ...fieldEntries("Textarea", (area) => `Textarea.${area}`, "textarea"),
  ],
};
