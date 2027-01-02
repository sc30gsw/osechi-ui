import { expect } from "vite-plus/test";
import {
  type Around,
  builtHandledKeys,
  carriedComponents,
  type ConsumerProps,
  renderBuilt,
  renderBuiltCarrier,
  renderBuiltTwice,
  renderBuiltUnder,
  renderBuiltWithin,
} from "#/tests/built-library.ts";
import { type ComponentName, fixtures } from "#/tests/fixtures.ts";
import { elementsOf } from "#/tests/markup.ts";

const childrenProp = "children";

const handledOffEveryElement = builtHandledKeys.filter((key) => key !== "class" && key !== "style");

function isComponentName(name: string): name is ComponentName {
  return Object.hasOwn(fixtures, name);
}

export function attributesNamed(html: string, props: readonly string[]): string[] {
  return elementsOf(html).flatMap(({ tag, attributes }) =>
    attributes
      .filter(([name]) => props.some((prop) => prop.toLowerCase() === name.toLowerCase()))
      .map(([name]) => `<${tag}> ${name}`),
  );
}

function fixturePropsOf(name: string): ConsumerProps {
  if (!isComponentName(name)) {
    throw new Error(
      `packages/core/tests/fixtures/${name}.ts, or the module of the section that carries it: add a fixture for ${name}.`,
    );
  }
  return fixtures[name].props;
}

function aroundOf(name: string): Around | undefined {
  if (isComponentName(name) && fixtures[name].standalone) return undefined;
  const carrier =
    (isComponentName(name) ? fixtures[name].carrier : undefined) ??
    carriedComponents[name]?.carrier;
  if (carrier === undefined) return undefined;
  const { within, withinProps, carrierProps } = isComponentName(name) ? fixtures[name] : {};
  return {
    carrier,
    props: carrierProps ?? fixturePropsOf(carrier),
    ...(within === undefined
      ? {}
      : { within: { name: within, props: withinProps ?? fixturePropsOf(within) } }),
  };
}

function renderGiven(name: string, given: ConsumerProps): string {
  const around = aroundOf(name);
  return around === undefined ? renderBuilt(name, given) : renderBuiltWithin(around, name, given);
}

export function renderCarrier(name: string, props: ConsumerProps): string {
  const around = aroundOf(name);
  if (around === undefined) throw new Error(`${name}: no component carries it.`);
  return renderBuiltCarrier(around, name, { ...fixturePropsOf(name), ...props });
}

export function renderTwiceOnOnePage(name: string): string {
  return renderBuiltTwice(name, fixturePropsOf(name), aroundOf(name));
}

function givenToAPart(props: ConsumerProps): ReadonlySet<string> {
  return new Set(
    Object.values(Object(props.attributes)).flatMap((given) =>
      Object.keys(Object(given)).map((attribute) => attribute.toLowerCase()),
    ),
  );
}

function withoutItsTarget(name: string, html: string): string {
  const target = isComponentName(name) ? fixtures[name].besideItsTarget : undefined;
  if (target === undefined) return html;
  const written = new RegExp(`<${target}[^>]*>[^<]*</${target}>`).exec(html);
  if (written === null) throw new Error(`${name}: its fixture renders no <${target}> beside it.`);
  return html.replace(written[0], "");
}

function expectPropsOffTheElements(name: string, html: string, props: ConsumerProps): void {
  const writesItself: readonly PropertyKey[] = isComponentName(name)
    ? (fixtures[name].ownAttributes ?? [])
    : [];
  const byThePart = givenToAPart(props);
  expect(
    attributesNamed(
      html,
      Object.keys(fixturePropsOf(name)).filter(
        (prop) => prop !== childrenProp && !byThePart.has(prop) && !writesItself.includes(prop),
      ),
    ),
    `${name} keeps every prop its fixture gives, but children and one it names as an attribute of its own, off its elements`,
  ).toEqual([]);
  expect(
    attributesNamed(html, handledOffEveryElement),
    "no prop that createParts handles, but class and style, reaches an element as an attribute",
  ).toEqual([]);
}

export function render(name: string, props: ConsumerProps = {}): string {
  const html = withoutItsTarget(name, renderGiven(name, { ...fixturePropsOf(name), ...props }));
  expectPropsOffTheElements(name, html, props);
  return html;
}

export function renderUnderTheme(name: string, theme: object, props: ConsumerProps): string {
  const given = { ...fixturePropsOf(name), ...props };
  const html = renderBuiltUnder(theme, name, given, aroundOf(name));
  expectPropsOffTheElements(name, withoutItsTarget(name, html), props);
  return html;
}

export function propsThatShow(name: string, prop: string): Readonly<Record<string, unknown>> {
  const shownWith: object = fixtures[name as keyof typeof fixtures]?.shownWith ?? {};
  return { ...Object(new Map(Object.entries(shownWith)).get(prop)) };
}

export function readsInOneRender(name: string, prop: string, given: ConsumerProps = {}): number {
  const props = { ...fixturePropsOf(name), ...propsThatShow(name, prop), ...given };
  let reads = 0;
  renderGiven(
    name,
    Object.defineProperty({ ...props }, prop, {
      enumerable: true,
      get() {
        reads += 1;
        return props[prop];
      },
    }),
  );
  return reads;
}
