import { expect, test } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Combobox, InputBase } = library;

test("a click on an InputBase that is the button of a Combobox calls the app's handler and gives it the focus, which WebKit does not", () => {
  const clicks: string[] = [];
  using page = shown(() => (
    <Combobox>
      <Combobox.Target targetType="button">
        <InputBase
          component="button"
          type="button"
          aria-label="Fruit"
          data-testid="target"
          onClick={() => clicks.push("app")}
        />
      </Combobox.Target>
    </Combobox>
  ));
  page.get("target").dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(document.activeElement).toBe(page.get("target"));
  expect(clicks).toEqual(["app"]);
});
