import { expect } from "vite-plus/test";
import { computed, elementRoot, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { fieldEntries } from "#/spec/field-members.ts";

const reference = {
  props: [
    "autosize",
    "minRows",
    "maxRows",
    "resize",
    "bottomSection",
    "bottomSectionProps",
    "bottomSectionPointerEvents",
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

const typed: string[] = [];
const pressed: string[] = [];

export const textareaSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "Textarea.control.native",
      says: "the control is a native textarea of several lines that takes rows, a name and children, its text starting at the top",
      about: "part input",
      fixture: textarea({ rows: 4, name: "notes" }, "Written before"),
      assert: (field) => {
        const area = areaOf(field);
        expect(area.localName, "the element").toBe("textarea");
        expect(area.hasAttribute("type"), "no type").toBe(false);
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
        isAsHighAs(field, 4, "the placeholder");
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
      id: "Textarea.autosize.long-word",
      says: "a word longer than an autosize textarea breaks onto the next line, and the field stays as wide as its place",
      about: "prop autosize",
      fixture: autosize({ defaultValue: "a".repeat(200) }),
      assert: (field) => {
        expect(areaOf(field).getBoundingClientRect().width, "the width").toBe(300);
        expect(rowsOf(field), "rows").toBeGreaterThan(4);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.steady-width",
      says: "in a flex row an autosize textarea has one width whatever its text, a long line with wrap=off included, and cols makes it wider",
      about: "prop autosize",
      fixture: autosize({ style: undefined }),
      assert: (field) => {
        field.container.style.display = "flex";
        const area = areaOf(field);
        const width = () => area.getBoundingClientRect().width;
        const empty = width();
        expect(empty, "room for some letters").toBeGreaterThan(100);
        for (const wrap of ["soft", "off"]) {
          field.update({ wrap });
          for (const text of ["a", wrapping, "a".repeat(200)]) {
            area.value = text;
            expect(width(), `wrap=${wrap}, ${text.length} letters`).toBe(empty);
          }
        }
        field.update({ cols: 40 });
        expect(width(), "cols={40}").toBeGreaterThan(empty * 1.5);
      },
      status: "holds",
    },
    {
      id: "Textarea.autosize.narrow-place",
      says: "an autosize textarea is no wider than a place narrower than its columns",
      about: "prop autosize",
      fixture: autosize({ style: { width: "150px" } }),
      assert: (field) => {
        const width = () => areaOf(field).getBoundingClientRect().width;
        expect(width(), "in 150px").toBe(150);
        field.update({ style: { width: "300px" }, cols: 40 });
        expect(width(), "cols={40} in 300px").toBe(300);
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
      says: "with autosize the rows attribute is minRows, 1 with none or 0, or the rows given, and the text decides the height",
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
        field.update({ minRows: 0 });
        expect(rows(), "minRows={0}").toBe("1");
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
        field.update({ bottomSectionPointerEvents: "all" });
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
      id: "Textarea.bottom-section.pointer-events",
      says: "a press on the bottom section goes to the textarea unless bottomSectionPointerEvents says otherwise",
      about: "prop bottomSectionPointerEvents",
      fixture: textarea({ bottomSection: "0/500" }),
      assert: (field) => {
        const section = field.at({ part: "bottomSection" });
        const pressedAt = () => {
          const { left, top } = section.getBoundingClientRect();
          return document.elementFromPoint(left + 4, top + 4);
        };
        expect(computed(section, "pointer-events"), "with no prop").toBe("none");
        expect(pressedAt(), "the textarea is under it").toBe(areaOf(field));
        field.update({ bottomSectionPointerEvents: "all" });
        expect(computed(section, "pointer-events"), "given").toBe("all");
        expect(pressedAt(), "the section takes it").toBe(section);
      },
      status: "holds",
    },
    {
      id: "Textarea.bottom-section.props",
      says: "bottomSectionProps name the bottom section inside the border and hear a press that it takes",
      about: "prop bottomSectionProps",
      fixture: textarea({
        bottomSection: "0/500",
        bottomSectionPointerEvents: "all",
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
