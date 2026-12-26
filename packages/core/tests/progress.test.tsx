import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Progress } = (await import("#/dist/index.js")) as typeof Library;

test("on the server a bar with no name points at no label, and a given aria-labelledby stays", () => {
  expect(renderToString(() => <Progress value={40} />)).not.toContain("aria-labelledby");
  expect(
    renderToString(() => (
      <Progress.Root>
        <Progress.Section value={40} aria-labelledby="heading" />
      </Progress.Root>
    )),
  ).toContain('aria-labelledby="heading"');
});
