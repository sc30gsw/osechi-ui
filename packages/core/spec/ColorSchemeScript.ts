import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Reference } from "#/spec/format.ts";

const reference = {
  props: ["defaultColorScheme", "forceColorScheme", "localStorageKey", "nonce"],
  parts: [],
  variables: [],
  exports: ["osechiHtmlProps"],
} as const satisfies Reference;

const attribute = "data-osechi-color-scheme";
const marker = "data-osechi-script";
const libraryKey = "osechi-color-scheme-value";
const storageKey = "osechi-spec-color-scheme";
const awkwardKey = `a"b'c\\d</script><b>spilled</b>`;

type Page = {
  readonly stored?: Readonly<Record<string, string>>;
  readonly prefersDark?: boolean;
  readonly throws?: "storage" | "media";
};

type Loaded = {
  readonly scheme: string | null;
  readonly globals: readonly string[];
  readonly body: string;
};

function loaded(
  script: HTMLElement,
  { stored = {}, prefersDark = false, throws }: Page = {},
): Loaded {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  try {
    const { contentWindow: view, contentDocument: page } = frame;
    if (view === null || page === null) throw new Error("the frame that loads the page has none");
    Object.defineProperty(view, "localStorage", {
      get: () => {
        if (throws === "storage") throw new DOMException("denied", "SecurityError");
        return { getItem: (key: string) => stored[key] ?? null };
      },
    });
    Reflect.set(view, "matchMedia", (query: string) => {
      if (throws === "media") throw new Error("no media queries");
      return { matches: query === "(prefers-color-scheme: dark)" && prefersDark };
    });
    const before = Object.keys(view);
    page.open();
    page.write(`<!doctype html><html><head>${script.outerHTML}</head><body></body></html>`);
    page.close();
    return {
      scheme: page.documentElement.getAttribute(attribute),
      globals: Object.keys(view).filter((name) => !before.includes(name)),
      body: page.body.innerHTML,
    };
  } finally {
    frame.remove();
  }
}

const script = (props: Props = {}) =>
  unbuilt("ColorSchemeScript", { localStorageKey: storageKey, ...props });

const inProviderWithNonce = (props: Props): Fixture => ({
  ...script(props),
  provider: { props: { getStyleNonce: () => "page-nonce" } },
});

const nonceOf = (root: HTMLElement) => (root instanceof HTMLScriptElement ? root.nonce : undefined);

