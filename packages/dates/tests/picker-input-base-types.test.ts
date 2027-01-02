import { expectTypeOf, test } from "vite-plus/test";
import type { PickerInputBaseProps } from "#/src/PickerInputBase.tsx";

test("a function of classes receives where the input keeps its distance", () => {
  const classes: PickerInputBaseProps["classes"] = (_theme, _props, context) => {
    expectTypeOf(context).toEqualTypeOf<
      | { readonly offsetTop: boolean | undefined; readonly offsetBottom: boolean | undefined }
      | undefined
    >();
    return { input: context?.offsetTop ? "under-the-label" : "first" };
  };
  expectTypeOf(classes).toBeFunction();
});
