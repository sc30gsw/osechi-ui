import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import { enclosingAtRules } from "#/tests/cascade-layers.ts";
import { descendants, parse, staticPropertyName, ts } from "../../../scripts/syntax";

type Condition =
  | { readonly kind: "all" | "any"; readonly of: readonly Condition[] }
  | { readonly kind: "not"; readonly of: Condition }
  | { readonly kind: "fact"; readonly subject: string; readonly value: string | undefined };

type AtomicRule = {
  readonly selector: string;
  readonly declarations: string;
  readonly condition: Condition;
  readonly layer: number;
  readonly specificity: number;
  readonly position: number;
};

type State = ReadonlyMap<string, string | undefined>;

const anotherValue = "another value";
const compiledStylesMarker = "$$css";
const listPseudoClasses = [":is", ":where", ":not", ":has"];

const holdsACombinator = (selector: selectorParser.Selector) =>
  selector.nodes.some(selectorParser.isCombinator);

function pseudoClassCondition(node: selectorParser.Pseudo): Condition {
  const whole: Condition = { kind: "fact", subject: String(node).trim(), value: undefined };
  if (node.nodes.length === 0) return whole;
  if (node.value.startsWith(":nth-")) {
    return { kind: "fact", subject: node.value, value: node.nodes.map(String).join(",") };
  }
  if (![":is", ":where", ":not"].includes(node.value) || node.nodes.some(holdsACombinator)) {
    return whole;
  }
  const listed: Condition = { kind: "any", of: node.nodes.map(conditionOf) };
  return node.value === ":not" ? { kind: "not", of: listed } : listed;
}

function conditionOf(selector: selectorParser.Selector): Condition {
  return {
    kind: "all",
    of: selector.nodes.flatMap((node): Condition[] => {
      if (selectorParser.isPseudoClass(node)) return [pseudoClassCondition(node)];
      if (!selectorParser.isAttribute(node)) return [];
      if (node.operator === undefined || node.operator === "=") {
        return [{ kind: "fact", subject: `[${node.attribute}]`, value: node.value }];
      }
      return [{ kind: "fact", subject: String(node).trim(), value: undefined }];
    }),
  };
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

function factsIn(condition: Condition): Extract<Condition, { kind: "fact" }>[] {
  if (condition.kind === "fact") return [condition];
  return condition.kind === "not" ? factsIn(condition.of) : condition.of.flatMap(factsIn);
}

function holds(condition: Condition, state: State): boolean {
  switch (condition.kind) {
    case "all":
      return condition.of.every((part) => holds(part, state));
    case "any":
      return condition.of.some((part) => holds(part, state));
    case "not":
      return !holds(condition.of, state);
    case "fact": {
      const value = state.get(condition.subject);
      return condition.value === undefined ? value !== undefined : value === condition.value;
    }
  }
}

function statesOf(rules: readonly AtomicRule[]): State[] {
  const values = new Map<string, Set<string | undefined>>();
  for (const { subject, value } of rules.flatMap(({ condition }) => factsIn(condition))) {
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
    const layer = around.find((atRule) => atRule.name === "layer")?.params ?? "";
    if (!layers.includes(layer)) layers.push(layer);
    const wrapped = around
      .filter((atRule) => atRule.name !== "layer")
      .map((atRule): Condition => ({
        kind: "fact",
        subject: `@${atRule.name} ${atRule.params}`,
        value: undefined,
      }));
    rules.set(name, {
      selector: [...wrapped.flatMap(factsIn).map(({ subject }) => subject), rule.selector]
        .join(" ")
        .replaceAll(`.${name}`, ""),
      declarations: rule.nodes.map(String).join(";"),
      condition: { kind: "all", of: [...wrapped, conditionOf(selector)] },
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
        const matching = conditions.filter(({ condition }) => holds(condition, state));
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

type CompiledProperty = { readonly part: string; readonly classes: readonly string[] };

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
                classes: property.initializer.text.split(" "),
              },
            ]
          : [],
      ),
    );
}

type BuiltOutput = { readonly dist: string; readonly stylesheet: string };

export function conditionsOutOfOrder({ dist, stylesheet }: BuiltOutput): string[] {
  const rules = atomicRules(stylesheet);
  return readdirSync(dist)
    .filter((entry) => /\.jsx?$/.test(entry))
    .map((entry) => join(dist, entry))
    .filter((file) => readFileSync(file, "utf8").includes(compiledStylesMarker))
    .flatMap((file) =>
      compiledProperties(file).flatMap(({ part, classes }) =>
        overtakenConditions(rules, classes).map(
          (problem) => `${basename(file)} ${part}: ${problem}`,
        ),
      ),
    );
}
