import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  componentPackages,
  composedPackages,
  logicPackages,
  primitivePackages,
} from "#/scripts/libraries.ts";
import { listed, repositoryRoot } from "#/scripts/repository.ts";
import type { TestFilesOfEachProject } from "#/tests/support/global-setup.ts";

export const roadmapFile = "ROADMAP.md";
const stepStatuses = ["not started", "in progress", "merged"] as const;

type StepStatus = (typeof stepStatuses)[number];

type Step = {
  name: string;
  status: StepStatus;
  components: string[];
  hooks: string[];
  mergedWhen?: string;
};

type Leaving = { component: string; replacedBy: string[] };

type Roadmap = { steps: Step[]; leaving: Leaving[] };

export type Built = {
  components: readonly string[];
  carriedBy: Readonly<Record<string, string>>;
  hooks: readonly string[];
};

export type ConditionState = "missing" | "not listed" | "listed";

export type Line = {
  text: string;
  number: number;
  section: string;
  subsection: string | undefined;
};

const stepsSection = "v1.0";
const leavingSection = "Leaving";
const sectionHeading = /^## (.+)$/;
const subsectionHeading = /^### (.+)$/;
const numberedLine = /^(\d+)\. /;
const boldBullet = /^- \*\*/;
const stepLine = /^\d+\. \*\*([^*]+)\*\* \(([^)]+)\)(?:: (.+))?\.$/;
const leavingLine = /^- \*\*([^*]+)\*\* will leave once (.+) (?:is|are) in the built library\.$/;
const componentName = /^[A-Z][A-Za-z0-9]*$/;
const conditionLine = /^- Merged when: `([^`]+)` exists and `vp run verify` lists it\.$/;
const conditionLike = /^\s*- Merged when\b/;
const conditionTemplate = "Merged when: `<test file>` exists and `vp run verify` lists it.";
const listSeparator = /, | and /;
const hookName = /^`(create[A-Z][A-Za-z0-9]*)`$/;
const hooksLine = /^- Hooks: (.+)\.$/;
const hooksLike = /^\s*- Hooks\b/;
const hooksTemplate = "Hooks: `createName` and `createName`.";

export function linesOf(text: string): Line[] {
  let section = "";
  let subsection: string | undefined;
  return text.split("\n").flatMap((raw, index) => {
    const heading = sectionHeading.exec(raw);
    const subheading = subsectionHeading.exec(raw);
    if (heading) {
      section = heading[1];
      subsection = undefined;
      return [];
    }
    if (subheading) {
      subsection = subheading[1];
      return [];
    }
    return [{ text: raw, number: index + 1, section, subsection }];
  });
}

export function where(line: Line): string {
  return `${roadmapFile}:${line.number}`;
}

function namesIn(text: string, line: Line): string[] {
  const names = text.split(listSeparator);
  const notNames = names.filter((name) => !componentName.test(name));
  if (notNames.length > 0) {
    throw new Error(
      `${where(line)}: ${listed(notNames.map((name) => `"${name}"`))} is not a component name. Write the names as Name, Name and Name.`,
    );
  }
  return names;
}

function isStatus(text: string): text is StepStatus {
  return (stepStatuses as readonly string[]).includes(text);
}

function indentUnder(step: number): number {
  return String(step).length + 2;
}

function underStep(step: number, text: string): string {
  return `${" ".repeat(indentUnder(step))}- ${text}`;
}

function readUnderStep(line: Line, step: number, pattern: RegExp, kind: string, template: string) {
  const indent = indentUnder(step);
  const found = line.text.startsWith(`${" ".repeat(indent)}- `)
    ? pattern.exec(line.text.slice(indent))?.[1]
    : undefined;
  if (found === undefined) {
    throw new Error(
      `${where(line)}: write ${kind} as "${underStep(step, template)}", indented ${indent} spaces under its step.`,
    );
  }
  return found;
}

function hooksIn(line: Line, step: number): string[] {
  const listedHooks = readUnderStep(line, step, hooksLine, "the hooks", hooksTemplate);
  return listedHooks.split(listSeparator).map((text) => {
    const name = hookName.exec(text)?.[1];
    if (name === undefined) {
      throw new Error(`${where(line)}: "${text}" is not a hook name. Write it as \`createName\`.`);
    }
    return name;
  });
}

