import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  entriesOfReceiptLine,
  receiptLineOf,
  receiptsOfReceiptLine,
  shardReceiptLineOf,
  shardReceiptOf,
} from "#/scripts/skill-receipt.ts";
import { assertProperty } from "#/tests/support/properties.ts";
import { repositoryRoot, scriptFiles } from "#/tests/support/workspace.ts";

const receipt = fc.record({
  skill: fc.stringMatching(/^[a-z][a-z0-9-]{0,20}$/),
  digest: fc.stringMatching(/^[0-9a-f]{12}$/),
});

const receipts = fc.array(receipt, { minLength: 1, maxLength: 6 });

test(
  "the entries of a receipt line are the receipts it was written from",
  { tags: ["rule:skill-receipt-line-one-module"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(receipts, (written) => {
        expect(entriesOfReceiptLine(receiptLineOf(written))).toEqual(written);
      }),
    );
  },
);

test(
  "a shard receipt line reads back as its shard, its count and its receipt",
  { tags: ["rule:skill-receipt-line-one-module"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        receipt,
        fc.integer({ min: 1, max: 9 }),
        fc.integer({ min: 1, max: 9 }),
        (written, index, count) => {
          const line = shardReceiptLineOf({ index, count }, [written]);
          expect(shardReceiptOf(line)).toEqual({ ...written, shard: index, shards: count });
        },
      ),
    );
  },
);

test(
  "a line that is not a receipt line gives no entry and no shard receipt",
  { tags: ["rule:skill-receipt-line-one-module"] },
  () => {
    expect(entriesOfReceiptLine("- Thermos: no Medium or higher at abc1234")).toEqual([]);
    expect(entriesOfReceiptLine("- Skill checks: verify-form")).toEqual([
      { malformed: "verify-form" },
    ]);
    expect(shardReceiptOf("- Skill checks: verify-form 0123456789ab")).toBeUndefined();
  },
);

test(
  "a receipt line is read only at the start, after an optional CI timestamp, and the valid reader drops a malformed entry",
  { tags: ["rule:skill-receipt-line-one-module"] },
  () => {
    const line = "- Skill checks: verify-form 0123456789ab";
    expect(entriesOfReceiptLine(`prefix ${line}`)).toEqual([]);
    expect(receiptsOfReceiptLine(`2026-12-17T10:00:02.0000000Z ${line}, verify-form\r`)).toEqual([
      { skill: "verify-form", digest: "0123456789ab" },
    ]);
  },
);

test(
  "no script but scripts/skill-receipt.ts spells the receipt line's prefix",
  { tags: ["rule:skill-receipt-line-one-module"] },
  () => {
    const spelling = scriptFiles
      .filter((file) => file.startsWith("scripts/") && file !== "scripts/skill-receipt.ts")
      .filter((file) =>
        readFileSync(join(repositoryRoot, file), "utf8").includes("- Skill checks"),
      );

    expect(
      spelling,
      "Import the prefix, the writers and the readers from scripts/skill-receipt.ts.",
    ).toEqual([]);
  },
);
