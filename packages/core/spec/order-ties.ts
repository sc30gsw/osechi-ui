import { componentLayer } from "#/src/layers.ts";
import { stylePropClassPrefix } from "#/src/style-prop-table.ts";

interface Declared {
  readonly className: string;
  readonly place: string;
  readonly position: number;
  readonly value: string;
}

const compiledClass = new RegExp(`\\.(${stylePropClassPrefix}[\\w-]+)`, "g");
const componentLayerBlock = `@layer ${componentLayer}`;

type Placed = Omit<Declared, "position">;

function declaredIn(rules: CSSRuleList, around: string): Placed[] {
  return [...rules].flatMap((rule) => {
    if (rule instanceof CSSLayerBlockRule) {
      return declaredIn(rule.cssRules, `${around} @layer ${rule.name}`);
    }
    if (rule instanceof CSSMediaRule) {
      return declaredIn(rule.cssRules, `${around} @media ${rule.conditionText}`);
    }
    if (!(rule instanceof CSSStyleRule) || !around.includes(componentLayerBlock)) return [];
    const [className, ...others] = new Set(
      [...rule.selectorText.matchAll(compiledClass)].flatMap(([, name]) => name ?? []),
    );
    if (className === undefined || others.length > 0) return [];
    const shape = rule.selectorText.replaceAll(className, "&");
    return [...rule.style].map((property) => ({
      className,
      place: `${around} ${shape} { ${property} }`,
      value: rule.style.getPropertyValue(property),
    }));
  });
}

const readSheets = new WeakMap<CSSStyleSheet, ReadonlyMap<string, readonly Declared[]>>();

function declaredByClass(sheet: CSSStyleSheet): ReadonlyMap<string, readonly Declared[]> {
  const read =
    readSheets.get(sheet) ??
    Map.groupBy(
      declaredIn(sheet.cssRules, "").map((each, position) => ({ ...each, position })),
      ({ className }) => className,
    );
  readSheets.set(sheet, read);
  return read;
}

function classesIn(stylesheet: string): ReadonlySet<string> {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(stylesheet);
  return new Set(declaredByClass(sheet).keys());
}

const baseStylesheet = await fetch(new URL("../dist/styles/base.css", import.meta.url), {
  headers: { Accept: "text/css" },
});
const classesOfTheBase = classesIn(await baseStylesheet.text());

function declaredOn(element: Element): Declared[] {
  return [...document.styleSheets].flatMap((sheet) => {
    const byClass = declaredByClass(sheet);
    return [...element.classList]
      .flatMap((className) => byClass.get(className) ?? [])
      .toSorted((one, other) => one.position - other.position);
  });
}

function loadInOneOrder(declared: readonly Declared[], base: ReadonlySet<string>): boolean {
  const isInTheBase = ({ className }: Declared) => base.has(className);
  const later = declared.filter((each) => !isInTheBase(each));
  return (
    new Set(later.map(({ value }) => value)).size < 2 &&
    declared.findLastIndex(isInTheBase) < declared.length - later.length
  );
}

function tiesOn(element: Element, base: ReadonlySet<string>): string[] {
  const places = Map.groupBy(declaredOn(element), ({ place }) => place);
  return [...places]
    .map(([place, declared]) => ({
      place,
      declared,
      values: new Set(declared.map(({ value }) => value)),
    }))
    .filter(({ declared, values }) => values.size > 1 && !loadInOneOrder(declared, base))
    .map(
      ({ place, values }) =>
        `<${element.localName} class="${element.className}"> takes ${[...values].join(" and ")} from${place}. Only the order of the rules picks one, and an app that loads a stylesheet for each component can change that order. Give one of them a more specific condition, or pass the value through a prop.`,
    );
}

export function orderTiesIn(root: Element, base = classesOfTheBase): string[] {
  return [root, ...root.querySelectorAll("*")].flatMap((element) => tiesOn(element, base));
}
