import type { CompiledStyles } from "@stylexjs/stylex";
import { expectTypeOf, test } from "vite-plus/test";
import type { createParts } from "#/src/parts.ts";
import type { TextInputProps } from "#/src/TextInput.tsx";

type OptionsTaken<Options> = Parameters<
  typeof createParts<
    "TextInput",
    Record<"root", CompiledStyles>,
    TextInputProps,
    Options & { readonly forwards: "input" }
  >
>[3];

test(
  "createParts refuses, by type, a fallback beside a part it forwards to another component, and takes the forwarded part alone",
  { tags: ["rule:component-one-shape-function"] },
  () => {
    expectTypeOf<{
      readonly forwards: "input";
      readonly fallback: { readonly "aria-invalid": () => undefined };
    }>().not.toExtend<
      OptionsTaken<{ readonly fallback: { readonly "aria-invalid": () => undefined } }>
    >();
    expectTypeOf<{ readonly forwards: "input" }>().toExtend<OptionsTaken<object>>();
  },
);
