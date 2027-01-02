import { expect } from "vite-plus/test";
import {
  type Around,
  builtHandledKeys,
  carriedComponents,
  type ConsumerProps,
  renderBuilt,
  renderBuiltTwice,
  renderBuiltUnder,
  renderBuiltWithin,
  type Within,
} from "#/tests/built-library.ts";
import { type ComponentName, fixtures } from "#/tests/fixtures.ts";
import { elementsOf } from "#/tests/markup.ts";

const childrenProp = "children";

const handledOffEveryElement = builtHandledKeys.filter((key) => key !== "class" && key !== "style");

function isComponentName(name: string): name is ComponentName {
  return Object.hasOwn(fixtures, name);
}

function attributesNamed(html: string, props: readonly string[]): string[] {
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

function withinOf(name: string): Within | undefined {
  const within = isComponentName(name) ? fixtures[name].within : undefined;
  if (within === undefined) return undefined;
  const outer = withinOf(within);
  return {
    name: within,
    props: fixturePropsOf(within),
    ...(outer === undefined ? {} : { within: outer }),
  };
}

export function aroundOf(name: string): Around | undefined {
  if (isComponentName(name) && fixtures[name].standalone) return undefined;
  const carrier =
    (isComponentName(name) ? fixtures[name].carrier : undefined) ??
    carriedComponents[name]?.carrier;
  if (carrier === undefined) return undefined;
  const { carrierProps } = isComponentName(name) ? fixtures[name] : {};
  const within = withinOf(name);
  return {
    carrier,
    props: carrierProps ?? fixturePropsOf(carrier),
    ...(within === undefined ? {} : { within }),
  };
}

function renderGiven(name: string, given: ConsumerProps): string {
  const around = aroundOf(name);
  return around === undefined ? renderBuilt(name, given) : renderBuiltWithin(around, name, given);
}

export function renderUnderTheme(name: string, theme: object, props: ConsumerProps): string {
  return renderBuiltUnder(theme, name, { ...fixturePropsOf(name), ...props }, aroundOf(name));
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

export function render(name: string, props: ConsumerProps = {}): string {
  const fixtureProps = fixturePropsOf(name);
  const html = withoutItsTarget(name, renderGiven(name, { ...fixtureProps, ...props }));
  const byThePart = givenToAPart(props);
  const namedBy = isComponentName(name) ? fixtures[name].namedBy : undefined;
  expect(
    attributesNamed(
      html,
      Object.keys(fixtureProps).filter(
        (prop) => prop !== childrenProp && prop !== namedBy && !byThePart.has(prop),
      ),
    ),
    `${name} keeps every prop its fixture gives, but children and its required name, off its elements`,
  ).toEqual([]);
  expect(
    attributesNamed(html, handledOffEveryElement),
    "no prop that createParts handles, but class and style, reaches an element as an attribute",
  ).toEqual([]);
  return html;
}

export function propsThatShow(name: string, prop: string): Readonly<Record<string, unknown>> {
  const shownWith: object = fixtures[name as keyof typeof fixtures]?.shownWith ?? {};
  return { ...Object(new Map(Object.entries(shownWith)).get(prop)) };
}

export function readsInOneRender(name: string, prop: string): number {
  const props = { ...fixturePropsOf(name), ...propsThatShow(name, prop) };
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
