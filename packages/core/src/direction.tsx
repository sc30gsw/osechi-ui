import { createMutationObserverTarget } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import {
  type Accessor,
  createContext,
  createSignal,
  onSettled,
  untrack,
  useContext,
} from "solid-js";
import { defaultsOf, withDefaults } from "#/src/parts.ts";

/** @public */
export type Direction = "ltr" | "rtl";

type DirectionControls = {
  dir: Accessor<Direction>;
  toggleDirection: () => void;
  setDirection: (dir: Direction) => void;
};

/** @public */
export type DirectionProviderProps = {
  /** The direction the provider starts with, read once when it mounts. */
  initialDirection?: Direction;
  /** Takes the `dir` of `<html>` when the provider mounts and follows each later change of it, while it is `ltr` or `rtl`. Turned on after the provider mounts, it follows only the changes that come after and does not read `<html>` again. */
  detectDirection?: boolean;
  children: JSX.Element;
};

const DirectionContext = createContext<DirectionControls>({
  dir: () => "ltr",
  toggleDirection: () => undefined,
  setDirection: () => undefined,
});

const defaults = defaultsOf<DirectionProviderProps>()({
  initialDirection: "ltr",
  detectDirection: true,
});

function isDirection(value: string | null): value is Direction {
  return value === "ltr" || value === "rtl";
}

/**
 * Gives the components below it a direction, which `createDirection` reads. Its `setDirection` and `toggleDirection` write the direction on `<html>` as `dir`.
 * @public
 */
export function DirectionProvider(rawProps: DirectionProviderProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const [dir, setDir] = createSignal<Direction>(untrack(() => props.initialDirection));
  const readPage = () => {
    const given = document.documentElement.getAttribute("dir");
    if (isDirection(given)) setDir(given);
  };
  const setDirection = (next: Direction) => {
    setDir(next);
    const page = document.documentElement;
    if (page.getAttribute("dir") !== next) page.setAttribute("dir", next);
  };

  onSettled(() => {
    if (props.detectDirection) readPage();
  });
  createMutationObserverTarget(readPage, { attributes: true, attributeFilter: ["dir"] }, () =>
    props.detectDirection ? document.documentElement : undefined,
  );

  return (
    <DirectionContext
      value={{
        dir,
        setDirection,
        toggleDirection: () => setDirection(dir() === "ltr" ? "rtl" : "ltr"),
      }}
    >
      {props.children}
    </DirectionContext>
  );
}

/**
 * Reads the direction of the nearest `DirectionProvider`, and `ltr` with setters that change nothing outside one.
 * @public
 */
export function createDirection(): DirectionControls {
  return useContext(DirectionContext);
}
