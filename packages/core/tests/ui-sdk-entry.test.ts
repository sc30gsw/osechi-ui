import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vite-plus/test";
import * as sdkTestTools from "@ui-sdk/core/testing";
import * as testTools from "#/dist/testing.js";
import * as entry from "#/dist/ui-sdk.js";

const sdk = join(import.meta.dirname, "../node_modules/@ui-sdk/core/package.json");
const leftOut = ["./renderer", "./testing"];
const isModule = (file: unknown): file is { default: string } =>
  typeof file === "object" && file !== null && "default" in file;

test("the ui-sdk entry hands on every name of every module of the SDK, but for the two that its adapters and its tests use", async () => {
  const { exports } = JSON.parse(readFileSync(sdk, "utf8")) as { exports: Record<string, unknown> };
  const modules = Object.entries(exports).flatMap(([name, file]) =>
    isModule(file) ? [[name, file.default] as const] : [],
  );
  const given: Readonly<Record<string, unknown>> = { ...entry };
  const missing = await Promise.all(
    modules
      .filter(([name]) => !leftOut.includes(name))
      .map(async ([name, file]) => {
        const loaded = (await import(join(dirname(sdk), file))) as Record<string, unknown>;
        return Object.keys(loaded)
          .filter((key) => given[key] !== loaded[key])
          .map((key) => `${key} of ${name}: export it from packages/core/src/ui-sdk.ts.`);
      }),
  );

  expect(modules.map(([name]) => name)).toEqual(expect.arrayContaining(leftOut));
  expect(missing.flat()).toEqual([]);
});

test("the testing entry hands on every test tool of the SDK, and adds checkAgentReach", () => {
  const { checkAgentReach, ...handedOn } = testTools;

  expect(checkAgentReach).toBeTypeOf("function");
  expect(handedOn).toMatchObject({ ...sdkTestTools });
});
