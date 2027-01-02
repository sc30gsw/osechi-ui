import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Toolbar } = library;

export const toolbarTouch: TouchCases = Object.fromEntries(
  (["horizontal", "vertical"] as const).flatMap((orientation) =>
    (["xs", "xl"] as const).map((size) => [
      `Toolbar.Toggle and Toolbar.ToggleItem of a ${orientation} ${size} toolbar`,
      {
        view: () => (
          <Toolbar aria-label="Text" orientation={orientation} size={size}>
            <Toolbar.Toggle>B</Toolbar.Toggle>
            <Toolbar.ToggleGroup type="single" defaultValue="left">
              <Toolbar.ToggleItem value="left">L</Toolbar.ToggleItem>
              <Toolbar.ToggleItem value="right">R</Toolbar.ToggleItem>
            </Toolbar.ToggleGroup>
          </Toolbar>
        ),
      },
    ]),
  ),
);
