import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import { enclosingAtRules, layersAround } from "#/tests/cascade-layers.ts";
import { descendants, nameOf, parse, staticPropertyName, ts } from "../../../scripts/syntax";

type State = ReadonlyMap<string, string | undefined>;
type Fact = readonly [subject: string, value?: string];
type Condition = { readonly facts: readonly Fact[]; readonly holds: (state: State) => boolean };

type AtomicRule = {
  readonly selector: string;
  readonly declarations: string;
  readonly condition: Condition;
  readonly layer: number;
  readonly specificity: number;
  readonly position: number;
};

const anotherValue = "another value";
const compiledStylesMarker = "$$css";
const listPseudoClasses = [":is", ":where", ":not", ":has"];

const holdsACombinator = (selector: selectorParser.Selector) =>
  selector.nodes.some(selectorParser.isCombinator);

const fact = (subject: string, value?: string): Condition => ({
  facts: [[subject, value]],
  holds: (state) =>
    value === undefined ? state.get(subject) !== undefined : state.get(subject) === value,
});

const all = (of: readonly Condition[]): Condition => ({
  facts: of.flatMap(({ facts }) => facts),
  holds: (state) => of.every(({ holds }) => holds(state)),
});

const not = ({ facts, holds }: Condition): Condition => ({
  facts,
  holds: (state) => !holds(state),
});

const any = (of: readonly Condition[]) => not(all(of.map(not)));

function pseudoClassCondition(node: selectorParser.Pseudo): Condition {
  const place = node.value.startsWith(":nth-") ? node.nodes.map(String).join(",") : "";
  if (/^\d+$/.test(place)) return fact(node.value, place);
  if (![":is", ":where", ":not"].includes(node.value) || node.nodes.some(holdsACombinator)) {
    return fact(String(node).trim());
  }
  const listed = any(node.nodes.map(conditionOf));
  return node.value === ":not" ? not(listed) : listed;
}

function conditionOf(selector: selectorParser.Selector): Condition {
  return all(
    selector.nodes.flatMap((node) => {
      if (selectorParser.isPseudoClass(node)) return [pseudoClassCondition(node)];
      if (!selectorParser.isAttribute(node)) return [];
      return node.operator === undefined || node.operator === "="
        ? [fact(`[${node.attribute}]`, node.value)]
        : [fact(String(node).trim())];
    }),
  );
}

function specificityOf(node: selectorParser.Node): number {
  if (selectorParser.isClassName(node) || selectorParser.isAttribute(node)) return 1;
  if (!selectorParser.isPseudoClass(node)) return 0;
  if (node.value === ":where") return 0;
  if (!listPseudoClasses.includes(node.value)) return 1;
  return Math.max(...node.nodes.map(selectorSpecificity));
}

function selectorSpecificity(selector: selectorParser.Selector): number {
  return selector.nodes.reduce((sum, node) => sum + specificityOf(node), 0);
}

function statesOf(rules: readonly AtomicRule[]): State[] {
  const values = new Map<string, Set<string | undefined>>();
  for (const [subject, value] of rules.flatMap(({ condition }) => condition.facts)) {
    const known = values.get(subject) ?? new Set([undefined, anotherValue]);
    values.set(subject, value === undefined ? known : known.add(value));
  }
  return [...values].reduce<State[]>(
    (states, [subject, possible]) =>
      states.flatMap((state) =>
        [...possible].map((value): State => new Map([...state, [subject, value]])),
      ),
    [new Map()],
  );
}

export function atomicRules(css: string): ReadonlyMap<string, AtomicRule> {
  const rules = new Map<string, AtomicRule>();
  const layers: string[] = [];
  let position = 0;
  postcss.parse(css).walkRules((rule) => {
    position += 1;
    const [selector] = selectorParser().astSync(rule.selector).nodes;
    const name = selector.nodes.find(selectorParser.isClassName)?.value;
    if (name === undefined || rules.has(name)) return;
    const around = enclosingAtRules(rule);
    const layer = layersAround(rule).toReversed().join(".");
    if (!layers.includes(layer)) layers.push(layer);
    const wrapped = around
      .filter((atRule) => atRule.name !== "layer")
      .map((atRule) => `@${atRule.name} ${atRule.params}`);
    rules.set(name, {
      selector: [...wrapped, rule.selector].join(" ").replaceAll(`.${name}`, ""),
      declarations: rule.nodes.map(String).join(";"),
      condition: all([...wrapped.map((name) => fact(name)), conditionOf(selector)]),
      layer: layers.indexOf(layer),
      specificity: selectorSpecificity(selector),
      position,
    });
  });
  return rules;
}

