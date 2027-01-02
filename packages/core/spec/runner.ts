import {
  type ComponentProps,
  createComponent,
  insert,
  type JSX,
  render,
  spread,
} from "@solidjs/web";
import axe from "axe-core";
import {
  createEffect,
  createMemo,
  createSignal,
  createStore,
  flush,
  getOwner,
  merge,
  type Owner,
  runWithOwner,
  Show,
  untrack,
  createRoot,
} from "solid-js";
import { describe, test, vi } from "vite-plus/test";
import { commands, page, userEvent } from "vite-plus/test/browser";
import type * as PanelMotion from "#/src/panel-motion.ts";
import type * as StableClass from "#/src/stable-class.ts";
import { sameColour, sameShadow } from "#/spec/computed.ts";
import {
  type Address,
  type Attribute,
  type Beside,
  breakpoints,
  type Children,
  type ComponentPath,
  copyControl,
  copyInEffect,
  describeLook,
  directionReader,
  downloadControl,
  type Fixture,
  type FunctionEntry,
  type FunctionSpec,
  givenProps,
  held,
  linkRoot,
  LookDiffers,
  type LookEntry,
  type Media,
  type LookFixture,
  type LookProperty,
  lookProperties,
  type LookSpec,
  MissingError,
  type Node,
  type Props,
  type Rendered,
  Reread,
  type Scheme,
  SpecError,
  type State,
  stillLoading,
  styledChild,
} from "#/spec/format.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { orderTiesIn } from "#/spec/order-ties.ts";
import type { Named } from "#/spec/registry.ts";
import { madeValue } from "#/spec/fixtures.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { wcag2AAndAATags } from "../../../tests/support/browser-gates.ts";
import { accessibilityRules } from "../../../tests/support/accessibility-rules.ts";
import {
  openSolidDiagnosticsGate,
  solidDevelopmentBuildLoaded,
} from "../../../tests/support/solid-diagnostics.ts";

axe.configure({ rules: accessibilityRules });

type Cleanup = () => void | Promise<void>;

export type Scope = { readonly defer: (cleanup: Cleanup) => void };

type Component = (props: Props) => JSX.Element;

type CopyPayload = Parameters<ComponentProps<LibraryExports["CopyButton"]>["children"]>[0];

type DownloadPayload = Parameters<ComponentProps<LibraryExports["DownloadTrigger"]>["children"]>[0];

type ChildFunction = (given: never) => JSX.Element;

type Resolved = {
  readonly path: ComponentPath;
  readonly component: Component;
  readonly props: Props;
  readonly children?: string | readonly Resolved[] | ChildFunction;
  readonly givenThroughShow?: string;
};

type Kind = "function" | "look";

async function builtInCore<T>(module: "panel-motion" | "stable-class"): Promise<T> {
  return (await import(`../dist/${module}.js`)) as T;
}

const library = await builtLibraries<LibraryExports>();
const { stableClass } = await builtInCore<typeof StableClass>("stable-class");
const { panelMotionClass } = await builtInCore<typeof PanelMotion>("panel-motion");
const builtExports: Readonly<Record<string, unknown>> = library;
const startingViewport = { width: window.innerWidth, height: window.innerHeight };
const targetMark = "data-spec-target";
const tabStopsTried = 20;
const probeBaseline = "border-style: solid; outline-style: solid;";
const contexts = [
  "color: rgb(1, 2, 3); font: italic 37px serif; cursor: wait; visibility: visible; width: 640px; height: 480px;",
  "color: rgb(250, 251, 252); font: 11px monospace; cursor: crosshair; visibility: visible; width: 120px; height: 90px;",
] as const;

await linkLibraryStylesheets();

if (!solidDevelopmentBuildLoaded()) {
  throw new SpecError(
    "The component spec project loaded Solid's production build, which raises no development diagnostic.",
  );
}

export async function runCleanups(
  test: string,
  cleanups: readonly Cleanup[],
  raised: () => readonly string[],
): Promise<void> {
  const failures: unknown[] = [];
  try {
    for (const cleanup of cleanups.toReversed()) {
      try {
        await cleanup();
      } catch (error) {
        failures.push(error);
      }
    }
    flush();
  } catch (error) {
    failures.push(error);
  } finally {
    const diagnostics = raised();
    if (diagnostics.length > 0) failures.push(new Error(`Solid raised ${diagnostics.join("; ")}.`));
  }
  if (failures.length > 0) {
    const messages = failures.map((failure) =>
      failure instanceof Error ? failure.message : String(failure),
    );
    throw new AggregateError(failures, `${test}: ${messages.join(" ")}`);
  }
}

