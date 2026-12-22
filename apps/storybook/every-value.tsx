import type { JSX } from "@solidjs/web";
import { colorSchemeAttribute } from "@osechi/core";
import { createComponent, For, merge } from "solid-js";
import { breakpointsAlikeAt } from "#/every-breakpoint.ts";
import {
  type AlikeGroup,
  type Engine,
  generatedPseudoElements,
  judgeEveryValue,
  type Observed,
  type PseudoElementFacts,
  type Scheme,
} from "#/every-value-judge.ts";
import type { ComponentStory } from "#/story-meta.ts";
import { playOfEveryValueStarted } from "#/story-run.ts";

type Args = Record<string, unknown>;
type Option = string | number | boolean;
type Context = { readonly component?: unknown; readonly args?: Args };
type Render = (args: Args, context: Context) => JSX.Element;
type Component = (props: never) => unknown;
type Scalar<V> = Exclude<NonNullable<V>, object>;
type IsLiteral<V> = V extends string
  ? string extends V
    ? false
    : {} extends Record<V, true>
      ? false
      : true
  : V extends number
    ? number extends V
      ? false
      : true
    : V extends boolean
      ? true
      : false;
type EveryLiteral<V> = false extends (V extends unknown ? IsLiteral<V> : never) ? false : true;
type Intersected<V> = (V extends unknown ? (value: V) => void : never) extends (
  value: infer All,
) => void
  ? All
  : never;
type MoreThanOne<V> = [V] extends [Intersected<V>] ? false : true;
type Closed<V> = [Scalar<V>] extends [never]
  ? false
  : MoreThanOne<Scalar<V>> extends true
    ? EveryLiteral<Scalar<V>>
    : false;

type ClosedProps<P> = {
  [Key in keyof P & string]-?: Closed<P[Key]> extends true ? Key : never;
}[keyof P & string];

type PropsOf<C> = C extends (props: infer P) => unknown ? P : never;

export type ClosedPropsOf<C> = ClosedProps<PropsOf<C>>;

type ValueOf<
  C,
  K extends keyof PropsOf<C>,
> = `${Scalar<PropsOf<C>[K]> & (string | number | boolean)}`;
type ValuesMeta = {
  readonly component: unknown;
  readonly argTypes: Readonly<
    Record<string, { readonly options?: readonly Option[]; readonly control?: unknown } | undefined>
  >;
  readonly render?: Render;
};

export type Observation = {
  readonly name: string;
  readonly of: (container: Element) => Observed;
};

type EveryValueOptions<P, V extends string> = {
  readonly args?: Partial<P>;
  readonly within?: JSX.CSSProperties;
  readonly viewport?: number;
  readonly observe?: Observation;
  readonly alike?: readonly AlikeGroup<V>[];
};

type GivenOptions = EveryValueOptions<Args, string>;

const cssWideKeywords = [
  "initial",
  "inherit",
  "unset",
  "revert",
  "revert-layer",
  "-moz-initial",
] as const;

type CssWideKeyword = (typeof cssWideKeywords)[number];

export type KeywordCall =
  | {
      readonly helper: "notInherited";
      readonly values: readonly [initial: string, parent: string, component: string];
    }
  | { readonly helper: "inherited"; readonly values: readonly [parent: string, initial: string] }
  | { readonly helper: "variable"; readonly values: readonly [component: string, initial: string] };

type KeywordGroup<B extends string> = AlikeGroup<B | CssWideKeyword> & {
  readonly from: KeywordCall;
};

