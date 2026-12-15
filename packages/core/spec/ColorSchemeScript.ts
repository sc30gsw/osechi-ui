import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";

const reference = {
  props: ["defaultColorScheme", "forceColorScheme", "localStorageKey", "nonce"],
  parts: [],
  variables: [],
  exports: ["osechiHtmlProps"],
} as const satisfies Reference;

const attribute = "data-osechi-color-scheme";
const storageKey = "osechi-spec-color-scheme";

function schemeAfterRunning(script: HTMLElement, stored?: string): string | null {
  const html = document.documentElement;
  const before = html.getAttribute(attribute);
  if (stored === undefined) localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, stored);
  try {
    const run = document.createElement("script");
    run.textContent = script.textContent;
    document.head.append(run);
    run.remove();
    return html.getAttribute(attribute);
  } finally {
    localStorage.removeItem(storageKey);
    if (before === null) html.removeAttribute(attribute);
    else html.setAttribute(attribute, before);
  }
}

const script = (props: Props) =>
  unbuilt("ColorSchemeScript", { localStorageKey: storageKey, ...props });

export const colorSchemeScriptSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: 'with nothing stored, the script writes defaultColorScheme on <html> as data-osechi-color-scheme, and "light" for a value that is not a scheme',
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "dark" }),
      assert: ({ root, update }) => {
        expect(root.localName, "the element").toBe("script");
        expect(schemeAfterRunning(root), "defaultColorScheme").toBe("dark");
        update({ defaultColorScheme: "sepia" });
        expect(schemeAfterRunning(root), "a value that is not a scheme").toBe("light");
      },
      status: "holds",
    },
    {
      says: "forceColorScheme wins over the scheme stored and the default",
      about: "prop forceColorScheme",
      fixture: script({ defaultColorScheme: "dark", forceColorScheme: "light" }),
      assert: ({ root }) => {
        expect(schemeAfterRunning(root, "dark"), "forceColorScheme").toBe("light");
      },
      status: "holds",
    },
    {
      says: "the scheme stored under localStorageKey wins over the default",
      about: "prop localStorageKey",
      fixture: script({ defaultColorScheme: "light" }),
      assert: ({ root }) => {
        expect(schemeAfterRunning(root, "dark"), "the stored scheme").toBe("dark");
      },
      status: "holds",
    },
    {
      says: "nonce goes on the script",
      about: "prop nonce",
      fixture: script({ nonce: "spec-nonce" }),
      assert: ({ root }) => {
        expect(root instanceof HTMLScriptElement ? root.nonce : "", "nonce").toBe("spec-nonce");
      },
      status: "holds",
    },
    {
      says: "the script carries data-osechi-script, by which a page finds it",
      about: "prop defaultColorScheme",
      fixture: fixture("ColorSchemeScript", {}),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-osechi-script"), "data-osechi-script").toBe(true);
      },
      status: {
        until: "ColorSchemeScript 2",
        fails: "data-osechi-script: expected false to be true",
      },
    },
    {
      says: 'the library exports osechiHtmlProps, which give <html> data-osechi-color-scheme="light"',
      about: "export osechiHtmlProps",
      fixture: fixture("ColorSchemeScript", {}),
      assert: ({ exports }) => {
        expect(Reflect.get(Object(exports.osechiHtmlProps), attribute), "osechiHtmlProps").toBe(
          "light",
        );
      },
      status: {
        until: "ColorSchemeScript 4",
        fails: "osechiHtmlProps: expected undefined to be 'light'",
      },
    },
  ],
};
