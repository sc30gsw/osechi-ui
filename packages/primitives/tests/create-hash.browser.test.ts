import * as fc from "fast-check";
import { afterEach, expect, test } from "vite-plus/test";
import { createHash } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

function clearHash(): void {
  const address = new URL(window.location.href);
  address.hash = "";
  window.history.replaceState(window.history.state, "", address);
}

afterEach(clearHash);

test("for generated text it shows the hash that the browser's URL parser gives, with one # added where the text has none", async (context) => {
  const [hash, setHash] = mount(() => createHash());

  await assertProperty(
    context,
    fc.property(fc.string({ unit: "binary", maxLength: 12 }), (text) => {
      const expected = new URL(window.location.href);
      expected.hash = text.startsWith("#") ? text.slice(1) : text;
      setHash(text);
      flush();
      expect([hash(), window.location.hash]).toEqual([expected.hash, expected.hash]);
    }),
    { numRuns: 60 },
  );
});
