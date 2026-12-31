import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { FloatingWindow } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

test("a window rendered in place has its place, its size and the value of its handle in the server's markup", () => {
  const markup = renderToString(() => (
    <FloatingWindow
      withinPortal={false}
      initialPosition={{ top: 20, right: 30 }}
      dimensions={{ initialWidth: 500, minWidth: 100, maxWidth: 400 }}
      setPositionRef={() => {
        throw new Error("The server has no window to move.");
      }}
    >
      <FloatingWindow.ResizeHandle />
    </FloatingWindow>
  ));
  const [root, handle] = elementsOf(markup).filter(({ tag }) => tag === "div");
  if (root === undefined || handle === undefined) throw new Error("The window is not written.");
  const [style] = valuesOf(root, "style").map(String);
  for (const written of ["top:20px", "right:30px", "--sx-floating-window-width:400px"]) {
    expect(style).toContain(written);
  }
  expect(valuesOf(handle, "aria-valuenow")).toEqual(["400"]);
});
