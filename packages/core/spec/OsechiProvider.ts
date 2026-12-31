import { expect, vi } from "vite-plus/test";
import { computed, exportedFunction, fixture } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, PropsOf, Reference, Rendered } from "#/spec/format.ts";

const reference = {
  props: [
    "children",
    "classNamesPrefix",
    "colorSchemeManager",
    "cssVariablesResolver",
    "cssVariablesSelector",
    "defaultColorScheme",
    "env",
    "forceColorScheme",
    "getRootElement",
    "getStyleNonce",
    "inherit",
    "theme",
    "withCssVariables",
    "withStaticClasses",
  ],
  parts: [],
  variables: [],
  exports: [
    "createColorScheme",
    "createComputedColorScheme",
    "createEnv",
    "localStorageColorSchemeManager",
  ],
} as const satisfies Reference;

const schemeAttribute = "data-osechi-color-scheme";
const schemeRootMark = "data-spec-scheme-root";
const storageKey = "osechi-color-scheme-value";
const stoppedTransitions = 'style[data-osechi-rules="transition-stop"]';

type ProviderProps = PropsOf<"OsechiProvider">;
type Scheme = NonNullable<ProviderProps["defaultColorScheme"]>;
type Manager = NonNullable<ProviderProps["colorSchemeManager"]>;
type Theme = NonNullable<ProviderProps["theme"]>;
type Controls = {
  readonly colorScheme: () => Scheme;
  readonly setColorScheme: (scheme: Scheme) => void;
  readonly toggleColorScheme: () => void;
  readonly clearColorScheme: () => void;
};

