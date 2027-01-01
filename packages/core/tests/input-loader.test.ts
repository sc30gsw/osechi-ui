import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";

test.each(["left", "right"] as const)(
  "the loader on the %s of an Input is half as wide as the section there",
  (loadingPosition) => {
    const html = render("Input", { loading: true, loadingPosition });
    expect(html).toContain(`calc(var(--input-${loadingPosition}-section-width,`);
  },
);
