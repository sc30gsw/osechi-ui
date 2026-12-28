import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  sizeRadiusMotionNames,
  sizeRadiusMotionValues,
} from "#/src/sections/size-radius-motion-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { computed } from "#/tests/support/playground.ts";

const test = base.extend(showsOnly("../src/sections/SizeRadiusMotionSection.tsx"));
function toggleAndPanel(hydrated: Browser) {
  const page = playwrightPage(hydrated);
  return {
    toggle: page.getByRole("button", { name: sizeRadiusMotionNames.toggle, exact: true }),
    panel: page.getByText(sizeRadiusMotionNames.panel, { exact: true }),
  };
}

function panelsTwoFramesAfterAPress(hydrated: Browser): Promise<number> {
  return toggleAndPanel(hydrated).toggle.evaluate(
    (button, text) =>
      new Promise<number>((resolve) => {
        const count = () =>
          [...document.querySelectorAll("p")].filter(({ textContent }) => textContent === text)
            .length;
        button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(count())));
      }),
    sizeRadiusMotionNames.panel,
  );
}

describe("the Size, radius and motion section in a freshly hydrated page", () => {
  test("the toggle fades the panel out over its duration and back in, and the Button moves with its transitions", async ({
    hydrated,
  }) => {
    const { toggle, panel } = toggleAndPanel(hydrated);

    expect(await computed(toggle, "transition-property")).toBe(
      "transform, background-color, box-shadow",
    );
    await toggle.click();
    await expect.poll(() => panel.evaluate((node) => node.style.opacity)).toBe("0");
    expect(await computed(panel, "transition-duration")).toBe(
      `${sizeRadiusMotionValues.duration / 1000}s`,
    );
    await expect.poll(() => panel.count()).toBe(0);

    await toggle.click();
    await expect.poll(() => panel.evaluate((node) => node.style.opacity)).toBe("1");
    await expect.poll(() => panel.isVisible()).toBe(true);
  });

  test("where the user asks for reduced motion, the panel goes and comes with no transition, and the Button has none", async ({
    app,
    hydrated,
    pagePath,
  }) => {
    await hydrated.emulateMedia({ reducedMotion: "reduce" });
    await openHydrated(app, hydrated, pagePath);
    const { toggle, panel } = toggleAndPanel(hydrated);

    expect(await computed(toggle, "transition-property")).toBe("none");
    expect(await computed(panel, "transition-duration")).toBe("0s");
    expect(await panelsTwoFramesAfterAPress(hydrated)).toBe(0);
    expect(await panelsTwoFramesAfterAPress(hydrated)).toBe(1);
    expect(await computed(panel, "opacity")).toBe("1");
  });
});
