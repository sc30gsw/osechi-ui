import { expect } from "vite-plus/test";
import type {
  Children,
  ComponentPath,
  FunctionEntry,
  GapItem,
  LookEntry,
  LookFixture,
  LookProperty,
  Node,
  Props,
  PropsOf,
  Rendered,
  Reference,
  Unbuilt,
} from "#/spec/format.ts";

export function fixture<C extends ComponentPath>(
  component: C,
  props?: PropsOf<C>,
  children?: Children,
): Node<C> {
  return {
    component,
    ...(props === undefined ? {} : { props }),
    ...(children === undefined ? {} : { children }),
  };
}

const makers = new WeakMap<object, (library: Rendered["exports"]) => unknown>();

export function madeFromLibrary<T extends object>(
  make: (library: Rendered["exports"]) => unknown,
): T {
  const standIn = {};
  makers.set(standIn, make);
  return standIn as T;
}

export function madeValue(value: unknown, library: Rendered["exports"]): unknown {
  return makers.get(Object(value) as object)?.(library) ?? value;
}

export function unbuilt<C extends ComponentPath>(
  component: C,
  props: Props,
  children?: Children,
): Unbuilt<C> {
  return { component, unbuilt: props, ...(children === undefined ? {} : { children }) };
}

export function staticOf(
  exports: Readonly<Record<string, unknown>>,
  component: ComponentPath,
  name: string,
): unknown {
  const path = [...component.split("."), name];
  return path.reduce<unknown>((from, key) => Reflect.get(Object(from), key), exports);
}

export function givesBackItsEntry(exports: Rendered["exports"], component: ComponentPath): void {
  const entry = { defaultProps: {} };
  const extend = staticOf(exports, component, "extend");
  expect(Reflect.apply(Object(extend), undefined, [entry]), "extend").toBe(entry);
}

export function expectRefusedOutside(
  { exports, update }: Pick<Rendered, "exports" | "update">,
  name: keyof Rendered["exports"],
  { member, root }: { readonly member: string; readonly root: string },
): void {
  let message = "nothing thrown";
  update({
    children: () => {
      try {
        return Reflect.apply(Object(exports[name]), undefined, [{}]);
      } catch (error) {
        message = String(error);
        return null;
      }
    },
  });
  expect(message, `outside a ${root}`).toBe(`Error: ${member} must be rendered inside ${root}.`);
}

export function functionEntry<R extends Reference>(
  entry: Omit<FunctionEntry<R>, "fixture" | "status">,
): FunctionEntry<R> {
  return { ...entry, fixture: fixture("Box", {}, "Content"), status: "holds" };
}

export function painted(
  container: HTMLElement,
  value: unknown,
  scheme = "light",
  property = "background-color",
): string {
  const probe = document.createElement("div");
  probe.setAttribute("data-osechi-color-scheme", scheme);
  probe.style.setProperty(property, String(value));
  container.append(probe);
  const read = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return read;
}

export function exportedFunction(
  exports: Readonly<Record<string, unknown>>,
  name: string,
): (...given: unknown[]) => unknown {
  const found: unknown = Reflect.get(exports, name);
  if (typeof found !== "function") throw new Error(`The library exports no function ${name}.`);
  return (...given) => Reflect.apply(found, undefined, given);
}

export const testColours = { salmon: "rgb(250, 128, 114)", olive: "rgb(128, 128, 0)" } as const;

export const paletteNames = [
  "blue",
  "cyan",
  "dark",
  "grape",
  "gray",
  "green",
  "indigo",
  "lime",
  "monochrome",
  "orange",
  "pink",
  "red",
  "teal",
  "violet",
  "yellow",
] as const;

export const radiusLengths = {
  xs: "2px",
  sm: "4px",
  md: "6px",
  lg: "8px",
  xl: "12px",
} as const;

export const brandShades = [
  "#fff5f5",
  "#ffe3e3",
  "#ffc9c9",
  "#808000",
  "#ff8787",
  "#ff6b6b",
  "#fa8072",
  "#f03e3e",
  "#e03131",
  "#c92a2a",
] as const;

function styleAfterAnimations(element: HTMLElement): CSSStyleDeclaration {
  for (const animation of element.getAnimations()) animation.finish();
  return getComputedStyle(element);
}

export function backgroundOf(element: HTMLElement): string {
  return styleAfterAnimations(element).backgroundColor;
}

export function textOf(element: HTMLElement): string {
  return styleAfterAnimations(element).color;
}

export const buttonLabel = "Save";

export function button(
  props: PropsOf<"Button"> = {},
  children: Children = buttonLabel,
): Node<"Button"> {
  return fixture("Button", props, children);
}

export function unbuiltButton(props: Props): Node<"Button"> {
  return unbuilt("Button", props, buttonLabel);
}

export const iconButtonIcon = "\u2605";

export function iconButton(props: Props): Node<"IconButton"> {
  return unbuilt("IconButton", props, iconButtonIcon);
}

export function group(props: Props = {}): Node<"Button.Group"> {
  return fixture("Button.Group", { "aria-label": "Actions", ...props }, [
    button({}, "One"),
    button({}, "Two"),
  ]);
}

type TabsFixture = {
  readonly root?: PropsOf<"Tabs">;
  readonly list?: Partial<PropsOf<"TabsList">>;
  readonly firstTab?: Partial<PropsOf<"TabsTab">>;
  readonly unbuiltFirstTab?: Props;
  readonly indicator?: boolean;
  readonly panels?: Props;
};

