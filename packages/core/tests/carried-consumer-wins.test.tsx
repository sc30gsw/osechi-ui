import { createComponent, type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type { OsechiTheme } from "#/src/index.ts";
import { library } from "#/tests/built-library.ts";
import { classesOf, declarationsIn, elementCarrying, valuesOf } from "#/tests/markup.ts";

function under(theme: OsechiTheme, children: () => JSX.Element): string {
  return renderToString(() =>
    createComponent(library.OsechiProvider, {
      theme,
      get children() {
        return children();
      },
    }),
  );
}

function styleOf(html: string, stable: string): Record<string, string> {
  return Object.fromEntries(declarationsIn(valuesOf(elementCarrying(html, stable), "style")[0]));
}

function classesOn(html: string, stable: string): string[] {
  return classesOf(elementCarrying(html, stable));
}

function themeOf(name: string, entry: unknown): OsechiTheme {
  return Object({ components: { [name]: entry } });
}

function themesOf(first: OsechiTheme, second: OsechiTheme): OsechiTheme {
  return Object({
    components: {
      ...first.components,
      ...second.components,
    },
  });
}

const contentTheme = themeOf("ModalContent", {
  classes: { root: "theme-content" },
  styles: { root: { color: "red", "--from": "theme" } },
  vars: () => ({ root: { "--carried": "theme" } }),
});

test("a consumer's styles, vars and classes on Modal or Modal.Root beat a theme entry for ModalContent", () => {
  const fromModal = under(contentTheme, () =>
    createComponent(library.Modal, {
      withinPortal: false,
      label: "Label",
      opened: true,
      classes: { content: "from-modal" },
      styles: { content: { color: "blue", "--from": "modal" } },
      vars: () => ({ content: { "--carried": "modal" } }),
      children: "Body",
    }),
  );
  const fromRoot = under(contentTheme, () =>
    createComponent(library.ModalRoot, {
      withinPortal: false,
      opened: true,
      classes: { content: "from-root" },
      styles: { content: { color: "green", "--from": "root" } },
      vars: () => ({ content: { "--carried": "root" } }),
      get children() {
        return createComponent(library.ModalContent, { children: "Body" });
      },
    }),
  );

  expect(classesOn(fromModal, "osechi-ModalContent-root").indexOf("theme-content")).toBeLessThan(
    classesOn(fromModal, "osechi-ModalContent-root").indexOf("from-modal"),
  );
  expect(styleOf(fromModal, "osechi-ModalContent-root")).toMatchObject({
    color: "blue",
    "--from": "modal",
    "--carried": "modal",
  });
  expect(classesOn(fromRoot, "osechi-ModalContent-root").indexOf("theme-content")).toBeLessThan(
    classesOn(fromRoot, "osechi-ModalContent-root").indexOf("from-root"),
  );
  expect(styleOf(fromRoot, "osechi-ModalContent-root")).toMatchObject({
    color: "green",
    "--from": "root",
    "--carried": "root",
  });
});

test("a consumer's styles, vars and classes on Tabs beat a theme entry for TabsTab", () => {
  const html = under(
    themeOf("TabsTab", {
      classes: { root: "theme-tab" },
      styles: { root: { color: "red", "--from": "theme" } },
      vars: () => ({ root: { "--carried": "theme" } }),
    }),
    () =>
      createComponent(library.Tabs, {
        defaultValue: "a",
        classes: { tab: "from-tabs" },
        styles: { tab: { color: "blue", "--from": "tabs" } },
        vars: () => ({ tab: { "--carried": "tabs" } }),
        get children() {
          return [
            createComponent(library.TabsList, {
              get children() {
                return createComponent(library.TabsTab, { value: "a", children: "A" });
              },
            }),
            createComponent(library.TabsPanel, { value: "a", children: "P" }),
          ];
        },
      }),
  );

  expect(classesOn(html, "osechi-TabsTab-root").indexOf("theme-tab")).toBeLessThan(
    classesOn(html, "osechi-TabsTab-root").indexOf("from-tabs"),
  );
  expect(styleOf(html, "osechi-TabsTab-root")).toMatchObject({
    color: "blue",
    "--from": "tabs",
    "--carried": "tabs",
  });
});

test("a consumer's styles, vars and classes on Accordion beat a theme entry for AccordionItem", () => {
  const html = under(
    themeOf("AccordionItem", {
      classes: { root: "theme-item" },
      styles: { root: { color: "red", "--from": "theme" } },
      vars: () => ({ root: { "--carried": "theme" } }),
    }),
    () =>
      createComponent(library.Accordion, {
        classes: { item: "from-accordion" },
        styles: { item: { color: "blue", "--from": "accordion" } },
        vars: () => ({ item: { "--carried": "accordion" } }),
        get children() {
          return createComponent(library.AccordionItem, {
            value: "first",
            get children() {
              return createComponent(library.AccordionControl, { children: "Label" });
            },
          });
        },
      }),
  );

  expect(classesOn(html, "osechi-AccordionItem-root").indexOf("theme-item")).toBeLessThan(
    classesOn(html, "osechi-AccordionItem-root").indexOf("from-accordion"),
  );
  expect(styleOf(html, "osechi-AccordionItem-root")).toMatchObject({
    color: "blue",
    "--from": "accordion",
    "--carried": "accordion",
  });
});

test("a theme entry for ModalContent beats a theme entry for Modal on the content", () => {
  const html = under(
    themesOf(
      themeOf("Modal", {
        classes: { content: "theme-modal" },
        styles: { content: { color: "red", "--from": "modal" } },
        vars: () => ({ content: { "--carried": "modal" } }),
      }),
      themeOf("ModalContent", {
        classes: { root: "theme-content" },
        styles: { root: { color: "blue", "--from": "content" } },
        vars: () => ({ root: { "--carried": "content" } }),
      }),
    ),
    () =>
      createComponent(library.Modal, {
        withinPortal: false,
        opened: true,
        label: "Label",
        children: "Body",
      }),
  );

  expect(classesOn(html, "osechi-ModalContent-root")).toContain("theme-modal");
  expect(classesOn(html, "osechi-ModalContent-root")).toContain("theme-content");
  expect(styleOf(html, "osechi-ModalContent-root")).toMatchObject({
    color: "blue",
    "--from": "content",
    "--carried": "content",
  });
  expect(html.includes("wrappedTheme")).toBe(false);
});

test("a theme entry for InputLabel beats a theme entry for TextInput on the label", () => {
  const html = under(
    themesOf(
      themeOf("TextInput", {
        classes: { label: "theme-text" },
        styles: { label: { color: "red", "--from": "text" } },
        vars: () => ({ label: { "--carried": "text" } }),
      }),
      themeOf("InputLabel", {
        classes: { root: "theme-label" },
        styles: { root: { color: "blue", "--from": "label" } },
        vars: () => ({ root: { "--carried": "label" } }),
      }),
    ),
    () => createComponent(library.TextInput, { label: "Name" }),
  );

  expect(classesOn(html, "osechi-InputLabel-root")).toContain("theme-text");
  expect(classesOn(html, "osechi-InputLabel-root")).toContain("theme-label");
  expect(styleOf(html, "osechi-InputLabel-root")).toMatchObject({
    color: "blue",
    "--from": "label",
    "--carried": "label",
  });
  expect(html.includes("wrappedTheme")).toBe(false);
});

test("TextInput keeps the aria-label its attributes give the input when its own aria-label prop is undefined, and a written prop beats it", () => {
  const labelOf = (label: string | undefined) => {
    const html = renderToString(() =>
      createComponent(library.TextInput, {
        "aria-label": label,
        attributes: { input: { "aria-label": "From attributes" } },
      }),
    );
    return valuesOf(elementCarrying(html, "osechi-TextInput-input"), "aria-label");
  };

  expect(labelOf(undefined)).toEqual(["From attributes"]);
  expect(labelOf("From the prop")).toEqual(["From the prop"]);
});

test.each([
  ["no attributes", undefined],
  ["carried attributes of another name", { input: { "data-carried": "a" } }],
])("an element given to the component of an InputBase with %s is created once", (_, attributes) => {
  let created = 0;
  const Trigger = (props: { icon?: JSX.Element }) => <button type="button">{props.icon}</button>;
  const Icon = () => {
    created += 1;
    return <i />;
  };
  renderToString(() => (
    <library.InputBase component={Trigger} attributes={attributes} icon={<Icon />} />
  ));

  expect(created).toBe(1);
});
