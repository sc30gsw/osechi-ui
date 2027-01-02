import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createTheme, Input, OsechiProvider, TextInput } from "#/dist/index.js";
import { compiledClassesOf } from "#/tests/built-library.ts";
import { elementsOf, valuesInAnyCase, valuesOf } from "#/tests/markup.ts";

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

test.each(["ARIA-DESCRIBEDBY", "Aria-Describedby", "aria-describedby"])(
  "on the server, an Input under a wrapper takes the aria-describedby it is given as %s over the wrapper's, once",
  (key) => {
    const html = renderToString(() =>
      createComponent(Input.Wrapper, {
        label: "Email",
        error: "Bad",
        get children() {
          return createComponent(Input, { [key]: "own-help" });
        },
      }),
    );
    const input = elementsOf(html).find((each) => each.tag === "input");

    expect(input === undefined ? [] : valuesInAnyCase(input, "aria-describedby")).toEqual([
      "own-help",
    ]);
  },
);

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

test("a function of the theme or of the app reads the size that Input.Wrapper gives a label or a message, and a size of their own wins", () => {
  const themed = "InputLabel";
  const classes = (_: unknown, { size }: { readonly size?: unknown }) => ({
    root: `seen-${String(size)}`,
  });
  const theme = createTheme({
    components: { [themed]: Input.Label.extend({ defaultProps: { size: "xs" } }) },
  });
  const sizesSeen = (size?: string) =>
    elementsOf(
      renderToString(() =>
        createComponent(OsechiProvider, {
          theme,
          get children() {
            return createComponent(Input.Wrapper, {
              size: "xl",
              get children() {
                return [Input.Label, Input.Description, Input.Error, Input.Success].map((Part) =>
                  createComponent(Part, { size, classes, children: "Text" }),
                );
              },
            });
          },
        }),
      ),
    )
      .flatMap((element) => valuesOf(element, "class"))
      .flatMap((given) => /(?<=seen-)\S+/.exec(String(given)) ?? []);
  expect(sizesSeen()).toEqual(["xl", "xl", "xl", "xl"]);
  expect(sizesSeen("sm")).toEqual(["sm", "sm", "sm", "sm"]);
});

test("an Input.Error with size null sets no size of its own", () => {
  const styleOf = (size: string | null) =>
    attribute(
      renderToString(() =>
        createComponent(Input.Error, { size, children: "Bad" } as Parameters<
          typeof Input.Error
        >[0]),
      ),
      "p",
      "style",
    );
  expect(styleOf("xl")).toContain("input-error-size:");
  expect(styleOf(null)).toBeUndefined();
});