export function keywordGroupsOfAPropertyNotInherited<B extends string>(
  initialValue: B,
  parentValue: B,
  componentValue: B = initialValue,
): KeywordGroup<B>[] {
  const from: KeywordCall = {
    helper: "notInherited",
    values: [initialValue, parentValue, componentValue],
  };
  return [
    {
      values: [initialValue, "initial", "unset", "revert", "-moz-initial"],
      because: {
        kind: "design",
        reason:
          "initial, unset and revert give a property that is not inherited its initial value, and -moz-initial is initial",
      },
      from,
    },
    {
      values: [componentValue, "revert-layer"],
      because: {
        kind: "design",
        reason: "revert-layer gives the value of the layer below the style props, the component's",
      },
      from,
    },
    {
      values: [parentValue, "inherit"],
      because: { kind: "design", reason: "inherit takes the parent's value" },
      from,
    },
  ];
}

export function keywordGroupsOfAnInheritedProperty<B extends string>(
  parentValue: B,
  initialValue: B,
): KeywordGroup<B>[] {
  const from: KeywordCall = { helper: "inherited", values: [parentValue, initialValue] };
  return [
    {
      values: [parentValue, "inherit", "unset", "revert", "revert-layer"],
      because: {
        kind: "design",
        reason:
          "the property is inherited, so inherit, unset, revert and revert-layer take the parent's value",
      },
      from,
    },
    {
      values: [initialValue, "initial", "-moz-initial"],
      because: {
        kind: "design",
        reason: "initial gives the initial value, and -moz-initial is initial",
      },
      from,
    },
  ];
}

export function keywordGroupsOfAPropertySetByAVariable<B extends string>(
  componentValue: B,
  initialValue: B,
): KeywordGroup<B>[] {
  const from: KeywordCall = { helper: "variable", values: [componentValue, initialValue] };
  return [
    {
      values: [componentValue, "initial", "inherit", "unset", "revert", "revert-layer"],
      because: {
        kind: "design",
        reason:
          "a CSS-wide keyword leaves the variable with no value of the prop's, so the property takes the component's",
      },
      from,
    },
    {
      values: [initialValue, "-moz-initial"],
      because: {
        kind: "design",
        reason:
          "the variable holds -moz-initial as text, which the property does not take, so it has its initial value",
      },
      from,
    },
  ];
}

export function isCssWideKeyword(value: string): value is CssWideKeyword {
  return cssWideKeywords.some((keyword) => keyword === value);
}

const valueMark = "data-every-value";
const viewportHeight = 900;
const systemPrefersDark = "(prefers-color-scheme: dark)";

function declarationsOf(style: CSSStyleDeclaration, pseudo = ""): string[] {
  return [...style]
    .filter((property) => !property.startsWith("--"))
    .map((property) => `${pseudo}${property}:${style.getPropertyValue(property)}`);
}

function factsOf(element: Element): PseudoElementFacts {
  return {
    tagName: element.tagName,
    display: getComputedStyle(element).display,
    beforeContent: getComputedStyle(element, "::before").content,
    afterContent: getComputedStyle(element, "::after").content,
  };
}

function lookOf(element: Element): string[] {
  return [
    ...declarationsOf(getComputedStyle(element)),
    ...generatedPseudoElements(factsOf(element)).flatMap((pseudo) =>
      declarationsOf(getComputedStyle(element, pseudo), pseudo),
    ),
  ];
}

const look: Observation = {
  name: "the computed style of every element they render",
  of: (container) => [...container.querySelectorAll("*")].map(lookOf),
};

function engineOfThePage(): Engine {
  const agent = navigator.userAgent;
  if (agent.includes("Firefox/")) return "firefox";
  return agent.includes("Chrome/") ? "chromium" : "webkit";
}

function schemeOfThePage(): Scheme {
  return document.documentElement.getAttribute(colorSchemeAttribute) === "dark" ? "dark" : "light";
}

function viewportOf(width: number) {
  const name = `${width}px`;
  const styles = { width: name, height: `${viewportHeight}px` };
  return {
    parameter: { options: { [name]: { name, styles, type: "desktop" } } },
    global: { value: name, isRotated: false },
  };
}

const bothBooleans = [true, false];

