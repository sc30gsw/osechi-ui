import { createMediaQuery } from "@osechi/primitives";
import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  from,
  untrack,
  useContext,
} from "solid-js";
import type { OsechiColorSchemeManager } from "#/src/color-scheme-manager.ts";
import {
  heldColorScheme,
  schemeChangeAccepted,
  writtenColorScheme,
} from "#/src/color-scheme-states.ts";
import {
  colorSchemeAttribute,
  prefersColorScheme,
  type OsechiColorScheme,
} from "#/src/color-schemes.ts";
import type { OsechiComputedColorScheme } from "#/src/computed-color-scheme.ts";
import { createTransitionStopper, type KeepTransitions } from "#/src/transition-stopper.ts";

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

/** @public */
export type ColorSchemeCreateOptions = {
  /** A change of the scheme through these controls turns the page's transitions off for the moment the browser takes to apply it, so the page does not fade from one scheme to the other, unless this is `true` or a function that returns `true` at the change. */
  keepTransitions?: KeepTransitions;
};

export type ProvidedColorScheme = OsechiColorSchemeControls & {
  computedColorScheme: Accessor<OsechiComputedColorScheme>;
  acceptsChange: () => boolean;
  transitionsStopped: Accessor<boolean>;
  holdTransitions: () => () => void;
  onSchemeWritten: (listener: () => void) => () => void;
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
  const writtenListeners = new Set<() => void>();
  const onSchemeWritten = (listener: () => void) => {
    writtenListeners.add(listener);
    return () => writtenListeners.delete(listener);
  };
  const [holders, setHolders] = createSignal(0, { ownedWrite: true });
  const holdTransitions = () => {
    let held = true;
    setHolders((count) => count + 1);
    return () => {
      if (!held) return;
      held = false;
      setHolders((count) => count - 1);
    };
  };
  const acceptsChange = () => schemeChangeAccepted(options.forceColorScheme());
  const followed = () => (acceptsChange() ? manager() : undefined);
  const colorScheme = () =>
    heldColorScheme(options.forceColorScheme(), read()?.stored, options.defaultColorScheme());
  const computedColorScheme = () => writtenColorScheme(colorScheme(), prefersDark());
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
    (write) => {
      if (write !== undefined) {
        const element = write.element ?? untrack(options.getRootElement);
        element?.setAttribute(colorSchemeAttribute, write.scheme);
      }
      for (const listener of writtenListeners) listener();
    },
  );

  return {
    colorScheme,
    computedColorScheme,
    acceptsChange,
    transitionsStopped: () => holders() > 0,
    holdTransitions,
    onSchemeWritten,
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

/** @public */
export function createColorScheme(
  options: ColorSchemeCreateOptions = {},
): OsechiColorSchemeControls {
  const scheme = provided(createColorScheme);
  const stopper = createTransitionStopper(scheme, options.keepTransitions);
  const changing =
    <Arguments extends unknown[]>(change: (...given: Arguments) => void) =>
    (...given: Arguments) => {
      change(...given);
      if (scheme.acceptsChange()) stopper.change();
    };
  const setColorScheme = changing(scheme.setColorScheme);
  return {
    colorScheme: scheme.colorScheme,
    setColorScheme,
    toggleColorScheme: changing(scheme.toggleColorScheme),
    clearColorScheme: changing(scheme.clearColorScheme),
  };
}

/** @public */
export function createComputedColorScheme(): Accessor<OsechiComputedColorScheme> {
  return provided(createComputedColorScheme).computedColorScheme;
}

export function createAcceptsColorScheme(): Accessor<boolean> {
  return provided(createAcceptsColorScheme).acceptsChange;
}