export const specTest = test.extend<{ scope: Scope }>({
  scope: [
    async ({ task }, use) => {
      const gate = openSolidDiagnosticsGate({ exclusive: true });
      const cleanups: Cleanup[] = [];
      try {
        await use({ defer: (cleanup) => void cleanups.push(cleanup) });
      } finally {
        await runCleanups(task.name, cleanups, gate.finishDescribed);
      }
    },
    { auto: true },
  ],
});

function renderLinkRoot(props: Props): HTMLAnchorElement {
  const link = document.createElement("a");
  spread(link, [props, { href: "#test-link" }]);
  return link;
}

function renderStyledChild(style: () => JSX.CSSProperties): HTMLDivElement {
  const child = document.createElement("div");
  child.textContent = "Content";
  spread(child, {
    get style() {
      return style();
    },
  });
  return child;
}

function renderCopyControl({ copied, copy, ...others }: CopyPayload): HTMLButtonElement {
  const control = document.createElement("button");
  spread(control, others);
  control.addEventListener("click", copy);
  insert(control, () => (copied() ? "Copied" : "Copy"));
  return control;
}

function renderCopyInEffect({ copy }: CopyPayload): HTMLElement {
  createEffect(
    () => undefined,
    () => copy(),
  );
  return document.createElement("output");
}

function renderDownloadControl({
  download,
  loading,
  ...others
}: DownloadPayload): HTMLButtonElement {
  const control = document.createElement("button");
  spread(control, others);
  control.addEventListener("click", download);
  insert(control, () => (loading() ? "Loading" : "Download"));
  return control;
}

function renderDirectionReader(): JSX.Element {
  const { dir, setDirection, toggleDirection } = library.createDirection();
  const shown = document.createElement("output");
  insert(shown, () => dir());
  const pressed = (name: string, press: () => void) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.addEventListener("click", press);
    return button;
  };
  return [
    shown,
    pressed("ltr", () => setDirection("ltr")),
    pressed("rtl", () => setDirection("rtl")),
    pressed("toggle", () => toggleDirection()),
  ];
}

const childFunctions = {
  [styledChild]: renderStyledChild,
  [copyControl]: renderCopyControl,
  [copyInEffect]: renderCopyInEffect,
  [downloadControl]: renderDownloadControl,
  [directionReader]: renderDirectionReader,
} satisfies Record<Extract<Children, symbol>, ChildFunction>;

export function resolveProps(props: Props): Props {
  return Object.fromEntries(
    Object.entries(props).map(([name, value]) => [
      name,
      value === linkRoot ? renderLinkRoot : createRoot(() => madeValue(value, builtExports)),
    ]),
  );
}

function exportAt(path: ComponentPath): Component {
  const [name, ...members] = path.split(".");
  const found = members.reduce<unknown>(
    (holder, member) =>
      typeof holder === "function" || (typeof holder === "object" && holder !== null)
        ? Reflect.get(holder, member)
        : undefined,
    builtExports[name],
  );
  if (typeof found !== "function") {
    throw new MissingError(
      { export: path },
      `${path}: the built library exports no component by this name.`,
    );
  }
  return found as Component;
}

function withPropsOf(path: ComponentPath, fixed: Props): Component {
  return Reflect.apply(exportAt(`${path}.withProps`), undefined, [fixed]) as Component;
}

function resolvedChildren(children: Children): NonNullable<Resolved["children"]> {
  if (typeof children === "symbol") return childFunctions[children];
  return typeof children === "string" ? children : children.map(resolve);
}

function resolve(node: Node<ComponentPath> | Fixture | LookFixture): Resolved {
  const { children } = node;
  const fixed = "withProps" in node ? node.withProps : undefined;
  return {
    path: node.component,
    component: fixed === undefined ? exportAt(node.component) : withPropsOf(node.component, fixed),
    props: resolveProps(givenProps(node)),
    ...(children === undefined ? {} : { children: resolvedChildren(children) }),
    ...("givenThroughShow" in node ? { givenThroughShow: node.givenThroughShow } : {}),
  };
}

function withLoading(props: Props): Props {
  const loading = untrack(() => Object.keys(props).filter((name) => props[name] === stillLoading));
  if (loading.length === 0) return props;
  const unsettled = createMemo(() => new Promise<never>(() => undefined));
  const read = (name: string) => (props[name] === stillLoading ? unsettled() : props[name]);
  return merge(
    props,
    Object.defineProperties(
      {},
      Object.fromEntries(
        loading.map((name) => [name, { enumerable: true, get: () => read(name) }]),
      ),
    ),
  );
}