function isBooleanControl(control: unknown): boolean {
  return isRecord(control) && control.type === "boolean";
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

function valuesOf(meta: ValuesMeta, prop: string): readonly Option[] {
  const argType = meta.argTypes?.[prop];
  const values =
    argType?.options ?? (isBooleanControl(argType?.control) ? bothBooleans : undefined);
  if (values === undefined || values.length < 2) {
    throw new Error(
      `everyValueOf(meta, "${prop}"): the meta's argTypes give "${prop}" no select of two or more options and no boolean control, so there are no values to show. Give it argTypesOf(component) from virtual:story-controls.`,
    );
  }
  return values;
}

function isRendered(component: unknown): component is (props: Args) => JSX.Element {
  return typeof component === "function";
}

function renderOf(meta: ValuesMeta): Render {
  if (meta.render !== undefined) return meta.render;
  const { component } = meta;
  if (!isRendered(component)) {
    throw new Error("everyValueOf: the meta has no component to render.");
  }
  return (args) => createComponent(component, args);
}

export function everyValueOf<
  M extends { readonly component: Component; readonly argTypes: object },
  K extends ClosedPropsOf<M["component"]> & keyof M["argTypes"],
>(
  meta: M,
  prop: K,
  options?: EveryValueOptions<PropsOf<M["component"]>, ValueOf<M["component"], K>>,
): ComponentStory<M>;
export function everyValueOf(meta: ValuesMeta, prop: string, options?: GivenOptions): object {
  return storyOfEveryValue(meta, prop, options);
}

function storyOfEveryValue(meta: ValuesMeta, prop: string, options: GivenOptions = {}): object {
  const label = `Every ${prop}`;
  const renderOne = renderOf(meta);
  const { args = {}, within, viewport, observe = look, alike = [] } = options;
  const set = viewport === undefined ? undefined : viewportOf(viewport);
  return {
    tags: ["play-fn"],
    parameters: {
      everyValue: { prop, viewport, alike },
      ...(set === undefined ? {} : { viewport: set.parameter }),
    },
    ...(set === undefined ? {} : { globals: { viewport: set.global } }),
    args,
    render: (given: Args, context: Context) => {
      const rowOf = (merged: Args) => renderOne(merged, { ...context, args: merged });
      return (
        <ul aria-label={label}>
          <For each={valuesOf(meta, prop)}>
            {(value) => (
              <li>
                <p>{`${prop}: ${String(value)}`}</p>
                <div data-every-value={String(value)} style={within}>
                  {rowOf(merge(given, { [prop]: value }))}
                </div>
              </li>
            )}
          </For>
        </ul>
      );
    },
    play: ({ canvasElement }: { readonly canvasElement: Element }) => {
      playOfEveryValueStarted();
      const containers = [
        ...canvasElement.querySelectorAll(`ul[aria-label="${label}"] > li > [${valueMark}]`),
      ];
      const problems = judgeEveryValue({
        prop,
        values: valuesOf(meta, prop).map(String),
        observe: observe.name,
        observed: containers.map(observe.of),
        viewport,
        alike,
        surroundings: {
          engine: engineOfThePage(),
          scheme: schemeOfThePage(),
          systemScheme: matchMedia(systemPrefersDark).matches ? "dark" : "light",
          width: window.innerWidth,
        },
      });
      if (problems.length > 0) {
        throw new Error(problems.map(({ message }) => message).join("\n"));
      }
    },
  };
}

export function everyBreakpointValueAt<
  M extends { readonly component: Component; readonly argTypes: object },
  K extends ClosedPropsOf<M["component"]> & keyof M["argTypes"],
>(meta: M, prop: K, width: number): ComponentStory<M>;
export function everyBreakpointValueAt(meta: ValuesMeta, prop: string, width: number): object {
  return storyOfEveryValue(meta, prop, {
    viewport: width,
    alike: breakpointsAlikeAt(width).map((values) => ({
      values,
      because: { kind: "viewport", reason: "their breakpoints all lie on one side of its width" },
    })),
  });
}
