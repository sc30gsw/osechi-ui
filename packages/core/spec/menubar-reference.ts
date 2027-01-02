import { flush } from "solid-js";
import { unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Node, Props, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

export const menubarReference = {
  props: [
    "controller",
    "openIndex",
    "defaultOpenIndex",
    "onOpenChange",
    "trigger",
    "loop",
    "position",
    "children",
  ],
  parts: ["root", "target"],
  variables: [],
  exports: ["MenubarMenu", "MenubarTarget", "MenubarDropdown"],
  polymorphic: false,
} as const satisfies Reference;

export type MenubarEntry = FunctionEntry<typeof menubarReference>;

export type MenuGiven = {
  readonly menu?: Props;
  readonly target?: Props;
  readonly dropdown?: Props;
};

const names = ["File", "Edit", "View"] as const;

export function menubar(props: Props = {}, ...given: readonly MenuGiven[]): Node<"Menubar"> {
  return unbuilt(
    "Menubar",
    { "aria-label": "Document", ...props },
    names.map((name, index) => {
      const { menu, target, dropdown } = given[index] ?? {};
      return unbuilt(
        "MenubarMenu",
        { withinPortal: false, transitionProps: { duration: 0 }, ...menu },
        [
          unbuilt("MenubarTarget", { ...target }, name),
          unbuilt("MenubarDropdown", { ...dropdown }, [
            unbuilt("MenuItem", {}, `${name} one`),
            unbuilt("MenuItem", {}, `${name} two`),
          ]),
        ],
      );
    }),
  );
}

export const oneMenu = (target: Props): Node<"Menubar"> =>
  unbuilt("Menubar", {}, [
    unbuilt("MenubarMenu", {}, [
      unbuilt("MenubarTarget", target, "File"),
      unbuilt("MenubarDropdown", {}, [unbuilt("MenuItem", {}, "New")]),
    ]),
  ]);

export function controllerIn({ exports, inside }: Rendered): Library.MenubarController {
  const { createMenubar } = exports as unknown as typeof Library;
  return inside(() => createMenubar());
}

type Shown = Pick<Rendered, "all">;

export const targetsOf = ({ all }: Shown) => all({ of: "MenubarTarget", part: "root" });

export const expandedOf = (rendered: Shown): number =>
  targetsOf(rendered).findIndex((target) => target.getAttribute("aria-expanded") === "true");

export const tabStopsOf = (rendered: Shown): number[] =>
  targetsOf(rendered).flatMap(({ tabIndex }, index) => (tabIndex === 0 ? [index] : []));

export const focusedText = () => document.activeElement?.textContent;

export function pressKey(key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  document.activeElement?.dispatchEvent(event);
  return event;
}

export const comesTo = (target: Element) => void target.dispatchEvent(new MouseEvent("mouseenter"));

export const landed = () => flush();
