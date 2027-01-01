import { expectTypeOf, test } from "vite-plus/test";
import type { Behaviour } from "#/src/headless.ts";
import type { tabs } from "#/src/ui-sdk.ts";

declare const slot: Behaviour<typeof tabs>["slot"];

type Given<Slot extends Parameters<typeof slot>[0]> = Parameters<typeof slot<Slot>>;
type Own = { own: { class: string } };
type Value = { props: () => { value: string } };

test("slot asks for the props that a part needs, and refuses a name that the primitive lacks", () => {
  expectTypeOf<["tab"]>().not.toExtend<Given<"tab">>();
  expectTypeOf<["tab", Own]>().not.toExtend<Given<"tab">>();
  expectTypeOf<["tab", Own & Value]>().toExtend<Given<"tab">>();
  expectTypeOf<["root"]>().toExtend<Given<"root">>();
  expectTypeOf<["root", Own]>().toExtend<Given<"root">>();
  expectTypeOf<"nothing">().not.toExtend<Parameters<typeof slot>[0]>();
});
