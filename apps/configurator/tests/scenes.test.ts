import { basename } from "node:path";
import { beforeAll, expect, test } from "vite-plus/test";
import { sceneRenders } from "#/src/scenes.ts";
import { codeOf } from "#/src/print-element.ts";
import { initials } from "#/tests/support/inputs.ts";
import { sceneFilesIn, sceneTextOf, scenesIn } from "../../../scripts/configurator-scenes.ts";
import { unprintedPropsOf, specsOfEachComponent } from "../../../scripts/story-controls.ts";
import { analyseTheLibraryFirst } from "../../../tests/support/every-component.ts";

const scene = (body: string) => `import { Box, type BoxProps } from "@osechi/core";

export function Demo(props: BoxProps) {
  return ${body};
}
`;

let texts: Record<string, string> = {};
let closesItself = new Set<string>();

analyseTheLibraryFirst();

beforeAll(() => {
  const scenes = Object.entries(scenesIn(undefined, (component) => unprintedPropsOf(component)));
  texts = Object.fromEntries(
    scenes.map(([name, { before, after }]) => [name, codeOf([...before, ...after])]),
  );
  closesItself = new Set(
    scenes.flatMap(([name, { after }]) =>
      codeOf(after).trimStart().startsWith("/>") ? [name] : [],
    ),
  );
});

const sceneNames = sceneFilesIn().map((file) => basename(file, ".tsx"));

test(
  "every scene is the scene of a component the library exports, and the configurator renders each one",
  { tags: ["rule:part-compound-stateful-component"] },
  () => {
    const components = Object.keys(specsOfEachComponent());

    expect(sceneNames.filter((name) => !components.includes(name))).toEqual([]);
    expect(Object.keys(sceneRenders).sort()).toEqual([...sceneNames].sort());
  },
);

test.for(sceneNames)(
  "the printed text of the %s scene is its module with Demo taking no props, no import of their type and no spread",
  { tags: ["rule:part-compound-stateful-component"] },
  (name) => {
    const text = texts[name];

    expect(text, `${name} has no printed text`).toBeDefined();
    expect(text, name).toContain("export function Demo()");
    expect(text.replace(/\bprops\.[A-Za-z_$][\w$]*/g, ""), name).not.toMatch(/\bprops\b/);
    expect(text, name).not.toContain(`type ${name}Props`);
  },
);

test("a scene writes content in a component that starts with text, since the configurator passes it no children", () => {
  const startWithText = sceneNames.filter(
    (name) => typeof initials[name]?.["children"] === "string",
  );

  expect(startWithText).not.toEqual([]);
  expect(startWithText.filter((name) => closesItself.has(name))).toEqual([]);
});

test("a scene is refused when it does not spread its props exactly once, or reads them anywhere else", () => {
  expect(() => sceneTextOf("Twice.tsx", scene("<Box {...props}><Box {...props} /></Box>"))).toThrow(
    "spreads them 2 times",
  );
  expect(() => sceneTextOf("None.tsx", scene("<Box />"))).toThrow("spreads them 0 times");
  expect(() => sceneTextOf("Reads.tsx", scene("<Box {...props} title={String(props)} />"))).toThrow(
    "reads its props only in their spread",
  );
  expect(() => sceneTextOf("Computed.tsx", scene('<Box {...props} title={props["p"]} />'))).toThrow(
    "reads its props only in their spread",
  );
  expect(() =>
    sceneTextOf("Member.tsx", scene("<Box {...props}><Box title={props.p} /></Box>")),
  ).not.toThrow();
  expect(codeOf(Object.values(sceneTextOf("Once.tsx", scene("<Box {...props} />"))).flat())).toBe(
    scene("<Box />").replace("props: BoxProps", "").replace(", type BoxProps", ""),
  );
});

test("a scene is refused when the element the configurator sets writes any attribute that is not an unprinted prop, declared or not, which the code could then give twice", () => {
  expect(() => sceneTextOf("Writes.tsx", scene('<Box {...props} p="md" />'))).toThrow(
    "which a control or arg may print too",
  );
  expect(() => sceneTextOf("Before.tsx", scene('<Box p="md" {...props} />'))).toThrow(
    "which a control or arg may print too",
  );
  expect(() =>
    sceneTextOf("Undeclared.tsx", scene('<Box aria-label="Account" {...props} />')),
  ).toThrow("which a control or arg may print too");
  expect(() =>
    sceneTextOf(
      "Unprinted.tsx",
      scene("<Box {...props} onClick={() => {}} />"),
      new Set(["onClick"]),
    ),
  ).not.toThrow();
  expect(() =>
    sceneTextOf("Inner.tsx", scene('<Box {...props}><Box p="md" /></Box>')),
  ).not.toThrow();
});

test("scenesIn skips scene files whose component is not in the given components set", () => {
  const [included] = sceneFilesIn().map((file) => basename(file, ".tsx"));
  expect(included).toBeDefined();
  if (included === undefined) return;
  const only = scenesIn(undefined, unprintedPropsOf, new Set([included]));
  expect(Object.keys(only)).toEqual([included]);
});
