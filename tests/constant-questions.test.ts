import { runInNewContext } from "node:vm";
import solid from "@solidjs/vite-plugin";
import { build } from "vite-plus";
import { expect, test } from "vite-plus/test";
import { withQuestionsThatNeverChange } from "#/scripts/constant-questions.ts";

async function compiled(code: string): Promise<string> {
  const output = await build({
    configFile: false,
    logLevel: "warn",
    plugins: [
      {
        name: "code",
        enforce: "pre",
        resolveId: (id) => (id === "/code.tsx" ? id : { id, external: true }),
        load: (id) => (id === "/code.tsx" ? code : undefined),
      },
      solid(),
    ],
    build: {
      write: false,
      minify: false,
      rolldownOptions: { input: "/code.tsx", preserveEntrySignatures: "strict", treeshake: false },
    },
  });
  const [chunk] = [output].flat().flatMap((each) => ("output" in each ? each.output : []));
  if (chunk?.type !== "chunk") throw new Error("the code gave no script.");
  return chunk.code;
}

const code = (markup: string) => `import { Box } from "./box.js";
declare function stryMutAct_9(...ids: string[]): boolean;
declare function stryCov_9(...ids: string[]): boolean;
declare const given: object;
declare const keep: (element: Element) => void;
export const Part = (props: { ref?: (element: Element) => void }) => ${markup};
`;
const component = (value: string) => code(`<Box when={${value}} />`);

test("a prop that StrykerJS put in a condition is compiled as the fixed value that it was", async () => {
  const wrapped = component(`stryMutAct_9("1") ? {} : (stryCov_9("1", "2"), { given })`);

  expect(await compiled(wrapped)).toContain("get when()");
  expect(await compiled(component("{ given }"))).not.toContain("get when()");
  expect(await compiled(withQuestionsThatNeverChange(wrapped))).not.toContain("get when()");
});

test("a list of refs that StrykerJS put in a condition is still read where a change of it cannot matter", async () => {
  const wrapped = code(
    `<p ref={stryMutAct_9("1") ? [] : (stryCov_9("1"), [(element) => { keep(element); }, props.ref])} />`,
  );
  const readInTheComponent = /var _ref\$ =/;

  expect(await compiled(wrapped)).toMatch(readInTheComponent);
  expect(await compiled(code("<p ref={[keep, props.ref]} />"))).not.toMatch(readInTheComponent);
  expect(await compiled(withQuestionsThatNeverChange(wrapped))).not.toMatch(readInTheComponent);
});

test("a ref of a component that StrykerJS put in a condition still gives the element to a variable outside it, beside props given together", async () => {
  const wrapped = `import { Box } from "./box.js";
let element;
export const Part = () => <Box {...given} ref={stryMutAct_9("1") ? () => undefined : (stryCov_9("1"), (given) => (element = given))} />;
Part();
read = () => element;`;
  const elementAfterRendering = async (source: string) => {
    const context = {
      given: {},
      read: (): unknown => undefined,
      stryMutAct_9: () => false,
      stryCov_9: () => undefined,
      Box: undefined,
      mergeProps: Object.assign.bind(Object, {}),
      createComponent: (_: unknown, props: { ref?: (element: string) => void }) =>
        props.ref?.("the element"),
    };
    runInNewContext((await compiled(source)).replaceAll(/^(?:import|export) .*$/gm, ""), context);
    return context.read();
  };

  expect(await elementAfterRendering(wrapped), "as StrykerJS leaves it").toBeUndefined();
  expect(await elementAfterRendering(withQuestionsThatNeverChange(wrapped))).toBe("the element");
});

test("each question still reaches StrykerJS each time the code runs, and gets its answer", () => {
  const code = withQuestionsThatNeverChange(
    `read = () => {
  stryCov_9("0");
  return stryMutAct_9("1") ? "changed" : (stryCov_9("1", "2"), "as written");
}`,
  );
  const asked: string[][] = [];
  let active = "";
  const run: () => string = runInNewContext(code, {
    read: undefined,
    stryMutAct_9: (id: string) => id === active,
    stryCov_9: (...ids: string[]) => asked.push(ids),
  });

  expect([run(), run()]).toEqual(["as written", "as written"]);
  expect(asked).toEqual([["0"], ["1", "2"], ["0"], ["1", "2"]]);
  active = "1";
  expect(run()).toBe("changed");
});

test("a ref whose braces do not close raises an error that names its question", () => {
  const cut = `<p ref={stryMutAct_9("1") ? [] : (stryCov_9("1"), [(element) => { keep(element);`;
  expect(() => withQuestionsThatNeverChange(cut)).toThrow('ref={stryMutAct_9("1") do not close');
});