function stepOf(line: Line, index: number, lines: readonly Line[]): { step: Step; under: Under } {
  const parts = stepLine.exec(line.text);
  if (!parts || line.subsection !== undefined) {
    throw new Error(
      `${where(line)}: write a step in the numbered list under ## ${stepsSection}, before any ###, as "1. **Name** (status): Component, Component.", or "1. **Name** (status)." when it adds no component.`,
    );
  }
  const number = Number(numberedLine.exec(line.text)?.[1]);
  if (number !== index + 1) {
    throw new Error(`${where(line)}: number the steps in order; this one is ${index + 1}.`);
  }
  const under = underOf(lines, number);
  const [, name, status, listedComponents] = parts;
  if (!isStatus(status)) {
    throw new Error(
      `${where(line)}: ${name} has the status "${status}". A status is one of ${listed(stepStatuses.map((known) => `"${known}"`))}.`,
    );
  }
  const components = listedComponents === undefined ? [] : namesIn(listedComponents, line);
  const hooks = under.hooks?.names ?? [];
  const checked = components.length > 0 ? "components" : hooks.length > 0 ? "hooks" : undefined;
  const { condition } = under;
  if (condition !== undefined && checked !== undefined) {
    throw new Error(
      `${where(condition.line)}: ${name} adds ${checked}, and the build checks them. Remove the condition.`,
    );
  }
  if (condition === undefined && checked === undefined && status === "merged") {
    throw new Error(
      `${where(line)}: ${name} adds no component or hook, so give it the condition that shows it merged, on the line under it: "${underStep(number, conditionTemplate)}"`,
    );
  }
  return {
    step: {
      name,
      status,
      components,
      hooks,
      ...(condition === undefined ? {} : { mergedWhen: condition.file }),
    },
    under,
  };
}

function leavingOf(line: Line): Leaving {
  const parts = leavingLine.exec(line.text);
  if (!parts) {
    throw new Error(
      `${where(line)}: write a leaving component as "- **Name** will leave once Name and Name are in the built library."`,
    );
  }
  const leaving = namesIn(parts[1], line);
  if (leaving.length !== 1) {
    throw new Error(`${where(line)}: a leaving entry names exactly one component.`);
  }
  return { component: leaving[0], replacedBy: namesIn(parts[2], line) };
}

function isLeavingLine(line: Line): boolean {
  return line.subsection === leavingSection && line.text.startsWith("- ");
}

function isStepLine(line: Line): boolean {
  return !isLeavingLine(line) && (numberedLine.test(line.text) || boldBullet.test(line.text));
}

function placedOnce(placements: readonly { name: string; line: Line }[]): void {
  for (const [index, { name, line }] of placements.entries()) {
    const first = placements.findIndex((placement) => placement.name === name);
    if (first !== index) {
      throw new Error(
        `${where(placements[first].line)} and ${where(line)}: ${name} is placed twice. Place it once.`,
      );
    }
  }
}

type Under = { condition?: { line: Line; file: string }; hooks?: { line: Line; names: string[] } };

function underOf(lines: readonly Line[], step: number): Under {
  const under: Under = {};
  for (const line of lines) {
    if (conditionLike.test(line.text) && under.condition === undefined) {
      under.condition = {
        line,
        file: readUnderStep(line, step, conditionLine, "the condition", conditionTemplate),
      };
    } else if (hooksLike.test(line.text) && under.hooks === undefined) {
      under.hooks = { line, names: hooksIn(line, step) };
    } else {
      throw new Error(`${where(line)}: under a step, write only its Hooks line or its condition.`);
    }
  }
  return under;
}

function linesUnder(v1: readonly Line[], stepLine: Line): Line[] {
  const after = v1.slice(v1.indexOf(stepLine) + 1);
  const end = after.findIndex(
    (line) =>
      line.text.trim() === "" || line.subsection !== stepLine.subsection || isStepLine(line),
  );
  return end === -1 ? after : after.slice(0, end);
}

export function parseRoadmap(text: string): Roadmap {
  const v1 = linesOf(text).filter(({ section }) => section === stepsSection);
  const stepLines = v1.filter(isStepLine);
  const leavingLines = v1.filter(isLeavingLine);
  const linesOfSteps = stepLines.map((line) => linesUnder(v1, line));
  const stray = v1.find(
    (line) =>
      (conditionLike.test(line.text) || hooksLike.test(line.text)) &&
      !linesOfSteps.some((lines) => lines.includes(line)),
  );
  if (stray !== undefined) {
    const kind = conditionLike.test(stray.text) ? "a condition" : "a Hooks line";
    throw new Error(`${where(stray)}: ${kind} goes on the line right under its step.`);
  }
  const read = stepLines.map((line, index) => stepOf(line, index, linesOfSteps[index]));
  const steps = read.map(({ step }) => step);
  const leaving = leavingLines.map(leavingOf);
  placedOnce([
    ...steps.flatMap(({ components }, index) =>
      components.map((name) => ({ name, line: stepLines[index] })),
    ),
    ...read.flatMap(({ under: { hooks } }) =>
      hooks === undefined ? [] : hooks.names.map((name) => ({ name, line: hooks.line })),
    ),
    ...leaving.map(({ component }, index) => ({ name: component, line: leavingLines[index] })),
  ]);
  return { steps, leaving };
}

export function readRoadmapText(): string {
  return readFileSync(join(repositoryRoot, roadmapFile), "utf8");
}

export function readRoadmap(): Roadmap {
  return parseRoadmap(readRoadmapText());
}

function carries(holder: unknown, part: unknown): boolean {
  return (
    (typeof holder === "function" || (typeof holder === "object" && holder !== null)) &&
    Object.getOwnPropertyNames(holder).some(
      (key) => Object.getOwnPropertyDescriptor(holder, key)?.value === part,
    )
  );
}