export function tabs({
  root = {},
  list = {},
  firstTab = {},
  unbuiltFirstTab,
  indicator = false,
  panels,
}: TabsFixture = {}): Node<"Tabs"> {
  const panel = (value: string, text: string) =>
    panels === undefined
      ? fixture("TabsPanel", { value }, text)
      : unbuilt("TabsPanel", { value, ...panels }, text);
  return fixture("Tabs", { defaultValue: "a", ...root }, [
    fixture("TabsList", { "aria-label": "Sections", ...list }, [
      unbuiltFirstTab === undefined
        ? fixture("TabsTab", { value: "a", ...firstTab }, "A")
        : unbuilt("TabsTab", { value: "a", ...unbuiltFirstTab }, "A"),
      fixture("TabsTab", { value: "b" }, "B"),
      ...(indicator ? [fixture("TabsIndicator")] : []),
    ]),
    panel("a", "Panel A"),
    panel("b", "Panel B"),
  ]);
}

type AccordionFixture = {
  readonly root?: Props;
  readonly firstControl?: Props;
  readonly firstPanel?: Props;
};

const accordionValues = ["a", "b", "c"] as const;

export function accordion({
  root = {},
  firstControl = {},
  firstPanel = {},
}: AccordionFixture = {}): Node<"Accordion"> {
  return unbuilt(
    "Accordion",
    root,
    accordionValues.map((value, index) =>
      fixture("AccordionItem", { value }, [
        unbuilt("AccordionControl", index === 0 ? firstControl : {}, value.toUpperCase()),
        unbuilt("AccordionPanel", index === 0 ? firstPanel : {}, `Panel ${value.toUpperCase()}`),
      ]),
    ),
  );
}

export function modal(unbuiltProps?: Props): Node<"Modal"> {
  const dialog = { label: "Dialog", opened: true };
  return unbuiltProps === undefined
    ? fixture("Modal", dialog, "Body")
    : unbuilt("Modal", { ...dialog, ...unbuiltProps }, "Body");
}

type CompoundModalFixture = {
  readonly root?: Props;
  readonly overlay?: Props;
  readonly content?: Props;
  readonly close?: Props;
  readonly body?: Props;
  readonly titled?: boolean;
};

export function compoundModal({
  root = {},
  overlay = {},
  content = {},
  close = {},
  body = {},
  titled = true,
}: CompoundModalFixture = {}): Node<"Modal.Root"> {
  return unbuilt("Modal.Root", { opened: true, ...root }, [
    unbuilt("Modal.Overlay", overlay),
    unbuilt("Modal.Content", content, [
      fixture("Modal.Header", {}, [
        ...(titled ? [fixture("Modal.Title", {}, "Settings")] : []),
        unbuilt("Modal.CloseButton", close),
      ]),
      unbuilt("Modal.Body", body, "Body"),
    ]),
  ]);
}

export function looks(
  fixture: LookFixture,
  property: LookProperty,
  value: string,
  until?: GapItem,
  placement: Pick<LookEntry, "at" | "pseudo" | "state" | "scheme" | "media"> = {},
): LookEntry {
  return {
    fixture,
    ...placement,
    property,
    value,
    status: until === undefined ? "holds" : { until, fails: "differs" },
  };
}

export function computed(element: Element, property: string): string {
  return getComputedStyle(element).getPropertyValue(property).trim();
}

export async function loadedOrFailed(image: Element | null | undefined): Promise<void> {
  await Promise.resolve();
  if (!(image instanceof HTMLImageElement) || image.complete) return;
  await new Promise((resolve) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", resolve, { once: true });
  });
}

export function pixelsInRem(pixels: number): string {
  return `calc(${pixels / 16}rem * 1)`;
}

export function computedAs(property: string, value: string): string {
  const probe = document.createElement("div");
  probe.style.setProperty("display", "flex");
  probe.style.setProperty(property, value);
  document.body.append(probe);
  const found = computed(probe, property);
  probe.remove();
  return found;
}

export const breakpointPixels = { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 } as const;

export function hidden(element: HTMLElement): boolean {
  return computed(element, "display") === "none";
}

export function innerOf(root: HTMLElement): HTMLElement {
  const inner = root.firstElementChild;
  if (!(inner instanceof HTMLElement)) throw new Error("The root holds no element.");
  return inner;
}

function classNames(value: unknown): string[] {
  if (typeof value === "string") return value.split(/\s+/).filter(Boolean);
  if (Array.isArray(value)) return value.flatMap(classNames);
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([name, on]) => (on === true ? [name] : []));
  }
  return [];
}

export function elementRoot(tag: "article" | "button" | "select") {
  return ({ class: given, ...props }: Props): HTMLElement => {
    const element = document.createElement(tag);
    element.classList.add(...classNames(given));
    for (const [name, value] of Object.entries(props)) {
      if (typeof value === "string") element.setAttribute(name, value);
      if (value === true) element.setAttribute(name, "");
    }
    return element;
  };
}

export { drawnUntil, soon } from "#/drawn-until.ts";
export { atRest, framesDrawn } from "#/tests/moments.ts";

export const pickedText = {
  black: "color(srgb-linear 0 0 0)",
  white: "color(srgb-linear 1 1 1)",
} as const;

export function inTheBrowser(element: () => HTMLElement): HTMLElement {
  return typeof document === "undefined" ? ({} as HTMLElement) : element();
}

export function detachedElement(): HTMLElement {
  return inTheBrowser(() => document.createElement("div"));
}

export const systemColor = (name: string) => {
  const probe = document.createElement("i");
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};
