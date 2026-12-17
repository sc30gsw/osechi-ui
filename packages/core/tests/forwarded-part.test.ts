import type { CompiledStyles } from "@stylexjs/stylex";
import { expectTypeOf, test } from "vite-plus/test";
import type { ModalContentProps } from "#/src/ModalContent.tsx";
import type { createParts, PartsOptions } from "#/src/parts.ts";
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

type FallbackKey = keyof NonNullable<PartsOptions<"ModalContent", ModalContentProps>["fallback"]>;

test(
  "createParts takes a fallback only for a lowercase aria- attribute, the form every source of that attribute is written in",
  { tags: ["rule:component-one-shape-function"] },
  () => {
    expectTypeOf<"aria-labelledby">().toExtend<FallbackKey>();
    expectTypeOf<"id">().not.toExtend<FallbackKey>();
    expectTypeOf<"title">().not.toExtend<FallbackKey>();
  },
);
