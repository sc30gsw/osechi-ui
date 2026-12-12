import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { test } from "#/tests/support/e2e-playground.ts";

describe("Overlay in a freshly hydrated page", () => {
  test("Overlay carries no data flag by default, and the centred one carries its variables and content", async ({
    screen,
  }) => {
    const plain = screen.getByTestId("overlay-default");
    const centred = screen.getByTestId("overlay-centered");

    expect(await plain.getAttribute("data-center")).toBeNull();
    expect(await plain.getAttribute("data-fixed")).toBeNull();
    expect(await centred.getAttribute("data-center")).not.toBeNull();
    expect(await screen.getByTestId("overlay-content").textContent()).toBe("Loading");

    const style = (await centred.getAttribute("style")) ?? "";
    expect(style).toContain("--sx-overlay-color:rgb(255, 0, 0)");
    expect(style).toContain("--sx-overlay-opacity:0.3");
    expect(style).toContain("--sx-overlay-filter:blur(2px)");
  });
});
