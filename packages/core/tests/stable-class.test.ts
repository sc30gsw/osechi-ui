import { expect, expectTypeOf, test } from "vite-plus/test";
import type { Badge } from "#/src/Badge.tsx";
import { stableClassesLike } from "#/src/stable-class.ts";

test("a component's compiled styles name its classes, one for each part", () => {
  const styles = {
    root: { opacity: "a", $$css: true },
    label: { color: "b", $$css: true },
  } as const;
  const classes = stableClassesLike("Badge", styles);

  expect(classes).toEqual({ root: "osechi-Badge-root", label: "osechi-Badge-label" });
  expectTypeOf(classes).toEqualTypeOf<Record<"root" | "label", string>>();
});

test("a component is no list of parts, but its classes are", () => {
  type Like = Parameters<typeof stableClassesLike>[1];

  expectTypeOf<typeof Badge.classes>().toExtend<Like>();
  expectTypeOf<typeof Badge>().not.toExtend<Like>();
});
