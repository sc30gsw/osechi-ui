import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { FloatingWindow } = library;

beforeAll(linkLibraryStylesheets);

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

test("on a touch screen a resize handle takes a press in 44 by 44 pixels, and a finger on it scrolls nothing", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <FloatingWindow withinPortal={false} dimensions={{ initialWidth: 200, initialHeight: 150 }}>
        <FloatingWindow.ResizeHandle />
      </FloatingWindow>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const handle = host.querySelector('[role="separator"]');
  if (handle === null) throw new Error("The handle is not rendered.");
  expect(getComputedStyle(handle).touchAction).toBe("none");
  const pressed = await commands.pressAreaOnATouchScreen(
    `<!doctype html><style>${stylesOfThePage()}</style>${host.innerHTML}`,
    '[role="separator"]',
  );
  expect(pressed).toEqual({ width: 44, height: 44 });
});
