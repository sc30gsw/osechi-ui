import { expectTypeOf, test } from "vite-plus/test";
import type { SolixTheme, Tabs } from "#/src/index.ts";

type Entries = NonNullable<SolixTheme["components"]>;
type DefaultsOf<Name extends keyof Entries> = NonNullable<
  NonNullable<Entries[Name]>["defaultProps"]
>;
type FixedBy<Component extends { withProps: (fixed: never) => unknown }> = Parameters<
  Component["withProps"]
>[0];

test("a theme's defaultProps and withProps take no value, defaultValue or onChange", () => {
  expectTypeOf<DefaultsOf<"Tabs">>().toHaveProperty("orientation");
  expectTypeOf<FixedBy<typeof Tabs>>().toHaveProperty("orientation");
  expectTypeOf<DefaultsOf<"Tabs">>().not.toHaveProperty("value");
  expectTypeOf<DefaultsOf<"Tabs">>().not.toHaveProperty("defaultValue");
  expectTypeOf<DefaultsOf<"Tabs">>().not.toHaveProperty("onChange");
  expectTypeOf<FixedBy<typeof Tabs>>().not.toHaveProperty("value");
  expectTypeOf<FixedBy<typeof Tabs>>().not.toHaveProperty("defaultValue");
  expectTypeOf<FixedBy<typeof Tabs>>().not.toHaveProperty("onChange");
});
