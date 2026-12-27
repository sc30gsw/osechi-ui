import { expect, test } from "vite-plus/test";
import { resolvedDeclarationsOf } from "#/src/css-variables-resolver.ts";

test("a variable is written once when both schemes give it the same value, and per scheme when they do not", () => {
  const given = {
    variables: { "--both": "1", "--over": "1", "--under": "1" },
    light: { "--over": "2", "--light": "3", "--same": "4" },
    dark: { "--over": "5", "--dark": "6", "--same": "4", "--under": "7" },
  };
  expect(resolvedDeclarationsOf(given)).toEqual([
    "--both:1;",
    "--over:var(--osechic-in-dark,2)var(--osechic-in-light,5);",
    "--under:var(--osechic-in-dark,1)var(--osechic-in-light,7);",
    "--light:var(--osechic-in-light)3;",
    "--same:4;",
    "--dark:var(--osechic-in-dark)6;",
  ]);
});

test("a name that is no custom property or is the library's own, and a value that cannot be written, are left out", () => {
  const variables = {
    color: "red",
    "x--a": "1",
    "--a b": "1",
    "--osechic-in-dark": "1",
    "--sx-light-hidden": "1",
    "--number": 5,
    "--open": "a;b",
    "--kept": "1",
  };
  expect(resolvedDeclarationsOf({ variables, light: "--a:1", dark: undefined })).toEqual([
    "--kept:1;",
  ]);
  expect([undefined, "--a:1", ["--a:1"]].map(resolvedDeclarationsOf)).toEqual([[], [], []]);
});