export const colorSchemeScriptSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "ColorSchemeScript.default.scheme",
      says: "with nothing stored, the script writes defaultColorScheme on <html> as data-osechi-color-scheme",
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "dark" }),
      assert: ({ root, update }) => {
        expect(root.localName, "the element").toBe("script");
        expect(loaded(root).scheme, "dark").toBe("dark");
        update({ defaultColorScheme: "light" });
        expect(loaded(root, { prefersDark: true }).scheme, "light").toBe("light");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.default.auto",
      says: "with nothing stored, a defaultColorScheme of auto writes the scheme the system prefers",
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "auto" }),
      assert: ({ root }) => {
        expect(loaded(root, { prefersDark: true }).scheme, "a dark system").toBe("dark");
        expect(loaded(root, { prefersDark: false }).scheme, "a light system").toBe("light");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.default.unset",
      says: "with nothing stored and no defaultColorScheme, the script writes light, whatever the system prefers",
      about: "prop defaultColorScheme",
      fixture: script(),
      assert: ({ root }) => {
        expect(loaded(root, { prefersDark: true }).scheme, "a dark system").toBe("light");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.default.invalid",
      says: "a defaultColorScheme that is not a scheme counts as light",
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "sepia" }),
      assert: ({ root }) => {
        expect(loaded(root, { prefersDark: true }).scheme, "sepia").toBe("light");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.force.wins",
      says: "forceColorScheme wins over the scheme stored and the default",
      about: "prop forceColorScheme",
      fixture: script({ defaultColorScheme: "dark", forceColorScheme: "light" }),
      assert: ({ root, update }) => {
        const stored = { [storageKey]: "dark" };
        expect(loaded(root, { stored }).scheme, "light over a stored dark").toBe("light");
        update({ defaultColorScheme: "light", forceColorScheme: "dark" });
        expect(loaded(root, { stored: { [storageKey]: "light" } }).scheme, "dark").toBe("dark");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.force.invalid",
      says: "a forceColorScheme that is not a scheme forces nothing",
      about: "prop forceColorScheme",
      fixture: script({ forceColorScheme: "sepia" }),
      assert: ({ root }) => {
        expect(loaded(root, { stored: { [storageKey]: "dark" } }).scheme, "sepia").toBe("dark");
      },
      status: "holds",
      decision: "Q510",
    },
    {
      id: "ColorSchemeScript.storage.stored",
      says: "the scheme stored under localStorageKey wins over the default, and a stored auto follows the system",
      about: "prop localStorageKey",
      fixture: script({ defaultColorScheme: "light" }),
      assert: ({ root, update }) => {
        const page = (scheme: string, prefersDark = false) =>
          loaded(root, { stored: { [storageKey]: scheme }, prefersDark }).scheme;
        expect(page("dark"), "a stored dark").toBe("dark");
        expect(page("auto", true), "a stored auto under a dark system").toBe("dark");
        update({ defaultColorScheme: "dark" });
        expect(page("light"), "a stored light").toBe("light");
        expect(page("auto"), "a stored auto under a light system").toBe("light");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.storage.invalid",
      says: "a stored value that is not a scheme counts as nothing stored",
      about: "prop localStorageKey",
      fixture: script({ defaultColorScheme: "dark" }),
      assert: ({ root }) => {
        for (const value of ["Light", "", "sepia"]) {
          expect(loaded(root, { stored: { [storageKey]: value } }).scheme, value).toBe("dark");
        }
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.storage.key",
      says: "the script reads the key localStorageKey gives, and without one the key the provider's own manager uses",
      about: "prop localStorageKey",
      fixture: script(),
      assert: ({ root, update }) => {
        const stored = { [storageKey]: "dark" };
        expect(loaded(root, { stored }).scheme, "its own key").toBe("dark");
        update({ localStorageKey: undefined });
        expect(loaded(root, { stored }).scheme, "another key").toBe("light");
        expect(loaded(root, { stored: { [libraryKey]: "dark" } }).scheme, libraryKey).toBe("dark");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.storage.throws",
      says: "a storage that throws when it is read counts as nothing stored",
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "dark" }),
      assert: ({ root }) => {
        expect(loaded(root, { throws: "storage" }).scheme, "a blocked storage").toBe("dark");
      },
      status: "holds",
      decision: "Q510",
    },
    {
      id: "ColorSchemeScript.storage.key-escaped",
      says: "a localStorageKey with a quote, a backslash or </script> is read as it is written, and the script stays one element",
      about: "prop localStorageKey",
      fixture: script({ localStorageKey: awkwardKey }),
      assert: ({ root }) => {
        const { scheme, body } = loaded(root, { stored: { [awkwardKey]: "dark" } });
        expect(scheme, "the stored scheme").toBe("dark");
        expect(body, "what the script left in the page").toBe("");
      },
      status: "holds",
      decision: "Q510",
    },
    {
      id: "ColorSchemeScript.system.throws",
      says: "a matchMedia that throws leaves auto on <html>, which the stylesheet resolves",
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "auto" }),
      assert: ({ root }) => {
        expect(loaded(root, { throws: "media" }).scheme, "no media queries").toBe("auto");
      },
      status: "holds",
      decision: "Q510",
    },
    {
      id: "ColorSchemeScript.script.no-globals",
      says: "the script leaves no variable on the page's window",
      about: "prop defaultColorScheme",
      fixture: script({ defaultColorScheme: "auto" }),
      assert: ({ root, update }) => {
        expect(loaded(root).globals, "from the storage").toEqual([]);
        update({ forceColorScheme: "dark" });
        expect(loaded(root).globals, "forced").toEqual([]);
      },
      status: "holds",
      decision: "Q510",
    },
    {
      id: "ColorSchemeScript.root.marker",
      says: "the script carries data-osechi-script, by which a page finds it, whatever the caller gives for it",
      about: "every part",
      fixture: script(),
      assert: ({ root, update }) => {
        expect(root.getAttribute(marker), marker).toBe("");
        update({ [marker]: "given" });
        expect(root.getAttribute(marker), "beside the caller's").toBe("");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.root.others",
      says: "an attribute the component does not read lands on the script, and its own props do not",
      about: "every part",
      fixture: script({ id: "scheme", "data-given": "given", defaultColorScheme: "dark" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("scheme");
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttributeNames().sort(), "every attribute").toEqual(
          ["data-given", marker, "id"].sort(),
        );
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.root.children",
      says: "the script holds its own text only, whatever children, innerHTML or textContent it is given",
      about: "every part",
      fixture: script({
        children: "children()",
        innerHTML: "innerHTML()",
        textContent: "textContent()",
      }),
      assert: ({ root }) => {
        expect(root.textContent, "the text").not.toMatch(
          /children\(\)|innerHTML\(\)|textContent\(\)/,
        );
        expect(loaded(root).scheme, "the scheme it writes").toBe("light");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.nonce.own",
      says: "nonce goes on the script, over the provider's",
      about: "prop nonce",
      fixture: inProviderWithNonce({ nonce: "own-nonce" }),
      assert: ({ root }) => {
        expect(nonceOf(root), "nonce").toBe("own-nonce");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.nonce.provider",
      says: "with no nonce of its own, the script takes the one the provider's getStyleNonce gives",
      about: "prop nonce",
      fixture: inProviderWithNonce({}),
      assert: ({ root }) => {
        expect(nonceOf(root), "nonce").toBe("page-nonce");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.nonce.none",
      says: "nonce={false} leaves the script with no nonce, also inside a provider that has one",
      about: "prop nonce",
      fixture: inProviderWithNonce({ nonce: false }),
      assert: ({ root }) => {
        expect(root.hasAttribute("nonce"), "nonce").toBe(false);
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.nonce.blank",
      says: "an empty or blank nonce counts as none given",
      about: "prop nonce",
      fixture: inProviderWithNonce({ nonce: "" }),
      assert: ({ root, update }) => {
        expect(nonceOf(root), "empty").toBe("page-nonce");
        update({ nonce: " " });
        expect(nonceOf(root), "blank").toBe("page-nonce");
      },
      status: "holds",
    },
    {
      id: "ColorSchemeScript.html-props.scheme",
      says: 'the library exports osechiHtmlProps, which give <html> data-osechi-color-scheme="light" and nothing else',
      about: "export osechiHtmlProps",
      fixture: fixture("ColorSchemeScript", {}),
      assert: ({ exports }) => {
        expect(exports.osechiHtmlProps, "osechiHtmlProps").toEqual({ [attribute]: "light" });
      },
      status: "holds",
    },
  ],
};
