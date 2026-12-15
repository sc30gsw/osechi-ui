import { expect } from "vite-plus/test";
import { computed, fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: ["colorSchemeManager", "defaultColorScheme", "env"],
  parts: [],
  variables: [],
  exports: [],
} as const satisfies Reference;

export const osechiProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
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
  ],
};
