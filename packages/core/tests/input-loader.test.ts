import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";

test.each(["left", "right"] as const)(
  "the loader on the %s of an Input is half as wide as the section there",
  (loadingPosition) => {
    const html = render("Input", { loading: true, loadingPosition });
    const width = `var\\(--input-${loadingPosition}-section-width,`;
    expect(html).toMatch(new RegExp(`calc\\(${width}[^;"]*\\) / 2\\)`));
  },
);
