import { basename } from "node:path";
import { expect, test } from "vite-plus/test";
import { sceneRenders } from "#/src/scenes.ts";
import { codeOf } from "#/src/print-element.ts";
import { sceneFilesIn, sceneTextOf, scenesIn } from "../../../scripts/configurator-scenes.ts";
import { printedPropsOf, specsOfEachComponent } from "../../../scripts/story-controls.ts";

const scene = (body: string) => `import { Box, type BoxProps } from "@solix/core";

export function Demo(props: BoxProps) {
  return ${body};
}
`;

test("every scene is the scene of a component the library exports, the configurator renders each one, and the printed text of each is its module with Demo taking no props, no import of their type and no spread", () => {
  const files = sceneFilesIn().map((file) => basename(file, ".tsx"));
  const components = Object.keys(specsOfEachComponent());
  const texts = Object.entries(scenesIn(undefined, (component) => printedPropsOf(component))).map(
    ([name, { before, after }]) => ({
      name,
      text: codeOf([...before, ...after]),
    }),
  );

  expect(files.filter((name) => !components.includes(name))).toEqual([]);
  expect(Object.keys(sceneRenders).sort()).toEqual([...files].sort());
  for (const { name, text } of texts) {
    expect(text, name).toContain("export function Demo()");
    expect(text, name).not.toMatch(/\bprops\b/);
    expect(text, name).not.toContain(`type ${name}Props`);
  }
});

test("a scene is refused when it does not spread its props exactly once, or reads them anywhere else", () => {
  expect(() => sceneTextOf("Twice.tsx", scene("<Box {...props}><Box {...props} /></Box>"))).toThrow(
    "spreads them 2 times",
  );
  expect(() => sceneTextOf("None.tsx", scene("<Box />"))).toThrow("spreads them 0 times");
  expect(() =>
    sceneTextOf("Reads.tsx", scene("<Box {...props} title={String(props.p)} />")),
  ).toThrow("reads its props only in their spread");
  expect(codeOf(Object.values(sceneTextOf("Once.tsx", scene("<Box {...props} />"))).flat())).toBe(
    scene("<Box />").replace("props: BoxProps", "").replace(", type BoxProps", ""),
  );
});

test("a scene is refused when the element the configurator sets writes an attribute that a control prints, which the code would then give twice", () => {
  expect(() =>
    sceneTextOf("Writes.tsx", scene('<Box {...props} p="md" />'), new Set(["p"])),
  ).toThrow("which a control prints too");
  expect(() =>
    sceneTextOf("Before.tsx", scene('<Box p="md" {...props} />'), new Set(["p"])),
  ).toThrow("which a control prints too");
  expect(() =>
    sceneTextOf("Inner.tsx", scene('<Box {...props}><Box p="md" /></Box>'), new Set(["p"])),
  ).not.toThrow();
});
