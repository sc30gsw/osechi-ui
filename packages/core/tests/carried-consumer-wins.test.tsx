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

const contentTheme: OsechiTheme = {
  components: {
    ModalContent: {
      classes: { root: "theme-content" },
      styles: { root: { color: "red", "--from": "theme" } },
      vars: () => ({ root: { "--carried": "theme" } }),
    },
  },
};

test("a consumer's styles, vars and classes on Modal or Modal.Root beat a theme entry for ModalContent", () => {
  const fromModal = under(contentTheme, () =>
    createComponent(library.Modal, {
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
    {
      components: {
        TabsTab: {
          classes: { root: "theme-tab" },
          styles: { root: { color: "red", "--from": "theme" } },
          vars: () => ({ root: { "--carried": "theme" } }),
        },
      },
    },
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
    {
      components: {
        AccordionItem: {
          classes: { root: "theme-item" },
          styles: { root: { color: "red", "--from": "theme" } },
          vars: () => ({ root: { "--carried": "theme" } }),
        },
      },
    },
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
