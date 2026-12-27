import { expect, expectTypeOf, test } from "vite-plus/test";
import { withSharedLook } from "#/src/shared-look.ts";

const look = { root: { opacity: "a", $$css: true }, icon: { display: "b", $$css: true } } as const;

test("each part holds the declarations of the shared look and its own", () => {
  const own = { root: { height: "c", $$css: true }, icon: {}, label: { color: "d" } } as const;

  expect(withSharedLook(look, own)).toEqual({
    root: { opacity: "a", height: "c", $$css: true },
    icon: { display: "b", $$css: true },
    label: { color: "d" },
  });
});

test("a component cannot set a property that the shared look sets, nor leave out a part it draws", () => {
  type Styles = Record<string, Record<string, unknown>>;
  type OwnOf<Own extends Styles> = Parameters<typeof withSharedLook<typeof look, Own>>[1];
  type Tall = { root: { height: string }; icon: { color: string } };
  type Clear = { root: { opacity: string }; icon: { color: string } };
  type WithoutIcon = { root: { height: string } };

  expectTypeOf<Tall>().toExtend<OwnOf<Tall>>();
  expectTypeOf<Clear>().not.toExtend<OwnOf<Clear>>();
  expectTypeOf<WithoutIcon>().not.toExtend<OwnOf<WithoutIcon>>();
});
