import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { MaskInput } = (await import("#/dist/index.js")) as typeof Library;

test("the server writes the value in its mask, and an empty mask where it always shows", () => {
  const written = (view: () => ReturnType<typeof MaskInput>) =>
    /<input[^>]*? value="?([^">]*)/.exec(renderToString(view))?.[1];
  expect(written(() => <MaskInput mask="(999) 999" value="1234" />)).toBe("(123) 4");
  expect(written(() => <MaskInput mask="99/99" defaultValue="1" alwaysShowMask />)).toBe("1_/__");
});