export function carriersIn(
  library: Readonly<Record<string, unknown>>,
  components: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    components.flatMap((part) => {
      const carrier = components.find(
        (name) => name !== part && carries(library[name], library[part]),
      );
      return carrier === undefined ? [] : [[part, carrier]];
    }),
  );
}

function placed({ steps, leaving }: Roadmap, component: string): boolean {
  return (
    steps.some(({ components }) => components.includes(component)) ||
    leaving.some((entry) => entry.component === component)
  );
}

type Source = { lacks: string; has: string };

const builtLibrary: Source = {
  lacks: "the built library does not export",
  has: "the built library exports",
};

export const hookPackages = listed(
  [...componentPackages, ...composedPackages, ...logicPackages, ...primitivePackages].map(
    ({ name }) => name,
  ),
);

const builtPackages: Source = {
  lacks: `none of ${hookPackages} exports`,
  has: `one of ${hookPackages} exports`,
};

function statusProblems(
  steps: readonly Step[],
  kind: "components" | "hooks",
  exported: readonly string[],
  source: Source,
): string[] {
  return steps.flatMap((step) => {
    const missing = step[kind].filter((name) => !exported.includes(name));
    const landed = step[kind].filter((name) => exported.includes(name));
    if (step.status === "merged" && missing.length > 0) {
      return [
        `${roadmapFile}: ${step.name} is marked merged, but ${source.lacks} ${listed(missing)}. Mark it in progress, or land them.`,
      ];
    }
    return step.status === "not started" && landed.length > 0
      ? [
          `${roadmapFile}: ${step.name} is marked not started, but ${source.has} ${listed(landed)}. Mark it in progress.`,
        ]
      : [];
  });
}

function placementProblems(roadmap: Roadmap, built: Built): string[] {
  return built.components.flatMap((component) => {
    const carrier = built.carriedBy[component];
    if (carrier !== undefined) {
      return placed(roadmap, component)
        ? [
            `${roadmapFile}: the built library carries ${component} as a static member of ${carrier}, so it goes with ${carrier}. Remove it from the roadmap.`,
          ]
        : [];
    }
    return placed(roadmap, component)
      ? []
      : [
          `${roadmapFile}: the built library exports ${component}, which no step lists. Add it to the step it belongs to, or list it as leaving.`,
        ];
  });
}

function leavingProblems({ steps, leaving }: Roadmap, built: Built): string[] {
  return leaving.flatMap(({ component, replacedBy }) => {
    const unplanned = replacedBy.filter(
      (name) => !steps.some(({ components }) => components.includes(name)),
    );
    const landed = replacedBy.every((name) => built.components.includes(name));
    const exported = built.components.includes(component);
    return [
      ...(exported
        ? []
        : [
            `${roadmapFile}: ${component} is listed as leaving, but the built library no longer exports it. Remove it from Leaving.`,
          ]),
      ...(unplanned.length === 0
        ? []
        : [
            `${roadmapFile}: ${component} is replaced by ${listed(unplanned)}, which no step lists. Add them to a step.`,
          ]),
      ...(landed && exported
        ? [
            `${roadmapFile}: ${listed(replacedBy)} ${replacedBy.length === 1 ? "is" : "are"} in the built library, so ${component} leaves now. Remove it from the library and from Leaving.`,
          ]
        : []),
    ];
  });
}

export function roadmapProblems(roadmap: Roadmap, built: Built): string[] {
  return [
    ...statusProblems(roadmap.steps, "components", built.components, builtLibrary),
    ...statusProblems(roadmap.steps, "hooks", built.hooks, builtPackages),
    ...placementProblems(roadmap, built),
    ...leavingProblems(roadmap, built),
  ];
}

export function conditionStateIn(
  testFilesOfEachProject: TestFilesOfEachProject,
): (file: string) => ConditionState {
  const listedFiles = new Set(Object.values(testFilesOfEachProject).flat());
  return (file) => {
    if (!existsSync(join(repositoryRoot, file))) return "missing";
    return listedFiles.has(file) ? "listed" : "not listed";
  };
}

export function conditionProblems(
  steps: readonly Step[],
  stateOf: (file: string) => ConditionState,
): string[] {
  return steps.flatMap(({ name, status, mergedWhen }) => {
    if (mergedWhen === undefined) return [];
    const state = stateOf(mergedWhen);
    if (status === "merged" && state !== "listed") {
      return [
        `${roadmapFile}: ${name} is marked merged, but ${mergedWhen} ${state === "missing" ? "does not exist" : "is not a file `vp run verify` lists"}. Mark it in progress, or land it.`,
      ];
    }
    return status !== "merged" && state === "listed"
      ? [
          `${roadmapFile}: ${name} is marked ${status}, but ${mergedWhen} exists and \`vp run verify\` lists it. Mark it merged.`,
        ]
      : [];
  });
}
