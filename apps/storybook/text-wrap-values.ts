import type { TextProps } from "@osechi/core";
import type { AlikeGroup } from "#/every-value-judge.ts";

export const textWrapsAlike: readonly AlikeGroup<NonNullable<TextProps["textWrap"]>>[] = [
  {
    values: ["wrap", "pretty"],
    because: {
      kind: "engine",
      engines: ["firefox"],
      reason: "pretty is not read, so the text wraps as it does by default",
    },
  },
];
