import { expectTypeOf, test } from "vite-plus/test";
import type { StyleProps } from "#/src/style-props.ts";
import type { TooltipProps } from "#/src/Tooltip.tsx";
import type { TooltipFloatingProps } from "#/src/TooltipFloating.tsx";

type Placing<Props> = {
  [Key in keyof Props & keyof StyleProps]-?: [NonNullable<Props[Key]>] extends [never]
    ? Key
    : never;
}[keyof Props & keyof StyleProps];

type PlacedByTheComponent =
  | "m"
  | "mx"
  | "my"
  | "mt"
  | "mb"
  | "ml"
  | "mr"
  | "ms"
  | "me"
  | "mis"
  | "mie"
  | "pos"
  | "inset"
  | "top"
  | "left"
  | "bottom"
  | "right";

test("Tooltip and Tooltip.Floating refuse the style props that place them, and take the others", () => {
  expectTypeOf<Placing<TooltipProps>>().toEqualTypeOf<PlacedByTheComponent>();
  expectTypeOf<Placing<TooltipFloatingProps>>().toEqualTypeOf<PlacedByTheComponent>();
  expectTypeOf<{ label: "Saves"; p: "md"; w: 200; maw: "100%" }>().toExtend<TooltipProps>();
});