function created(resolved: Resolved, within: (owner: Owner | null) => void): JSX.Element {
  const { children, givenThroughShow, ...rest } = resolved;
  if (givenThroughShow !== undefined) {
    const shown = (given: () => unknown) => {
      const read = Object.defineProperty({}, givenThroughShow, { enumerable: true, get: given });
      const props = merge(resolved.props, read);
      return created({ ...rest, props, ...(children === undefined ? {} : { children }) }, within);
    };
    return createComponent(Show, {
      get when() {
        return resolved.props[givenThroughShow];
      },
      children: shown as never,
    });
  }
  const props = withLoading(resolved.props);
  if (children === undefined) return createComponent(resolved.component, props);
  return createComponent(
    resolved.component,
    merge(props, {
      get children() {
        within(getOwner());
        return typeof children === "string" || typeof children === "function"
          ? children
          : children.map((child) => created(child, within));
      },
    }),
  );
}

function componentOf(of: ComponentPath | undefined, root: ComponentPath): string {
  return (of ?? root).replaceAll(".", "");
}

type Shown = Omit<Beside, "update"> & {
  readonly update: (next: Props, place?: number) => void;
  readonly innermost: () => Owner | null;
};

type Giver = (next: Props) => void;

function withRereads(props: Props, given: Props, updates: () => number): Props {
  const reread = Object.entries(given).flatMap(([name, value]) =>
    value instanceof Reread
      ? [
          {
            get [name]() {
              updates();
              return value.value;
            },
          },
        ]
      : [],
  );
  return reread.length === 0 ? props : merge(props, ...reread);
}

function live(resolved: Resolved, givers: Giver[]): Resolved {
  const [props, setProps] = createStore<Record<string, unknown>>(
    { ...resolved.props },
    { shallow: true },
  );
  const [updates, setUpdates] = createSignal(0);
  givers.push((next) => {
    setProps((draft) => {
      Object.assign(draft, next);
    });
    setUpdates((count) => count + 1);
  });
  const { children } = resolved;
  return {
    ...resolved,
    props: withRereads(props, resolved.props, updates),
    ...(Array.isArray(children)
      ? { children: children.map((child: Resolved) => live(child, givers)) }
      : {}),
  };
}

function shownIn(
  scope: Scope,
  host: HTMLElement,
  resolved: Resolved,
  provider: (Fixture | LookFixture)["provider"],
  given: Props = {},
): Shown {
  const givers: Giver[] = [];
  const root = live(resolved, givers);
  let innermost: Owner | null = null;
  const within = (owner: Owner | null) => {
    innermost = owner;
  };
  const dispose = render(() => {
    if (provider === undefined) return created(root, within);
    return createComponent(library.OsechiProvider, {
      ...givenProps(provider),
      ...given,
      getRootElement: () => host,
      get children() {
        return created(root, within);
      },
    });
  }, host);
  scope.defer(dispose);
  flush();
  return {
    innermost: () => innermost,
    update: (next, place = 0) => {
      const give = givers[place];
      if (give === undefined) throw new SpecError(`The fixture has no component at ${place}.`);
      give(next);
      flush();
    },
    unmount: () => {
      dispose();
      flush();
    },
  };
}

function holdsALayer({ path, children }: Resolved): boolean {
  return (
    /^(Combobox|Drawer|HoverCard|Menu|Modal|Popover|Tooltip)|PickerInput/.test(path) ||
    (Array.isArray(children) && children.some(holdsALayer))
  );
}

const sharedPortal = "data-osechi-shared-portal-node";

function sharedPortalNode(): HTMLElement {
  const node = document.createElement("div");
  node.setAttribute(sharedPortal, "true");
  return node;
}

