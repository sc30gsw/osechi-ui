import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import {
  checkCompiled,
  compileModel,
  type ModelStart,
  startGuardOf,
} from "#/scripts/formal/run.ts";
import { parseStateGraph, type GraphState, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { tlaText, type TlaValue, type Vars } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { parseText, ts } from "#/scripts/syntax.ts";

export type ChartSetup = ModelStart;
type ChartFiles = { folder: string; spec: string; config: string; shim: string };
type StateVariable = { name: string; isSet: boolean };
type Rules = {
  invariants: string[];
  always: string[];
  leadsTo: { name: string; to: string }[];
  fair: { name: string; strong: boolean }[];
};
type Evaluator = {
  state: (state: Record<string, unknown>) => Record<string, boolean>;
  step: (
    state: Record<string, unknown>,
    before: Record<string, unknown>,
  ) => Record<string, boolean>;
};

const shimScript = join(import.meta.dirname, "tla-ts-java.ts");
const setupPredicate = "PlaygroundSetup";
const setupSpecification = "PlaygroundSpec";
const taggedExport = /\/\*\*\s*@(\w+)(?:\s+(\w+))?\s*\*\/\s*export const (\w+)/g;
const startGuard = /^\s*if\s*\([\s\S]*\)\s*process\.exit\(\);\s*$/;

export const modelSuffix = ".model.ts";

export function besideModel(model: string, suffix: string): string {
  if (!model.endsWith(modelSuffix)) {
    throw new Error(`${model}: a model's name ends with ${modelSuffix}.`);
  }
  return `${model.slice(0, -modelSuffix.length)}${suffix}`;
}

function chartModuleOf(module: string): string {
  return `${module.replace(/Model$/, "")}Chart`;
}

function chartSpecOf(module: string, setup: ChartSetup): string {
  const names = Object.keys(setup);
  if (names.length === 0) {
    throw new Error(
      `${module}: the chart setup pins no variable, so the chart would draw every setup of the model. Name the variables of the setup the playground renders.`,
    );
  }
  return `${[
    `---- MODULE ${chartModuleOf(module)} ----`,
    `EXTENDS ${module}`,
    `${setupPredicate} ==`,
    ...names.map((name) => `  /\\ ${name} = ${tlaText(setup[name])}`),
    `${setupSpecification} == ${setupPredicate} /\\ Spec`,
    "====",
  ].join("\n")}\n`;
}

function stateVariablesOf(model: string, source: string): StateVariable[] {
  return parseText(source, ".ts").statements.flatMap((statement) => {
    if (!ts.isVariableStatement(statement) || !/^\s*let\b/.test(statement.getText())) return [];
    return statement.declarationList.declarations.map((declaration) => {
      const type = declaration.type?.getText() ?? "";
      if (/\[\]$|^Array</.test(type)) {
        throw new Error(
          `${model}: ${declaration.name.getText()} holds an array, which a chart cannot tell from a set yet.`,
        );
      }
      return { name: declaration.name.getText(), isSet: /^(?:Readonly)?Set</.test(type) };
    });
  });
}

function rulesOf(source: string, config: string): Rules {
  const tagged = [...source.matchAll(taggedExport)].map(([, tag, argument, name]) => ({
    tag,
    argument,
    name,
  }));
  return {
    invariants: [...config.matchAll(/^INVARIANT (\w+)$/gm)].map(([, name]) => name),
    always: tagged.filter(({ tag }) => tag === "always").map(({ name }) => name),
    leadsTo: tagged
      .filter(({ tag }) => tag === "leadsTo")
      .map(({ name, argument }) => ({ name, to: argument })),
    fair: tagged
      .filter(({ tag }) => tag === "fair" || tag === "strongFair")
      .map(({ name, tag }) => ({ name, strong: tag === "strongFair" })),
  };
}

function checkTheTagsAreKnown(model: string, source: string, config: string, rules: Rules): void {
  const known = new Set(["always", "leadsTo", "fair", "strongFair"]);
  const unknown = [...source.matchAll(taggedExport)].filter(([, tag]) => !known.has(tag));
  const properties = [...config.matchAll(/^PROPERTY (\w+)$/gm)].map(([, name]) => name);
  const drawn = new Set([...rules.always, ...rules.leadsTo.map(({ name }) => name)]);
  const undrawn = properties.filter((name) => !drawn.has(name));
  if (unknown.length > 0 || undrawn.length > 0) {
    throw new Error(
      `${model}: a chart draws @always and @leadsTo properties and @fair actions; ${[...unknown.map(([, tag, , name]) => `@${tag} on ${name}`), ...undrawn].join(", ")} it cannot draw yet.`,
    );
  }
}

async function evaluatorOf(
  bundle: string,
  variables: readonly StateVariable[],
  rules: Rules,
): Promise<Evaluator> {
  const kept = parseText(bundle, ".ts")
    .statements.map((statement) => bundle.slice(statement.pos, statement.end))
    .filter((text) => !startGuard.test(text));
  const assign = variables
    .map(({ name }) => `  ${name} = state[${JSON.stringify(name)}] as typeof ${name};`)
    .join("\n");
  const statePredicates = [
    ...rules.invariants,
    ...rules.leadsTo.flatMap(({ name, to }) => [name, to]),
  ];
  const source = [
    ...kept,
    `\nexport function chartState(state: Record<string, unknown>): Record<string, boolean> {\n${assign}\n  return { ${statePredicates.map((name) => `${name}: ${name}()`).join(", ")} };\n}\n`,
    `\nexport function chartStep(state: Record<string, unknown>, before: Record<string, unknown>): Record<string, boolean> {\n${assign}\n  return { ${rules.always.map((name) => `${name}: ${name}(before as never)`).join(", ")} };\n}\n`,
  ].join("");
  const folder = mkdtempSync(join(tmpdir(), "osechi-chart-rules-"));
  try {
    const file = join(folder, "rules.ts");
    writeFileSync(file, source);
    const loaded: { chartState: Evaluator["state"]; chartStep: Evaluator["step"] } = await import(
      pathToFileURL(file).href
    );
    return { state: loaded.chartState, step: loaded.chartStep };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function asProgramValue(value: TlaValue, isSet: boolean): unknown {
  if (Array.isArray(value)) return isSet ? new Set(value) : value;
  return value;
}

function programStateOf(vars: Vars, variables: readonly StateVariable[]): Record<string, unknown> {
  return Object.fromEntries(
    variables.map(({ name, isSet }) => [name, asProgramValue(vars[name], isSet)]),
  );
}

function tupleOf(vars: Vars, variables: readonly StateVariable[]): string {
  return variables.map(({ name }) => tlaText(vars[name])).join(", ");
}

function setOf(tuples: readonly string[]): string {
  return `{${[...new Set(tuples)].map((tuple) => `<<${tuple}>>`).join(", ")}}`;
}

function stateIs(vars: Vars, variables: readonly StateVariable[], primed: boolean): string {
  return variables
    .map(({ name }) => `${name}${primed ? "'" : ""} = ${tlaText(vars[name])}`)
    .join(" /\\ ");
}

function transcriptOf(
  module: string,
  graph: StateGraph,
  variables: readonly StateVariable[],
  rules: Rules,
  evaluator: Evaluator,
): string {
  const states = [...graph.states.values()];
  const varsOf = (id: string) => (graph.states.get(id) as GraphState).vars;
  const names = variables.map(({ name }) => name);
  const tuple = `<<${names.join(", ")}>>`;
  const truth = new Map(
    states.map(({ id, vars }) => [id, evaluator.state(programStateOf(vars, variables))]),
  );
  const holdingIn = (name: string) =>
    setOf(
      states
        .filter(({ id }) => truth.get(id)?.[name] === true)
        .map(({ vars }) => tupleOf(vars, variables)),
    );
  const actions = new Map<string, { arity: number; steps: string[]; parameters: TlaValue[][] }>();
  for (const edge of graph.edges) {
    const known = actions.get(edge.action) ?? {
      arity: edge.parameters.length,
      steps: [],
      parameters: [],
    };
    const bound = edge.parameters.map(
      (parameter, index) => `p${index + 1} = ${tlaText(parameter)}`,
    );
    known.steps.push(
      [
        ...bound,
        stateIs(varsOf(edge.from), variables, false),
        stateIs(varsOf(edge.to), variables, true),
      ].join(" /\\ "),
    );
    known.parameters.push(edge.parameters);
    actions.set(edge.action, known);
  }
  const headOf = (name: string, arity: number) =>
    arity === 0
      ? name
      : `${name}(${Array.from({ length: arity }, (_, index) => `p${index + 1}`).join(", ")})`;
  const domainsOf = ({ arity, parameters }: { arity: number; parameters: TlaValue[][] }) =>
    Array.from(
      { length: arity },
      (_, index) =>
        `p${index + 1} \\in {${[...new Set(parameters.map((values) => tlaText(values[index])))].join(", ")}}`,
    ).join(", ");
  const taken = (name: string) => {
    const action = actions.get(name);
    if (action === undefined) return undefined;
    return action.arity === 0 ? name : `(\\E ${domainsOf(action)} : ${headOf(name, action.arity)})`;
  };
  const fairness = rules.fair.flatMap(({ name, strong }) => {
    const action = actions.get(name);
    if (action === undefined) return [];
    const fair = `${strong ? "SF" : "WF"}_vars(${headOf(name, action.arity)})`;
    return [action.arity === 0 ? fair : `(\\A ${domainsOf(action)} : ${fair})`];
  });
  const allowed = (name: string) =>
    setOf(
      graph.edges
        .filter(
          ({ from, to }) =>
            evaluator.step(
              programStateOf(varsOf(to), variables),
              programStateOf(varsOf(from), variables),
            )[name] === true,
        )
        .map(
          ({ from, to }) =>
            `${tupleOf(varsOf(from), variables)}, ${tupleOf(varsOf(to), variables)}`,
        ),
    );
  return `${[
    `---- MODULE ${module} ----`,
    "CONSTANTS Null, Undefined",
    `VARIABLES ${names.join(", ")}`,
    `vars == ${tuple}`,
    `Init ==\n${states
      .filter(({ initial }) => initial)
      .map(({ vars }) => `  \\/ (${stateIs(vars, variables, false)})`)
      .join("\n")}`,
    ...[...actions].map(
      ([name, { arity, steps }]) =>
        `${headOf(name, arity)} ==\n${steps.map((step) => `  \\/ (${step})`).join("\n")}`,
    ),
    `Next == ${actions.size === 0 ? "FALSE" : [...actions.keys()].map(taken).join(" \\/ ")}`,
    `Spec == Init /\\ [][Next]_vars${fairness.map((fair) => ` /\\ ${fair}`).join("")}`,
    ...rules.invariants.map((name) => `${name} == ${tuple} \\in ${holdingIn(name)}`),
    ...rules.always.map(
      (name) =>
        `${name} == [][<<${names.join(", ")}, ${names.map((variable) => `${variable}'`).join(", ")}>> \\in ${allowed(name)}]_vars`,
    ),
    ...rules.leadsTo.map(
      ({ name, to }) =>
        `${name} == (${tuple} \\in ${holdingIn(name)}) ~> (${tuple} \\in ${holdingIn(to)})`,
    ),
    "====",
  ].join("\n")}\n`;
}

function configOf(rules: Rules, specification: string): string {
  const properties = [...rules.always, ...rules.leadsTo.map(({ name }) => name)];
  return `${[
    "CONSTANTS",
    "  Null = Null",
    "  Undefined = Undefined",
    `SPECIFICATION ${specification}`,
    ...(rules.invariants.length === 0 ? [] : [`INVARIANTS ${rules.invariants.join(" ")}`]),
    ...(properties.length === 0 ? [] : [`PROPERTIES ${properties.join(" ")}`]),
  ].join("\n")}\n`;
}

function shellWord(text: string): string {
  return `'${text.replaceAll("'", "'\\''")}'`;
}

export function shimLineOf(node: string, script: string): string {
  return `exec ${shellWord(node)} ${shellWord(script)} "$@"`;
}

async function setupGraphOf(
  model: string,
  module: string,
  modelSource: string,
  setup: ChartSetup,
): Promise<StateGraph> {
  const fromTheSetup = await compileModel(model, `${modelSource}\n${startGuardOf([setup])}`);
  const dumped: string[] = [];
  const checked = await checkCompiled(fromTheSetup, {
    overrides: { invariants: [], properties: [], checkDeadlock: false },
    dump: { path: "graph.dot", dot: true, actionLabels: true },
    writeFile: (_path, content) => {
      dumped.push(typeof content === "string" ? content : new TextDecoder().decode(content));
    },
  });
  if (checked.status !== "success") {
    throw new Error(
      `${model}: tla-ts could not check the chart's setup: ${checked.status}${checked.failure === undefined ? "" : `, ${checked.failure.message}`}.`,
    );
  }
  const graph = parseStateGraph(dumped.join(""));
  if (![...graph.states.values()].some(({ initial }) => initial)) {
    throw new Error(
      `${model}: no initial state of ${module} matches the chart's setup, so the chart would draw nothing and pass every rule. Pin the variables of a setup the model starts in.`,
    );
  }
  return graph;
}

export async function checkAndWriteChartFiles(
  model: string,
  setup: ChartSetup,
  source?: string,
): Promise<ChartFiles> {
  const modelSource = source ?? readFileSync(join(repositoryRoot, model), "utf8");
  const compiled = await compileModel(model, modelSource);
  const { module } = compiled;
  const chartSpec = chartSpecOf(module, setup);
  const variables = stateVariablesOf(model, modelSource);
  const rules = rulesOf(modelSource, compiled.spec.config);
  checkTheTagsAreKnown(model, modelSource, compiled.spec.config, rules);
  const graph = await setupGraphOf(model, module, modelSource, setup);
  const evaluator = await evaluatorOf(compiled.source, variables, rules);
  mkdirSync(formalScratchRoot, { recursive: true });
  const folder = mkdtempSync(join(formalScratchRoot, `${chartModuleOf(module)}-`));
  const files = {
    folder,
    spec: join(folder, `${chartModuleOf(module)}.tla`),
    config: join(folder, `${chartModuleOf(module)}.cfg`),
    shim: join(folder, "java"),
  };
  writeFileSync(
    join(folder, `${module}.tla`),
    transcriptOf(module, graph, variables, rules, evaluator),
  );
  writeFileSync(join(folder, `${module}.cfg`), configOf(rules, "Spec"));
  writeFileSync(files.spec, chartSpec);
  writeFileSync(files.config, configOf(rules, setupSpecification));
  writeFileSync(files.shim, `#!/bin/sh\n${shimLineOf(process.execPath, shimScript)}\n`);
  chmodSync(files.shim, 0o755);
  return files;
}
