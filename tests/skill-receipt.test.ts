import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  entriesOfReceiptLine,
  receiptLineOf,
  shardReceiptLineOf,
  shardReceiptOf,
} from "#/scripts/skill-receipt.ts";
import { assertProperty } from "#/tests/support/properties.ts";

const receipts = fc.array(
  fc.record({
    skill: fc.stringMatching(/^[a-z][a-z0-9-]{0,20}$/),
    digest: fc.stringMatching(/^[0-9a-f]{12}$/),
  }),
  { minLength: 1, maxLength: 6 },
);

test("the entries of a receipt line are the receipts it was written from", async (context) => {
  await assertProperty(
    context,
    fc.property(receipts, (written) => {
      expect(entriesOfReceiptLine(receiptLineOf(written))).toEqual(written);
    }),
  );
});

test("a shard receipt line reads back as its shard, its count and its receipt", async (context) => {
  await assertProperty(
    context,
    fc.property(
      receipts,
      fc.integer({ min: 1, max: 9 }),
      fc.integer({ min: 1, max: 9 }),
      (written, index, count) => {
        const [only] = written;
        const line = shardReceiptLineOf({ index, count }, [only as (typeof written)[number]]);
        expect(shardReceiptOf(line)).toEqual({ ...only, shard: index, shards: count });
      },
    ),
  );
});

test("a line that is not a receipt line gives no entry and no shard receipt", () => {
  expect(entriesOfReceiptLine("- Thermos: no Medium or higher at abc1234")).toEqual([]);
  expect(entriesOfReceiptLine("- Skill checks: verify-form")).toEqual([
    { malformed: "verify-form" },
  ]);
  expect(shardReceiptOf("- Skill checks: verify-form 0123456789ab")).toBeUndefined();
});
