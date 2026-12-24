import { expect, test } from "vite-plus/test";
import { createOrientation } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";

test("it gives the browser's own orientation, or the defaults where the browser has none", () => {
  const orientation = mount(() =>
    createOrientation({ defaultAngle: 45, defaultType: "portrait-secondary" }),
  );
  const own: ScreenOrientation | undefined = Reflect.get(screen, "orientation");
  expect([orientation.angle(), orientation.type()]).toEqual([
    own?.angle ?? 45,
    own?.type ?? "portrait-secondary",
  ]);
});
