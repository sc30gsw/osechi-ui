import { createMediaQuery } from "@osechi/primitives";
import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  from,
  untrack,
  useContext,
} from "solid-js";
import type { OsechiColorSchemeManager } from "#/src/color-scheme-manager.ts";
import {
  colorSchemeAttribute,
  prefersColorScheme,
  resolvedColorScheme,
  type OsechiColorScheme,
} from "#/src/color-schemes.ts";
import type { OsechiComputedColorScheme } from "#/src/computed-color-scheme.ts";

type ColorSchemeOptions = {
  manager: () => OsechiColorSchemeManager;
  defaultColorScheme: () => OsechiColorScheme;
  forceColorScheme: () => OsechiComputedColorScheme | undefined;
  getRootElement: () => HTMLElement | undefined;
};

type OsechiColorSchemeControls = {
  colorScheme: Accessor<OsechiColorScheme>;
  setColorScheme: (value: OsechiColorScheme) => void;
  toggleColorScheme: () => void;
  clearColorScheme: () => void;
};

export type ProvidedColorScheme = OsechiColorSchemeControls & {
  computedColorScheme: Accessor<OsechiComputedColorScheme>;
};

export const ColorSchemeContext = createContext<ProvidedColorScheme | null>(null);

export function createProvidedColorScheme(options: ColorSchemeOptions): ProvidedColorScheme {
  const prefersDark = createMediaQuery(prefersColorScheme("dark"));
  const manager = createMemo(options.manager);
  let push: ((stored: OsechiColorScheme) => void) | undefined;
  const read = createMemo(
    () => {
      const store = manager();
      const fallback = options.defaultColorScheme();
      return from<{ stored: OsechiColorScheme }>((deliver) =>
        untrack(() => {
          push = (stored) => deliver({ stored });
          deliver({ stored: store.get(fallback) });
          store.subscribe(push);
          return () => store.unsubscribe();
        }),
      );
    },
    { ssrSource: "client", loadingValue: undefined },
  );
  const followed = () => {
    const forced = options.forceColorScheme();
    return forced === undefined ? manager() : undefined;
  };
  const colorScheme = () =>
    options.forceColorScheme() ?? read()?.stored ?? options.defaultColorScheme();
  const computedColorScheme = () => resolvedColorScheme(colorScheme(), prefersDark());
  const setColorScheme = (value: OsechiColorScheme) => {
    const store = followed();
    if (store === undefined) return;
    push?.(value);
    store.set(value);
  };
  const clearColorScheme = () => {
    const store = followed();
    if (store === undefined) return;
    push?.(options.defaultColorScheme());
    store.clear();
  };

  createEffect(
    () => read() && { element: options.getRootElement(), scheme: computedColorScheme() },
    (write) => write?.element?.setAttribute(colorSchemeAttribute, write.scheme),
  );

  return {
    colorScheme,
    computedColorScheme,
    setColorScheme,
    toggleColorScheme: () => setColorScheme(computedColorScheme() === "light" ? "dark" : "light"),
    clearColorScheme,
  };
}

function provided(reader: () => unknown): ProvidedColorScheme {
  const scheme = useContext(ColorSchemeContext);
  if (scheme === null) {
    throw new Error(
      `${reader.name} reads the colour scheme of OsechiProvider: call it inside one.`,
    );
  }
  return scheme;
}

export function createColorScheme(): OsechiColorSchemeControls {
  const { colorScheme, setColorScheme, toggleColorScheme, clearColorScheme } =
    provided(createColorScheme);
  return { colorScheme, setColorScheme, toggleColorScheme, clearColorScheme };
}

export function createComputedColorScheme(): Accessor<OsechiComputedColorScheme> {
  return provided(createComputedColorScheme).computedColorScheme;
}
