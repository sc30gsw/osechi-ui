import { renderToStream, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { MaskInput } = (await import("#/dist/index.js")) as typeof Library;

test("the server writes the value in its mask, and an empty mask where it always shows", () => {
  const written = (view: () => ReturnType<typeof MaskInput>) =>
    /<input[^>]*? value="?([^">]*)/.exec(renderToString(view))?.[1];
  expect(written(() => <MaskInput mask="(999) 999" value="1234" />)).toBe("(123) 4");
  expect(written(() => <MaskInput mask="99/99" defaultValue="1" alwaysShowMask />)).toBe("1_/__");
});

test("the server waits for a defaultValue that still loads", async () => {
  const chunks: string[] = [];
  await new Promise<void>((resolve) => {
    renderToStream(() => {
      const value = createMemo(async () => {
        await Promise.resolve();
        return "1234";
      });
      return (
        <Loading fallback="Loading">
          <MaskInput mask="(999) 999" defaultValue={value()} />
        </Loading>
      );
    }).pipe({ write: (chunk: string) => chunks.push(chunk), end: () => resolve() } as never);
  });
  expect(chunks.join("")).toContain("(123) 4");
});
