import { renderToStream, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { PhoneInput } = (await import("#/dist/index.js")) as typeof Library;

const fieldOf = (html: string) => /<input[^>]*type="?tel[^>]*>/.exec(html)?.[0] ?? "";
const written = (html: string) => / value="?([^">]*)/.exec(fieldOf(html))?.[1];
const button = (html: string) => /<button[^>]*aria-label="([^"]*)"/.exec(html)?.[1];

test("the server writes the number in its country's format, and names the country", () => {
  const html = renderToString(() => <PhoneInput defaultValue="+12025551234" />);
  expect(written(html)).toBe("+1 (202) 555-1234");
  expect(button(html)).toBe("United States");
});

test("the server writes the dial code of the country at the start", () => {
  const html = renderToString(() => <PhoneInput defaultCountry="jp" />);
  expect(written(html)?.trim()).toBe("+81");
  expect(button(html)).toBe("Japan");
});

test("the server waits for a defaultValue that still loads", async () => {
  const chunks: string[] = [];
  await new Promise<void>((resolve) => {
    renderToStream(() => {
      const value = createMemo(async () => {
        await Promise.resolve();
        return "+12025551234";
      });
      return (
        <Loading fallback="Loading">
          <PhoneInput defaultValue={value()} />
        </Loading>
      );
    }).pipe({ write: (chunk: string) => chunks.push(chunk), end: () => resolve() } as never);
  });
  expect(chunks.join("")).toContain("+1 (202) 555-1234");
});