const inCascadeOrder = (a: AtomicRule, b: AtomicRule) =>
  a.layer - b.layer || a.specificity - b.specificity || a.position - b.position;

export function overtakenConditions(
  rules: ReadonlyMap<string, AtomicRule>,
  written: readonly string[],
): string[] {
  const conditions = written.flatMap((name) => rules.get(name) ?? []);
  return [
    ...new Set(
      statesOf(conditions).flatMap((state) => {
        const matching = conditions.filter(({ condition }) => condition.holds(state));
        const winner = matching.toSorted(inCascadeOrder).at(-1);
        const last = matching.at(-1);
        return winner === undefined ||
          last === undefined ||
          winner.declarations === last.declarations
          ? []
          : [
              `${winner.selector} {${winner.declarations}} wins over ${last.selector} {${last.declarations}}, which is written after it.`,
            ];
      }),
    ),
  ];
}

export function rulesWithFirst(css: string, first: string): ReadonlyMap<string, AtomicRule> {
  const rules = atomicRules(css);
  const loadedFirst = atomicRules(first);
  return new Map(
    [...rules].map(([name, rule]) => [
      name,
      loadedFirst.has(name) ? { ...rule, position: rule.position - rules.size * 2 } : rule,
    ]),
  );
}

export function conditionsALaterFileOvertakes(
  rules: ReadonlyMap<string, AtomicRule>,
  files: ReadonlyMap<string, ReadonlySet<string>>,
  written: readonly string[],
): string[] {
  const partsRepeated = new Map(
    [...files].map(([file, held]) => [written.filter((name) => held.has(name)).join(" "), file]),
  );
  return [...partsRepeated].flatMap(([repeated, file]) => {
    if (repeated === "" || repeated === written.join(" ")) return [];
    const loadedAgain = new Set(repeated.split(" "));
    const reordered = new Map(
      written.flatMap((name): [string, AtomicRule][] => {
        const rule = rules.get(name);
        if (rule === undefined) return [];
        const position = rule.position + (loadedAgain.has(name) ? rules.size * 2 : 0);
        return [[name, { ...rule, position }]];
      }),
    );
    return overtakenConditions(reordered, written).map(
      (problem) => `With ${file} loaded last, ${problem}`,
    );
  });
}

type CompiledProperty = {
  readonly part: string;
  readonly property: string;
  readonly classes: readonly string[];
};

function compiledProperties(file: string): CompiledProperty[] {
  const source = parse(file);
  return descendants(source)
    .filter(ts.isObjectLiteralExpression)
    .filter((object) =>
      object.properties.some(
        (property) =>
          ts.isPropertyAssignment(property) &&
          staticPropertyName(property) === compiledStylesMarker,
      ),
    )
    .flatMap((object) =>
      object.properties.flatMap((property) =>
        ts.isPropertyAssignment(property) && ts.isStringLiteral(property.initializer)
          ? [
              {
                part: ts.isPropertyAssignment(object.parent)
                  ? object.parent.name.getText(source)
                  : "",
                property: nameOf(property),
                classes: property.initializer.text.split(" "),
              },
            ]
          : [],
      ),
    );
}

type BuiltOutput = { readonly dist: string; readonly stylesheet: string };

const filesWithStyles = (dist: string) =>
  readdirSync(dist)
    .filter((entry) => /\.jsx?$/.test(entry))
    .map((entry) => join(dist, entry))
    .filter((file) => readFileSync(file, "utf8").includes(compiledStylesMarker));

export function propertiesByClass({ dist }: BuiltOutput): ReadonlyMap<string, string> {
  return new Map(
    filesWithStyles(dist)
      .flatMap(compiledProperties)
      .flatMap(({ property, classes }) =>
        classes.map((name): [string, string] => [name, property]),
      ),
  );
}

export function conditionsOutOfLoadOrder(
  dist: string,
  rules: ReadonlyMap<string, AtomicRule>,
  files: ReadonlyMap<string, ReadonlySet<string>>,
): string[] {
  return filesWithStyles(dist).flatMap((file) =>
    compiledProperties(file).flatMap(({ part, classes }) =>
      conditionsALaterFileOvertakes(rules, files, classes).map(
        (problem) => `${basename(file)} ${part}: ${problem}`,
      ),
    ),
  );
}

export function conditionsOutOfOrder({ dist, stylesheet }: BuiltOutput): string[] {
  const rules = atomicRules(stylesheet);
  return filesWithStyles(dist).flatMap((file) =>
    compiledProperties(file).flatMap(({ part, classes }) =>
      overtakenConditions(rules, classes).map((problem) => `${basename(file)} ${part}: ${problem}`),
    ),
  );
}
