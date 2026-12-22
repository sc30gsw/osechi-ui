import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { parseAll, parseText } from "#/scripts/syntax.ts";
import {
  childrenConditionProblems,
  handWrittenButtonProblems,
  mergeObjectLiteralProblems,
  type Source,
} from "#/scripts/solid-sources.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const coreSourceFiles = globSync("packages/core/src/**/*.{ts,tsx}", { cwd: repositoryRoot });
const parsedCore = parseAll(coreSourceFiles.map((file) => join(repositoryRoot, file)));
const coreSources: Source[] = coreSourceFiles.map((file, index) => ({
  file,
  source: parsedCore[index],
}));

function sourcesOf(files: Record<string, string>): Source[] {
  return Object.entries(files).map(([file, text]) => ({
    file,
    source: parseText(text, file.slice(file.lastIndexOf("."))),
  }));
}

const beforeBfeffdf2 = join(repositoryRoot, "tests/fixtures/solid-sources/bfeffdf2-parent");
const modalSourcesBeforeTheFix = Object.fromEntries(
  ["ModalContent.tsx", "modal-base.ts"].map((file) => [
    `packages/core/src/${file}`,
    readFileSync(join(beforeBfeffdf2, `${file}.txt`), "utf8"),
  ]),
);

test(
  "no function given to children() in packages/core/src reads props.children beside a condition that is not a memo, which the Modal content before bfeffdf2 did",
  { tags: ["rule:children-function-condition-memo"] },
  () => {
    expect(coreSourceFiles.length).toBeGreaterThan(0);
    expect(childrenConditionProblems(coreSources)).toEqual([]);

    expect(childrenConditionProblems(sourcesOf(modalSourcesBeforeTheFix))).toEqual([
      "packages/core/src/ModalContent.tsx:73: the function given to children() reads props.children beside the condition `modal.mountsContent()`, which is not a memo. Memoise the condition with createMemo and read the memo here, as <Show when> does.",
    ]);

    const shapes = sourcesOf({
      "shapes.tsx": [
        "const open = createMemo(() => props.opened);",
        "const a = children(() => (open() ? props.children : undefined));",
        "const b = children(() => props.children ?? props.fallback);",
        "const c = children(() => props.label && props.children);",
        "const d = children(() => { if (props.opened) return props.children; });",
        "const e = children(() => props.icon || fallback());",
        "const f = children(() => props.children.map((child) => child && props.children));",
      ].join("\n"),
    });
    expect(childrenConditionProblems(shapes).map((problem) => problem.split(": the")[0])).toEqual([
      "shapes.tsx:4",
      "shapes.tsx:5",
    ]);
  },
);

test(
  "a function given to children() may test props.children alone, as in a comparison with undefined or a typeof, or a negated memo, also one cast to its accessor type",
  { tags: ["rule:children-function-condition-memo"] },
  () => {
    const shapes = sourcesOf({
      "shapes.tsx": [
        "const shut = createMemo(() => !props.opened) as Accessor<boolean>;",
        "const a = children(() => (props.children === undefined ? fallback : props.children));",
        'const b = children(() => (typeof props.children === "function" ? props.children(api) : props.children));',
        "const c = children(() => !shut() && props.children);",
        "const d = children(() => (!!shut() ? props.children : undefined));",
        "const e = children(() => (props.children === props.fallback ? fallback : props.children));",
        "const f = children(() => !props.opened && props.children);",
      ].join("\n"),
    });
    expect(childrenConditionProblems(shapes).map((problem) => problem.split(": the")[0])).toEqual([
      "shapes.tsx:6",
      "shapes.tsx:7",
    ]);
  },
);

test(
  "a function given to children() may cast the props.children it tests, and may not test a call of props.children, which reads what the function child reads",
  { tags: ["rule:children-function-condition-memo"] },
  () => {
    const shapes = sourcesOf({
      "shapes.tsx": [
        "const a = children(() => ((props.children as JSX.Element) ? props.children : null));",
        'const b = children(() => (typeof (props.children as unknown) === "function" ? props.children(api) : props.children));',
        "const c = children(() => props.children() && props.children);",
        "const d = children(() => (props.children?.() ? props.children : null));",
      ].join("\n"),
    });
    expect(childrenConditionProblems(shapes).map((problem) => problem.split(": the")[0])).toEqual([
      "shapes.tsx:3",
      "shapes.tsx:4",
    ]);
  },
);

test(
  "no function given to merge() in packages/core/src returns an object literal, which a source rebuilt on each run would",
  { tags: ["rule:merge-function-object-literal"] },
  () => {
    expect(mergeObjectLiteralProblems(coreSources)).toEqual([]);

    const shapes = sourcesOf({
      "parts.ts": [
        "const a = merge(props, () => ({ ...filled(props, [theme().defaultProps]) }));",
        "const b = merge(props, function () { if (shown()) return { open: true }; return props; });",
        "const c = merge(props, () => (shown() ? own : props));",
        "const d = merge(props, () => filled(props, [theme().defaultProps]));",
        "const e = merge(props, { get open() { return shown(); } });",
      ].join("\n"),
    });
    expect(mergeObjectLiteralProblems(shapes)).toEqual([
      "parts.ts:1: the function given to merge() returns an object literal. Give merge the object itself, or getters on an object built once.",
      "parts.ts:2: the function given to merge() returns an object literal. Give merge the object itself, or getters on an object built once.",
    ]);
  },
);

test(
  "only button-behaviour.ts in packages/core/src imports the SDK's button or writes a type of button",
  { tags: ["rule:one-module-writes-button"] },
  () => {
    expect(handWrittenButtonProblems(coreSources)).toEqual([]);
  },
);

test(
  "an import of the SDK's button and each spelling of a type of button is a problem, and a type passed on or of another value is not",
  { tags: ["rule:one-module-writes-button"] },
  () => {
    const shapes = sourcesOf({
      "shapes.tsx": [
        'import { button, createBehaviour } from "#/src/headless.ts";',
        'import { button as sdkButton } from "#/src/headless.ts";',
        'const a = <Root {...(isNativeButton() && !("type" in root && isGiven(root.type)) ? { type: "button" } : {})} />;',
        'const b = { get type() { return givenOnRoot("type") ?? (isNativeButton() ? "button" : undefined); } };',
        'const c = <button type="button" />;',
        "const d = <button type={`button`} />;",
        'import { createBehaviour as bound, tabs } from "#/src/headless.ts";',
        "const e = <CloseButton disabled type={props.type} />;",
        'const f = { type: "text", component: "button" };',
      ].join("\n"),
    });
    expect(handWrittenButtonProblems(shapes).map((problem) => problem.split(". Take")[0])).toEqual([
      "shapes.tsx:1: imports the SDK's button",
      "shapes.tsx:2: imports the SDK's button",
      "shapes.tsx:3: writes a button's type by hand",
      "shapes.tsx:4: writes a button's type by hand",
      "shapes.tsx:5: writes a button's type by hand",
      "shapes.tsx:6: writes a button's type by hand",
    ]);
  },
);
