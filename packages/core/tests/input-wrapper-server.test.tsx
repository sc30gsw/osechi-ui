import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Input, TextInput } from "#/dist/index.js";
import { compiledClassesOf } from "#/tests/built-library.ts";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

function rendered(inputs: number): string {
  return renderToString(() =>
    createComponent(Input.Wrapper, {
      label: "Email",
      description: "Work mail",
      error: "Bad",
      required: true,
      get children() {
        return Array.from({ length: inputs }, (_, at) =>
          createComponent(Input, { "aria-label": `Input ${at}` }),
        );
      },
    }),
  );
}

function attribute(html: string, tag: string, name: string, at = 0) {
  const element = elementsOf(html).filter((each) => each.tag === tag)[at];
  if (element === undefined) throw new Error(`No ${tag} at ${at}: ${html}`);
  return valuesOf(element, name)[0];
}

test("the server gives the wrapper's id, label and messages to the Input it renders unconditionally", () => {
  const html = rendered(1);
  const id = attribute(html, "input", "id");
  expect(typeof id === "string" && id !== "").toBe(true);
  expect(attribute(html, "label", "for")).toBe(id);
  expect(attribute(html, "input", "aria-describedby")).toBe(`${id}-error ${id}-description`);
  expect(html).toContain(`id="${id}-description"`);
  expect(html).toContain(`id="${id}-error"`);
  expect(attribute(html, "input", "aria-required")).toBe("true");
});

test("on the server, only the first Input created under a wrapper takes its id and messages", () => {
  const html = rendered(2);
  const id = attribute(html, "input", "id");
  expect(attribute(html, "label", "for")).toBe(id);
  expect(attribute(html, "input", "id", 1)).toBeUndefined();
  expect(attribute(html, "input", "aria-describedby", 1)).toBeUndefined();
});

test("on the server, an Input.ClearButton in an Input's section takes the Input's size, and keeps its own", () => {
  const button = (size?: string) =>
    renderToString(() =>
      createComponent(Input, {
        "aria-label": "Search",
        size: "lg",
        get rightSection() {
          return createComponent(Input.ClearButton, {
            "aria-label": "Clear",
            ...(size === undefined ? {} : { size }),
          });
        },
      }),
    );
  expect(attribute(button(), "button", "data-size")).toBe("lg");
  expect(attribute(button("xs"), "button", "data-size")).toBe("xs");
});

function compiledClassesOfEach(...components: string[]): string[] {
  return components.flatMap((name) => Object.values(compiledClassesOf(name)).flat());
}

const messageClasses = compiledClassesOfEach(
  "InputLabel",
  "InputDescription",
  "InputError",
  "InputSuccess",
);
const inputAndMessageClasses = [...compiledClassesOfEach("Input"), ...messageClasses];

function carriedCompiledClassesIn(html: string, compiled: string[]): string[] {
  return elementsOf(html)
    .flatMap((element) => valuesOf(element, "class").flatMap((value) => String(value).split(" ")))
    .filter((name) => compiled.includes(name));
}

test("TextInput with unstyled drops the compiled classes of the Input, label and messages it renders", () => {
  const html = (unstyled: boolean) =>
    renderToString(() =>
      createComponent(TextInput, {
        unstyled,
        label: "Email",
        description: "Work mail",
        error: "Bad",
      }),
    );

  expect(carriedCompiledClassesIn(html(false), inputAndMessageClasses)).not.toEqual([]);
  expect(carriedCompiledClassesIn(html(true), inputAndMessageClasses)).toEqual([]);
});

test("Input.Wrapper with unstyled drops the compiled classes of the label and messages it renders", () => {
  const html = (unstyled: boolean) =>
    renderToString(() =>
      createComponent(Input.Wrapper, {
        unstyled,
        label: "Email",
        description: "Work mail",
        error: "Bad",
      }),
    );

  expect(carriedCompiledClassesIn(html(false), messageClasses)).not.toEqual([]);
  expect(carriedCompiledClassesIn(html(true), messageClasses)).toEqual([]);
});
