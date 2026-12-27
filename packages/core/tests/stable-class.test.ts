import { expect, expectTypeOf, test } from "vite-plus/test";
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
