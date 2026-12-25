import { expectTypeOf, test } from "vite-plus/test";
import type { PopoverDropdownProps } from "#/src/PopoverDropdown.tsx";
import type { StyleProps } from "#/src/style-props.ts";

type Placing = {
  [Key in keyof PopoverDropdownProps & keyof StyleProps]-?: [
    NonNullable<PopoverDropdownProps[Key]>,
  ] extends [never]
    ? Key
    : never;
}[keyof PopoverDropdownProps & keyof StyleProps];

test("Popover.Dropdown refuses the style props that Popover sets itself, and takes the others", () => {
  expectTypeOf<Placing>().toEqualTypeOf<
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
    | "right"
  >();
  expectTypeOf<{ p: "md"; w: 200; maw: "100%" }>().toExtend<PopoverDropdownProps>();
});