export function mount(
  scope: Scope,
  fixture: Fixture | LookFixture,
  scheme: Scheme,
  kind: Kind,
): Rendered {
  const resolved = resolve(fixture);
  const html = document.documentElement;
  const dirBefore = html.getAttribute("dir");
  const writeDir = (dir: string | null) =>
    dir === null ? html.removeAttribute("dir") : html.setAttribute("dir", dir);
  scope.defer(() => writeDir(dirBefore));
  if ("pageDir" in fixture && fixture.pageDir !== undefined) writeDir(fixture.pageDir);
  const host = document.createElement("div");
  host.setAttribute(library.colorSchemeAttribute, scheme);
  const portal = holdsALayer(resolved) ? sharedPortalNode() : undefined;
  if (portal !== undefined) host.append(portal);
  document.body.append(host);
  scope.defer(() => {
    host.remove();
    for (const left of document.querySelectorAll(`[${sharedPortal}]`)) left.remove();
  });
  const { innermost, update, unmount } = shownIn(
    scope,
    host,
    resolved,
    fixture.provider,
    kind === "look" ? { forceColorScheme: scheme } : {},
  );
  scope.defer(() => {
    const ties = orderTiesIn(document.body);
    if (ties.length > 0) throw new SpecError(ties.join("\n"));
  });
  const classOf = ({ of, part }: Address) => stableClass(componentOf(of, fixture.component), part);
  const rendered = () =>
    host.querySelector<HTMLElement>(`.${classOf({ part: "root" })}`) ??
    [...host.querySelectorAll<HTMLElement>("*")].find(
      (element) => element !== portal && element.localName !== "style",
    );
  const root = rendered();
  if (root === undefined) throw new Error(`${fixture.component}: it rendered no element.`);
  const all = (address: Address) => [...host.querySelectorAll<HTMLElement>(`.${classOf(address)}`)];
  return {
    root,
    container: host,
    exports: builtExports,
    at: (address) => {
      const [found] = all(address);
      if (found === undefined) {
        throw new MissingError(
          address,
          `${address.of ?? fixture.component}: it renders no ${address.part} part.`,
        );
      }
      return found;
    },
    all,
    parts: (of) => {
      const prefix = stableClass(componentOf(of, fixture.component), "");
      return [
        ...new Set(
          [...host.querySelectorAll("*")].flatMap((element) =>
            [...element.classList].filter((name) => name.startsWith(prefix)),
          ),
        ),
      ]
        .map((name) => name.slice(prefix.length))
        .sort();
    },
    classOf,
    motionClasses: (panel) => panelMotionClass(panel).split(" "),
    beside: (other) => {
      const resolvedBeside = resolve(other);
      const place = document.createElement("div");
      host.append(place);
      return shownIn(scope, place, resolvedBeside, other.provider);
    },
    axe: async () => {
      const { violations } = await axe.run(host, {
        runOnly: { type: "tag", values: wcag2AAndAATags },
      });
      return violations.map(({ id }) => id);
    },
    inside: (run) => {
      const owner = innermost();
      if (owner === null) {
        throw new SpecError(
          `${fixture.component}: nothing renders inside it, so no function can run there. Give the fixture children.`,
        );
      }
      return runWithOwner(owner, run);
    },
    atWidth: async (width, check) => {
      const found = { width: window.innerWidth, height: window.innerHeight };
      await page.viewport(width, found.height);
      try {
        await check();
      } finally {
        await page.viewport(found.width, found.height);
      }
    },
    leave: unmount,
    update: (next, place) => {
      update(next, place);
      if (rendered() !== root) {
        throw new SpecError(
          `${fixture.component}: the update rendered another root element, so the root this entry holds is no longer in the document, where every computed style reads empty. Mount a fixture for each root instead.`,
        );
      }
    },
  };
}

async function transitionsSettled(element: Element): Promise<void> {
  const running = element
    .getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSTransition);
  await Promise.all(running.map((animation) => animation.finished.catch(() => undefined)));
}

function blurred(): void {
  const active = document.activeElement;
  if (active instanceof HTMLElement) active.blur();
}

async function tabbedTo(target: HTMLElement): Promise<void> {
  if (target.matches(":focus-visible")) return;
  window.focus();
  blurred();
  for (
    let tried = 0;
    tried < tabStopsTried && !target.contains(document.activeElement);
    tried += 1
  ) {
    await userEvent.tab();
  }
  if (!target.contains(document.activeElement)) {
    throw new SpecError(
      `The keyboard did not reach the part within ${tabStopsTried} tab stops, so its focus look is unread.`,
    );
  }
}

function readAsPressedInTheMiddle(pressed: HTMLElement): void {
  pressed.style.removeProperty("--osechic-press-x");
  pressed.style.removeProperty("--osechic-press-y");
}

export async function enter(scope: Scope, state: State, target: HTMLElement): Promise<void> {
  if (state === "rest") {
    blurred();
    await userEvent.unhover(target);
    return;
  }
  if (state === "focus-visible") {
    await tabbedTo(target);
    return;
  }
  scope.defer(() => userEvent.unhover(target));
  if (state === "hover") {
    await userEvent.hover(target);
    return;
  }
  target.setAttribute(targetMark, "");
  scope.defer(() => commands.releasePress());
  await commands.pressOn(`[${targetMark}]`);
  for (const pressed of document.querySelectorAll<HTMLElement>(":active")) {
    readAsPressedInTheMiddle(pressed);
  }
}

