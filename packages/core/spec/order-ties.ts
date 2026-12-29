import { componentLayer } from "#/src/layers.ts";
import { stylePropClassPrefix } from "#/src/style-prop-table.ts";

interface Declared {
  readonly className: string;
  readonly place: string;
  readonly value: string;
}

const compiledClass = new RegExp(`\\.(${stylePropClassPrefix}[\\w-]+)`, "g");
const componentLayerBlock = `@layer ${componentLayer}`;

function declaredIn(rules: CSSRuleList, around: string): Declared[] {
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
    Map.groupBy(declaredIn(sheet.cssRules, ""), ({ className }) => className);
  readSheets.set(sheet, read);
  return read;
}

function declarationsOf(className: string): readonly Declared[] {
  return [...document.styleSheets].flatMap((sheet) => declaredByClass(sheet).get(className) ?? []);
}

function tiesOn(element: Element): string[] {
  const places = Map.groupBy([...element.classList].flatMap(declarationsOf), ({ place }) => place);
  return [...places]
    .map(([place, declared]) => ({ place, values: new Set(declared.map(({ value }) => value)) }))
    .filter(({ values }) => values.size > 1)
    .map(
      ({ place, values }) =>
        `<${element.localName} class="${element.className}"> takes ${[...values].join(" and ")} from${place}. Only the order of the rules picks one, and an app that loads a stylesheet for each component can change that order. Give one of them a more specific condition, or pass the value through a prop.`,
    );
}

export function orderTiesIn(root: Element): string[] {
  return [root, ...root.querySelectorAll("*")].flatMap(tiesOn);
}