function schemeRoot(): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[${schemeRootMark}]`);
  if (found === null) throw new Error("The provider under test holds no element for its scheme.");
  return found;
}

function schemeRootOnceMounted(): HTMLElement | undefined {
  return document.querySelector<HTMLElement>(`[${schemeRootMark}]`) ?? undefined;
}

function provider(props: ProviderProps): Fixture {
  return fixture("OsechiProvider", { getRootElement: schemeRootOnceMounted, ...props }, [
    fixture("Box", { [schemeRootMark]: "", p: "sm", m: "md" }, "Content"),
  ]);
}

function insideAThemed(inner: ProviderProps): Fixture {
  return fixture(
    "OsechiProvider",
    {
      getRootElement: schemeRootOnceMounted,
      colorSchemeManager: inMemory("dark").manager,
      getStyleNonce: () => "spec-nonce",
      env: "test",
      cssVariablesSelector: "[data-spec-outer]",
      theme: {
        primaryColor: "grape",
        defaultRadius: "9px",
        spacing: { sm: "3px", md: "5px" },
        components: { Box: { defaultProps: { "data-outer": "" } } },
      },
    },
    [
      fixture("Box", { "data-spec-outer": "", p: "sm", m: "md" }, [
        fixture("OsechiProvider", inner, [
          fixture(
            "Box",
            {
              [schemeRootMark]: "",
              p: "sm",
              m: "md",
              style: (theme: Theme) => ({
                "--spec-merged": `${theme.primaryColor} ${theme.spacing?.sm} ${theme.spacing?.md}`,
              }),
            },
            "Content",
          ),
        ]),
      ]),
    ],
  );
}

function inMemory(first?: Scheme) {
  let held = first;
  let told: ((scheme: Scheme) => void) | undefined;
  const manager: Manager = {
    get: (fallback) => held ?? fallback,
    set: (scheme) => {
      held = scheme;
    },
    clear: () => {
      held = undefined;
    },
    subscribe: (onUpdate) => {
      told = onUpdate;
    },
    unsubscribe: () => {
      told = undefined;
    },
  };
  return { manager, held: () => held, tell: (scheme: Scheme) => told?.(scheme) };
}

const told = inMemory();

function managerFrom(exports: Rendered["exports"], options: { key?: string } = {}): Manager {
  return exportedFunction(exports, "localStorageColorSchemeManager")(options) as Manager;
}

function controlsOf(
  { exports, inside }: Pick<Rendered, "exports" | "inside">,
  options?: { readonly keepTransitions?: boolean },
) {
  return inside(() => ({
    ...(exportedFunction(exports, "createColorScheme")(options) as Controls),
    computedColorScheme: exportedFunction(exports, "createComputedColorScheme")() as () => Scheme,
  }));
}

async function writes(scheme: string, when: string): Promise<void> {
  await expect
    .poll(() => schemeRoot().getAttribute(schemeAttribute), { message: when })
    .toBe(scheme);
}

function stopsSeen(container: HTMLElement) {
  const nonces: string[] = [];
  const watch = new MutationObserver((changes) => {
    for (const added of changes.flatMap(({ addedNodes }) => [...addedNodes])) {
      if (added instanceof HTMLStyleElement && added.matches(stoppedTransitions)) {
        nonces.push(added.nonce);
      }
    }
  });
  watch.observe(container, { childList: true, subtree: true });
  return { nonces, [Symbol.dispose]: () => watch.disconnect() };
}

function inStorage(key: string, value?: string) {
  if (value === undefined) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  return { [Symbol.dispose]: () => localStorage.removeItem(key) };
}

function storedByAnotherPage(key: string, newValue: string | null): void {
  if (newValue === null) localStorage.removeItem(key);
  else localStorage.setItem(key, newValue);
  window.dispatchEvent(new StorageEvent("storage", { key, newValue, storageArea: localStorage }));
}

export const osechiProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "OsechiProvider.scheme.attribute",
      says: "the provider writes its scheme on its root element as data-osechi-color-scheme",
      about: "prop defaultColorScheme",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ container }) => {
        const root = container.closest("[data-osechi-color-scheme]");
        expect(root?.getAttribute("data-osechi-color-scheme"), "data-osechi-color-scheme").toBe(
          "dark",
        );
      },
      status: "holds",
      decision: "Q176",
    },
    {
      id: "OsechiProvider.manager.shape",
      says: "localStorageColorSchemeManager takes the reference's shape: get(default) and unsubscribe",
      about: "prop colorSchemeManager",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const create = exports.localStorageColorSchemeManager;
        expect(typeof create, "localStorageColorSchemeManager").toBe("function");
        const manager: unknown = Reflect.apply(Object(create), undefined, [{ key: "osechi-spec" }]);
        expect(typeof Reflect.get(Object(manager), "unsubscribe"), "unsubscribe").toBe("function");
        const get: unknown = Reflect.get(Object(manager), "get");
        expect(Reflect.apply(Object(get), manager, ["dark"]), "get(default)").toBe("dark");
      },
      status: "holds",
      decision: "Q176",
    },
    {
      id: "OsechiProvider.variables.both-schemes",
      says: "cssVariablesResolver variables reach a component below the provider in both schemes",
      about: "prop cssVariablesResolver",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: {
          props: { cssVariablesResolver: () => ({ variables: { "--spec-resolved": "7px" } }) },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-resolved"), "--spec-resolved").toBe("7px");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.variables.light",
      says: "cssVariablesResolver light and dark give the value of the nearest scheme, light in the light scheme",
      about: "prop cssVariablesResolver",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: {
          props: {
            defaultColorScheme: "light",
            cssVariablesResolver: () => ({
              light: { "--spec-scheme": "1px" },
              dark: { "--spec-scheme": "2px" },
            }),
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-scheme"), "--spec-scheme in light").toBe("1px");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.variables.dark",
      says: "cssVariablesResolver light and dark give the value of the nearest scheme, dark in the dark scheme",
      about: "prop cssVariablesResolver",
      fixture: {
        ...fixture("Box", {}, "Content"),
        provider: {
          props: {
            defaultColorScheme: "dark",
            cssVariablesResolver: () => ({
              light: { "--spec-scheme": "1px" },
              dark: { "--spec-scheme": "2px" },
            }),
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "--spec-scheme"), "--spec-scheme in dark").toBe("2px");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.env.test",
      says: 'env="test" gives a Collapse a transition of 0',
      about: "prop env",
      fixture: {
        ...fixture("Collapse", { expanded: true, transitionDuration: 400 }, "Content"),
        provider: { props: { env: "test" } },
      },
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "in the test env").toBe("0s");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.env.default",
      says: 'env="default" keeps a Collapse its own transition',
      about: "prop env",
      fixture: {
        ...fixture("Collapse", { expanded: true, transitionDuration: 400 }, "Content"),
        provider: { props: { env: "default" } },
      },
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "in the default env").toBe("0.4s");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.light",
      says: "a provider given no scheme, with nothing stored, writes light",
      about: "prop defaultColorScheme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: async (rendered) => {
        const { colorScheme, computedColorScheme } = controlsOf(rendered);
        await writes("light", "the attribute");
        expect([colorScheme(), computedColorScheme()], "held, computed").toEqual([
          "light",
          "light",
        ]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.auto",
      says: "defaultColorScheme auto is held as auto and written as the scheme the system prefers",
      about: "prop defaultColorScheme",
      fixture: provider({
        defaultColorScheme: "auto",
        colorSchemeManager: inMemory().manager,
      }),
      assert: async (rendered) => {
        const { colorScheme, computedColorScheme } = controlsOf(rendered);
        const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        await writes(system, "the attribute");
        expect([colorScheme(), computedColorScheme()], "held, computed").toEqual(["auto", system]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.system-changes",
      says: "a provider that holds auto writes the other scheme when the system's preference changes",
      about: "prop defaultColorScheme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: async ({ exports, inside }) => {
        const system = Object.assign(new EventTarget(), { matches: false });
        const media = vi
          .spyOn(window, "matchMedia")
          .mockReturnValue(system as unknown as MediaQueryList);
        const root = document.createElement("div");
        try {
          inside(() =>
            exportedFunction(
              exports,
              "OsechiProvider",
            )({
              defaultColorScheme: "auto",
              colorSchemeManager: inMemory().manager,
              getRootElement: () => root,
            }),
          );
          const written = () => root.getAttribute(schemeAttribute);
          await expect.poll(written, { message: "a light system" }).toBe("light");
          system.matches = true;
          system.dispatchEvent(new Event("change"));
          await expect.poll(written, { message: "a dark system" }).toBe("dark");
        } finally {
          media.mockRestore();
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.scheme.default-changes",
      says: "a new defaultColorScheme is written while nothing is stored",
      about: "prop defaultColorScheme",
      fixture: provider({
        defaultColorScheme: "light",
        colorSchemeManager: inMemory().manager,
      }),
      assert: async ({ update }) => {
        await writes("light", "the first default");
        update({ defaultColorScheme: "dark" });
        await writes("dark", "the next default");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.force.over-stored",
      says: "forceColorScheme is written over the stored scheme and the default, and the stored scheme comes back when it goes",
      about: "prop forceColorScheme",
      fixture: provider({
        defaultColorScheme: "light",
        forceColorScheme: "light",
        colorSchemeManager: inMemory("dark").manager,
      }),
      assert: async ({ update }) => {
        await writes("light", "forced light over a stored dark");
        update({ forceColorScheme: undefined });
        await writes("dark", "no force");
        update({ forceColorScheme: "light" });
        await writes("light", "forced again");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.force.refuses-controls",
      says: "under forceColorScheme no control stores, clears or writes a scheme or stops a transition",
      about: "prop forceColorScheme",
      fixture: provider({
        forceColorScheme: "dark",
      }),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey, "auto");
        const controls = controlsOf(rendered);
        await writes("dark", "forced");
        controls.setColorScheme("light");
        controls.toggleColorScheme();
        controls.clearColorScheme();
        await Promise.resolve();
        expect(rendered.container.querySelector(stoppedTransitions), "the stop").toBeNull();
        expect(localStorage.getItem(storageKey), "stored").toBe("auto");
        await writes("dark", "after the controls");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.controls.set",
      says: "setColorScheme writes the scheme and gives it to the manager",
      about: "export createColorScheme",
      fixture: provider({}),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey);
        const { colorScheme, setColorScheme } = controlsOf(rendered);
        for (const scheme of ["dark", "light", "auto"] as const) {
          setColorScheme(scheme);
          await expect.poll(colorScheme, { message: "held" }).toBe(scheme);
          expect(localStorage.getItem(storageKey), "stored").toBe(scheme);
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.toggle",
      says: "toggleColorScheme stores and writes the other of light and dark than the one written, from auto too",
      about: "export createColorScheme",
      fixture: provider({
        defaultColorScheme: "auto",
      }),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey);
        const { computedColorScheme, toggleColorScheme } = controlsOf(rendered);
        const [first, other] =
          computedColorScheme() === "dark" ? ["dark", "light"] : ["light", "dark"];
        await writes(String(first), "auto");
        toggleColorScheme();
        await writes(String(other), "toggled");
        toggleColorScheme();
        await writes(String(first), "toggled back");
        expect(localStorage.getItem(storageKey), "stored").toBe(first);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.clear",
      says: "clearColorScheme empties the storage and writes the default",
      about: "export createColorScheme",
      fixture: provider({
        defaultColorScheme: "dark",
      }),
      assert: async (rendered) => {
        using _stored = inStorage(storageKey);
        const { clearColorScheme, setColorScheme } = controlsOf(rendered);
        setColorScheme("light");
        await writes("light", "set");
        clearColorScheme();
        await writes("dark", "cleared");
        expect(localStorage.getItem(storageKey), "stored").toBeNull();
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.computed",
      says: "createComputedColorScheme gives the forced scheme over the stored one",
      about: "export createComputedColorScheme",
      fixture: provider({
        forceColorScheme: "dark",
        colorSchemeManager: inMemory("light").manager,
      }),
      assert: async (rendered) => {
        const { computedColorScheme } = controlsOf(rendered);
        await writes("dark", "the attribute");
        expect(computedColorScheme(), "computed").toBe("dark");
        rendered.update({ forceColorScheme: undefined });
        expect(computedColorScheme(), "with no force").toBe("light");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.outside",
      says: "createColorScheme and createComputedColorScheme outside every provider throw an error that names them",
      about: "export createColorScheme",
      fixture: fixture("Box", {}, [fixture("Box", {}, "Content")]),
      assert: ({ exports, inside }) => {
        for (const name of ["createColorScheme", "createComputedColorScheme"]) {
          expect(() => inside(exportedFunction(exports, name)), name).toThrow(name);
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.stops-transitions",
      says: "a change of the scheme turns the page's transitions off, with the provider's nonce, and on again after it is written",
      about: "export createColorScheme",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        getStyleNonce: () => "spec-nonce",
      }),
      assert: async (rendered) => {
        const { setColorScheme } = controlsOf(rendered);
        await writes("light", "first");
        using stops = stopsSeen(rendered.container);
        setColorScheme("dark");
        await writes("dark", "set");
        await expect
          .poll(() => rendered.container.querySelector(stoppedTransitions), {
            message: "after the change",
          })
          .toBeNull();
        expect(stops.nonces, "the nonce of the one stop").toEqual(["spec-nonce"]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.controls.keep-transitions",
      says: "createColorScheme({ keepTransitions: true }) leaves the page's transitions on",
      about: "export createColorScheme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: async (rendered) => {
        const { setColorScheme } = controlsOf(rendered, { keepTransitions: true });
        await writes("light", "first");
        using stops = stopsSeen(rendered.container);
        setColorScheme("dark");
        await writes("dark", "set");
        expect(stops.nonces, "stops seen").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.reads-stored",
      says: "the stored scheme is written over the default",
      about: "prop colorSchemeManager",
      fixture: provider({
        defaultColorScheme: "light",
        colorSchemeManager: inMemory("dark").manager,
      }),
      assert: () => writes("dark", "the attribute"),
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.unknown-stored",
      says: "a stored value other than light, dark and auto counts as nothing stored",
      about: "export localStorageColorSchemeManager",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        const manager = managerFrom(exports, { key: "osechi-spec-unknown" });
        for (const value of ["light", "dark", "auto"]) {
          using _stored = inStorage("osechi-spec-unknown", value);
          expect(manager.get("light"), value).toBe(value);
        }
        for (const value of ["Dark", "", "null", "blue"]) {
          using _stored = inStorage("osechi-spec-unknown", value);
          expect(manager.get("dark"), JSON.stringify(value)).toBe("dark");
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.storage-refuses",
      says: "a local storage that throws gives the default, and a set it refuses warns in a development build and still changes the scheme",
      about: "export localStorageColorSchemeManager",
      fixture: provider({
        defaultColorScheme: "dark",
      }),
      assert: async (rendered) => {
        await writes("dark", "first");
        const refuse = () => {
          throw new DOMException("no", "SecurityError");
        };
        const refusals = (["getItem", "setItem", "removeItem"] as const).map((method) =>
          vi.spyOn(Storage.prototype, method).mockImplementation(refuse),
        );
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        try {
          expect(managerFrom(rendered.exports).get("auto"), "get").toBe("auto");
          controlsOf(rendered).setColorScheme("light");
          await writes("light", "set");
          expect(warn, "warnings").toHaveBeenCalledExactlyOnceWith(
            expect.stringContaining(storageKey),
          );
        } finally {
          for (const mocked of [...refusals, warn]) mocked.mockRestore();
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.other-page",
      says: "a scheme that another page stores under the manager's key is written, and one under another key is not",
      about: "export localStorageColorSchemeManager",
      fixture: provider({}),
      assert: async () => {
        using _stored = inStorage(storageKey);
        using _other = inStorage(`${storageKey}-2`);
        await writes("light", "first");
        storedByAnotherPage(storageKey, "dark");
        await writes("dark", "its key");
        storedByAnotherPage(`${storageKey}-2`, "light");
        await Promise.resolve();
        await writes("dark", "another key");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.manager.other-page-removes",
      says: "a stored scheme that another page removes or replaces with an unknown value gives the default",
      about: "export localStorageColorSchemeManager",
      fixture: provider({}),
      assert: async () => {
        using _stored = inStorage(storageKey);
        for (const gone of [null, "blue"]) {
          storedByAnotherPage(storageKey, "dark");
          await writes("dark", "stored");
          storedByAnotherPage(storageKey, gone);
          await writes("light", `then ${gone}`);
        }
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.manager.given",
      says: "a manager given as colorSchemeManager is told of every set and clear, and what it tells is written",
      about: "prop colorSchemeManager",
      fixture: provider({ colorSchemeManager: told.manager }),
      assert: async (rendered) => {
        const { clearColorScheme, setColorScheme } = controlsOf(rendered);
        await writes("light", "first");
        setColorScheme("dark");
        expect(told.held(), "set").toBe("dark");
        await writes("dark", "set");
        clearColorScheme();
        expect(told.held(), "cleared").toBeUndefined();
        await writes("light", "cleared");
        told.tell("dark");
        await writes("dark", "told");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.root.element",
      says: "getRootElement names the element that carries the scheme, one inside the provider too, and <html> keeps its own",
      about: "prop getRootElement",
      fixture: provider({
        defaultColorScheme: "dark",
        colorSchemeManager: inMemory().manager,
      }),
      assert: async () => {
        const page = document.documentElement.getAttribute(schemeAttribute);
        await writes("dark", "the element");
        expect(document.documentElement.getAttribute(schemeAttribute), "<html>").toBe(page);
        expect(page, "<html> before").not.toBe("dark");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.root.none",
      says: "a getRootElement that gives undefined writes the scheme nowhere, and the controls still hold it",
      about: "prop getRootElement",
      fixture: provider({
        defaultColorScheme: "dark",
        getRootElement: () => undefined,
        colorSchemeManager: inMemory().manager,
      }),
      assert: async (rendered) => {
        const { computedColorScheme } = controlsOf(rendered);
        await Promise.resolve();
        expect(computedColorScheme(), "computed").toBe("dark");
        expect(schemeRoot().hasAttribute(schemeAttribute), "the element").toBe(false);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.nested.passes-on",
      says: "a provider inside another with no getRootElement passes the outer scheme and its controls on",
      about: "prop getRootElement",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, colorSchemeManager: inMemory("dark").manager },
        [fixture("OsechiProvider", {}, [fixture("Box", { [schemeRootMark]: "" }, "Content")])],
      ),
      assert: async (rendered) => {
        const { computedColorScheme, setColorScheme } = controlsOf(rendered);
        await writes("dark", "outer");
        expect(computedColorScheme(), "read inside").toBe("dark");
        setColorScheme("light");
        await writes("light", "set inside");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.nested.own-root",
      says: "a provider inside another with a getRootElement has a scheme of its own",
      about: "prop getRootElement",
      fixture: fixture(
        "OsechiProvider",
        {
          getRootElement: () => undefined,
          defaultColorScheme: "light",
          colorSchemeManager: inMemory().manager,
        },
        [provider({ defaultColorScheme: "dark", colorSchemeManager: inMemory().manager })],
      ),
      assert: async (rendered) => {
        await writes("dark", "the inner element");
        expect(controlsOf(rendered).computedColorScheme(), "read inside").toBe("dark");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.nested.refuses-scheme-props",
      says: "a provider inside another given a scheme prop and no getRootElement throws an error that names both",
      about: "prop getRootElement",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: ({ exports, inside }) => {
        const nested = exportedFunction(exports, "OsechiProvider");
        for (const [name, value] of [
          ["defaultColorScheme", "dark"],
          ["forceColorScheme", "dark"],
          ["colorSchemeManager", inMemory().manager],
        ] as const) {
          const given = () => inside(() => nested({ [name]: value }));
          expect(given, name).toThrow(name);
          expect(given, name).toThrow("getRootElement");
        }
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.variables.nearest-scheme",
      says: "light and dark of cssVariablesResolver follow the nearest scheme below the selector, over variables, and nothing is written for the scheme that gives none",
      about: "prop cssVariablesResolver",
      fixture: provider({
        colorSchemeManager: inMemory("dark").manager,
        cssVariablesResolver: () => ({
          variables: { "--spec-both": "1px" },
          light: { "--spec-both": "2px", "--spec-light": "3px" },
          dark: { "--spec-tone": "4px" },
        }),
      }),
      assert: async ({ container }) => {
        await writes("dark", "the scheme");
        const read = (scheme: string, name: string) => {
          const island = document.createElement("div");
          island.setAttribute(schemeAttribute, scheme);
          container.querySelector(`[${schemeRootMark}]`)?.append(island);
          const value = computed(island, name);
          island.remove();
          return value;
        };
        const names = ["--spec-both", "--spec-light", "--spec-tone"];
        expect(
          names.map((name) => read("light", name)),
          "light",
        ).toEqual(["2px", "3px", ""]);
        expect(
          names.map((name) => read("dark", name)),
          "dark",
        ).toEqual(["1px", "", "4px"]);
        expect(
          names.map((name) => computed(schemeRoot(), name)),
          "its own element",
        ).toEqual(["1px", "", "4px"]);
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.variables.selector",
      says: "cssVariablesSelector names what the theme's properties are written on, and nothing outside it has them",
      about: "prop cssVariablesSelector",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        cssVariablesSelector: `[${schemeRootMark}]`,
        cssVariablesResolver: () => ({ variables: { "--spec-scoped": "1px" } }),
      }),
      assert: ({ container }) => {
        expect(computed(schemeRoot(), "--spec-scoped"), "the selected element").toBe("1px");
        expect(computed(container, "--spec-scoped"), "the element around it").toBe("");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.variables.off",
      says: "withCssVariables={false} writes no style, and true writes the theme's and the resolver's properties",
      about: "prop withCssVariables",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        theme: { spacing: { sm: "3px" } },
        cssVariablesResolver: () => ({ variables: { "--spec-off": "1px" } }),
        withCssVariables: false,
      }),
      assert: ({ container, update }) => {
        const found = () => [
          container.querySelectorAll('style[data-osechi-rules="theme"]').length,
          computed(schemeRoot(), "--spec-off"),
          computed(schemeRoot(), "padding-top"),
        ];
        const [, , library] = found();
        expect(library, "the library's own token").not.toBe("3px");
        expect(found(), "off").toEqual([0, "", library]);
        update({ withCssVariables: true });
        expect(found(), "on").toEqual([1, "1px", "3px"]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.variables.guard",
      says: "a theme value that would end its declaration, open a bracket it does not close or break out of the style is left out, and the ones after it stay",
      about: "prop theme",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: ({ update }) => {
        const shown = () => computed(schemeRoot(), "padding-top");
        const untouched = shown();
        for (const value of ["3px;color:red", "3px}", "calc(3px", "1url([)", "'3px", "</style>"]) {
          update({ theme: { spacing: { sm: value, md: "7px" } } });
          expect(shown(), value).toBe(untouched);
          expect(computed(schemeRoot(), "margin-top"), `after ${value}`).toBe("7px");
        }
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.theme.function-forms",
      says: "a function form of style below the provider is given its theme",
      about: "prop theme",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, theme: { primaryColor: "grape" } },
        [
          fixture(
            "Box",
            {
              [schemeRootMark]: "",
              style: (theme: Theme) => ({ "--spec-primary": theme.primaryColor }),
            },
            "Content",
          ),
        ],
      ),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-primary"), "primaryColor").toBe("grape");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.theme.nested",
      says: "a provider inside another gives the outer theme with its own keys over it",
      about: "prop theme",
      fixture: fixture(
        "OsechiProvider",
        {
          getRootElement: schemeRootOnceMounted,
          theme: { primaryColor: "grape", spacing: { sm: "3px", md: "5px" } },
        },
        [
          fixture("OsechiProvider", { theme: { spacing: { sm: "4px" } } }, [
            fixture(
              "Box",
              {
                [schemeRootMark]: "",
                style: (theme: Theme) => ({
                  "--spec-merged": `${theme.primaryColor} ${theme.spacing?.sm} ${theme.spacing?.md}`,
                }),
              },
              "Content",
            ),
          ]),
        ],
      ),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-merged"), "merged").toBe("grape 4px 5px");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.inherit.default",
      says: "a provider inside another given inherit={true} gives the outer theme with its own keys over it, as one given no inherit does",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: true, theme: { spacing: { sm: "4px" } } }),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-merged"), "merged").toBe("grape 4px 5px");
        expect(computed(schemeRoot(), "margin-top"), "the outer md").toBe("5px");
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.off",
      says: "inherit={false} starts the theme from the defaults, so a function form is given the provider's own keys alone and no outer defaultProps reach a component",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: false, theme: { spacing: { sm: "4px" } } }),
      assert: () => {
        expect(computed(schemeRoot(), "--spec-merged"), "merged").toBe("undefined 4px undefined");
        expect(schemeRoot().dataset.outer, "the outer defaultProps").toBeUndefined();
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.variables",
      says: "inherit={false} writes the library's tokens under the provider's own selector, with its theme's over them, and the outer theme keeps its own outside it",
      about: "prop inherit",
      fixture: insideAThemed({
        inherit: false,
        cssVariablesSelector: `[${schemeRootMark}]`,
        theme: { spacing: { sm: "4px" } },
      }),
      assert: ({ container }) => {
        const spaces = (element: HTMLElement) =>
          ["padding-top", "margin-top"].map((property) => computed(element, property));
        expect(spaces(schemeRoot()), "its own sm, the library's md").toEqual(["4px", "16px"]);
        const outside = container.querySelector<HTMLElement>("[data-spec-outer]");
        if (outside === null) throw new Error("The outer provider holds no element.");
        expect(spaces(outside), "the outer sm and md").toEqual(["3px", "5px"]);
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.page-selector",
      says: "inherit={false} under the page's own selectors, :root and :host, writes no library token, so the outer theme's properties stay",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: false }),
      assert: ({ container }) => {
        const styles = container.querySelectorAll('style[data-osechi-rules="theme"]');
        expect(styles, "the outer theme's style alone").toHaveLength(1);
        const spaces = ["padding-top", "margin-top"].map((property) =>
          computed(schemeRoot(), property),
        );
        expect(spaces, "the outer sm and md").toEqual(["3px", "5px"]);
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.outermost",
      says: "a provider inside no other, given inherit={false} and a selector of its own, writes its theme alone, for there is no outer theme to take back",
      about: "prop inherit",
      fixture: provider({
        colorSchemeManager: inMemory().manager,
        inherit: false,
        cssVariablesSelector: `[${schemeRootMark}]`,
        theme: { spacing: { sm: "3px" } },
      }),
      assert: ({ container, update }) => {
        const written = () =>
          [...container.querySelectorAll('style[data-osechi-rules="theme"]')].map(
            (style) => style.textContent,
          );
        const alone = written();
        update({ inherit: true });
        expect(alone, "one style").toHaveLength(1);
        expect(alone, "what it writes with inherit").toEqual(written());
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.inherit.theme-alone",
      says: "inherit={false} leaves the colour scheme, the nonce and the env of the outer provider passed on",
      about: "prop inherit",
      fixture: insideAThemed({ inherit: false, theme: { fontFamily: "serif" } }),
      assert: async ({ container, exports, inside }) => {
        const { computedColorScheme } = controlsOf({ exports, inside });
        await writes("dark", "the outer element");
        expect(computedColorScheme(), "scheme").toBe("dark");
        const nonces = [
          ...container.querySelectorAll<HTMLStyleElement>('style[data-osechi-rules="theme"]'),
        ].map((style) => style.nonce);
        expect(nonces, "outer, inner").toEqual(["spec-nonce", "spec-nonce"]);
        const createEnv = exportedFunction(exports, "createEnv") as () => () => string;
        expect(inside(createEnv)(), "env").toBe("test");
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.parts.prefix",
      says: "classNamesPrefix starts the class that names each part, a provider inside another passes it on, and the classes a component is given stay",
      about: "prop classNamesPrefix",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, classNamesPrefix: "app" },
        [
          fixture("OsechiProvider", {}, [
            fixture(
              "Button",
              { [schemeRootMark]: "", class: "own", classes: { label: "own-label" } },
              "Save",
            ),
          ]),
        ],
      ),
      assert: ({ update }) => {
        const button = schemeRoot();
        expect([...button.classList]).toEqual(expect.arrayContaining(["app-Button-root", "own"]));
        const label = button.querySelector(".app-Button-label");
        expect(label?.classList.contains("own-label"), "the given class").toBe(true);
        expect(button.outerHTML).not.toContain("osechi-Button");
        update({ classNamesPrefix: undefined });
        expect([...button.classList]).toContain("osechi-Button-root");
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.parts.none",
      says: "withStaticClasses={false} leaves out the class that names each part, a provider inside another passes it on, and the library's look stays",
      about: "prop withStaticClasses",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, withStaticClasses: false },
        [
          fixture("OsechiProvider", {}, [
            fixture("Button", { [schemeRootMark]: "", loading: true }, "Save"),
          ]),
        ],
      ),
      assert: ({ update }) => {
        const button = schemeRoot();
        const look = () => [
          computed(button, "background-color"),
          ...[...button.querySelectorAll("svg")].map((svg) => svg.getAttribute("width")),
        ];
        const without = look();
        expect(button.outerHTML).not.toMatch(/osechi-[A-Z]/);
        update({ withStaticClasses: true });
        expect([...button.classList]).toContain("osechi-Button-root");
        expect(look(), "the look").toEqual(without);
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.parts.hidden",
      says: "a hidden part stays hidden under classNamesPrefix and under withStaticClasses={false}",
      about: "prop withStaticClasses",
      fixture: fixture(
        "OsechiProvider",
        { getRootElement: schemeRootOnceMounted, withStaticClasses: false },
        [fixture("Button", { [schemeRootMark]: "", hidden: true }, "Save")],
      ),
      assert: ({ update }) => {
        const button = schemeRoot();
        expect(computed(button, "display"), "with no static class").toBe("none");
        update({ withStaticClasses: true, classNamesPrefix: "app" });
        expect(computed(button, "display"), "with a prefix").toBe("none");
      },
      status: "holds",
      decision: "Q507",
    },
    {
      id: "OsechiProvider.theme.no-provider",
      says: "a function form of style outside every provider is given an empty theme",
      about: "prop theme",
      fixture: fixture(
        "Box",
        {
          style: (theme: Theme) => ({
            "--spec-keys": String(Object.keys(theme).length),
          }),
        },
        "Content",
      ),
      assert: ({ root }) => {
        expect(computed(root, "--spec-keys"), "keys").toBe("0");
      },
      status: "holds",
      decision: "Q506",
    },
    {
      id: "OsechiProvider.nonce.styles",
      says: "getStyleNonce is on the provider's style, and a provider inside another given none uses the outer one's",
      about: "prop getStyleNonce",
      fixture: fixture(
        "OsechiProvider",
        {
          getRootElement: schemeRootOnceMounted,
          getStyleNonce: () => "spec-nonce",
          theme: { spacing: { sm: "3px" } },
        },
        [
          fixture("OsechiProvider", { theme: { spacing: { sm: "4px" } } }, [
            fixture("Box", { [schemeRootMark]: "" }, "Content"),
          ]),
        ],
      ),
      assert: ({ container }) => {
        const nonces = [
          ...container.querySelectorAll<HTMLStyleElement>('style[data-osechi-rules="theme"]'),
        ].map((style) => style.nonce);
        expect(nonces, "outer, inner").toEqual(["spec-nonce", "spec-nonce"]);
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.env.read",
      says: "createEnv gives the env of the nearest provider that names one",
      about: "export createEnv",
      fixture: fixture("OsechiProvider", { getRootElement: schemeRootOnceMounted }, [
        fixture("OsechiProvider", { env: "test" }, [
          fixture("OsechiProvider", {}, [fixture("Box", { [schemeRootMark]: "" }, "Content")]),
        ]),
      ]),
      assert: ({ exports, inside }) => {
        const createEnv = exportedFunction(exports, "createEnv") as () => () => string;
        expect(inside(createEnv)(), "inside").toBe("test");
      },
      status: "holds",
    },
    {
      id: "OsechiProvider.children.rendered",
      says: "the provider renders its children and no element of its own around them",
      about: "prop children",
      fixture: provider({ colorSchemeManager: inMemory().manager }),
      assert: ({ container }) => {
        expect(schemeRoot().parentElement, "the parent of its child").toBe(container);
        expect(schemeRoot().textContent, "the child").toBe("Content");
      },
      status: "holds",
    },
  ],
};