async function under(scope: Scope, media: Media | undefined): Promise<void> {
  if (media?.width !== undefined) {
    scope.defer(() => page.viewport(startingViewport.width, startingViewport.height));
    await page.viewport(breakpoints[media.width], startingViewport.height);
  }
  if (media?.reducedMotion === true) {
    scope.defer(() => commands.emulateReducedMotion(false));
    await commands.emulateReducedMotion(true);
  }
  if (media?.forcedColors === true) {
    scope.defer(() => commands.emulateForcedColors(false));
    await commands.emulateForcedColors(true);
  }
}

type Expected = {
  readonly property: LookProperty;
  readonly value: string;
  readonly computed: string;
};

function computedIn(context: string, property: LookProperty, value: string): string {
  const holder = document.createElement("div");
  holder.style.cssText = context;
  const probe = document.createElement("div");
  probe.style.cssText = probeBaseline;
  probe.style.setProperty(property, value);
  holder.append(probe);
  document.body.append(holder);
  const computed = getComputedStyle(probe).getPropertyValue(property);
  holder.remove();
  return computed;
}

export function expected(property: LookProperty, value: string): Expected {
  if (/var\(/i.test(value)) {
    throw new SpecError(`${property}: ${value} reads a custom property; give the literal value.`);
  }
  if (!CSS.supports(property, value)) {
    throw new SpecError(`${property}: the engine does not take ${value} for it.`);
  }
  const [one, other] = contexts.map((context) => computedIn(context, property, value));
  if (one !== other) {
    throw new SpecError(
      `${property}: ${value} computes ${one} in one context and ${other} in another, so it follows its context.`,
    );
  }
  return { property, value, computed: one };
}

const sameAs = {
  colour: sameColour,
  shadow: sameShadow,
  text: (actual: string, computed: string) => actual === computed,
} as const satisfies Record<string, (actual: string, computed: string) => boolean>;

function compare(target: Element, pseudo: LookEntry["pseudo"], want: Expected): void {
  const style = getComputedStyle(target, pseudo);
  if (pseudo !== undefined && (style.content === "none" || style.display === "none")) {
    throw new LookDiffers(`${want.property}: ${pseudo} draws no box.`);
  }
  const actual = style.getPropertyValue(want.property).trim();
  const same = sameAs[lookProperties[want.property]](actual, want.computed);
  if (!same) {
    throw new LookDiffers(
      `${want.property}: expected ${want.value}, computed ${want.computed}; it is ${actual}.`,
    );
  }
}

function requireAttribute(root: HTMLElement, requires: Attribute | undefined): void {
  if (requires === undefined) return;
  const found = root.getAttribute(requires.attribute);
  if (found !== requires.value) {
    throw new MissingError(
      requires,
      `${requires.attribute}="${requires.value}" is not on it, it has ${found}.`,
    );
  }
}

async function checkFunction(scope: Scope, entry: FunctionEntry): Promise<void> {
  await under(scope, entry.media);
  await held(entry.says, entry.status, async () => {
    await entry.assert(mount(scope, entry.fixture, "light", "function"));
  });
}

export async function checkLook(scope: Scope, entry: LookEntry): Promise<void> {
  await under(scope, entry.media);
  const want = expected(entry.property, entry.value);
  await held(describeLook(entry), entry.status, async () => {
    const rendered = mount(scope, entry.fixture, entry.scheme ?? "light", "look");
    const { at } = entry;
    const target = at === undefined ? rendered.root : await vi.waitFor(() => rendered.at(at));
    requireAttribute(rendered.root, entry.requires);
    await enter(scope, entry.state ?? "rest", target);
    await transitionsSettled(target);
    compare(target, entry.pseudo, want);
  });
}

export function runFunctionSpecs(specs: Named<FunctionSpec>): void {
  for (const [section, spec] of specs) {
    describe(section, () => {
      for (const entry of spec.entries) {
        specTest(entry.says, ({ scope }) => checkFunction(scope, entry));
      }
    });
  }
}

export function runLookSpecs(specs: Named<LookSpec>): void {
  for (const [section, spec] of specs) {
    describe(section, () => {
      for (const entry of spec) {
        specTest(describeLook(entry), ({ scope }) => checkLook(scope, entry));
      }
    });
  }
}
