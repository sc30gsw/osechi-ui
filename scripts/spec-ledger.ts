import { join } from "node:path";
import { runnerImport } from "vite-plus";
import { describeLook, type FunctionStatus, type LookStatus } from "#/packages/core/spec/format.ts";
import type * as Gaps from "#/packages/core/spec/gaps.ts";
import type * as LookReference from "#/packages/core/spec/look/reference.ts";
import type * as Registry from "#/packages/core/spec/registry.ts";
import type { PrimitiveStatus } from "#/packages/primitives/spec/format.ts";
import type * as PrimitivesRegistry from "#/packages/primitives/spec/registry.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

async function throughVite<Module>(file: string): Promise<Module> {
  return (await runnerImport<Module>(join(repositoryRoot, file))).module;
}

const { behaviourGapItems } = await throughVite<typeof Gaps>("packages/core/spec/gaps.ts");
const { functionSpecs, lookSpecs } = await throughVite<typeof Registry>(
  "packages/core/spec/registry.ts",
);
const { visualReferenceRelease } = await throughVite<typeof LookReference>(
  "packages/core/spec/look/reference.ts",
);
const { primitiveSpecs } = await throughVite<typeof PrimitivesRegistry>(
  "packages/primitives/spec/registry.ts",
);

function statusOf(status: FunctionStatus | LookStatus | PrimitiveStatus): string {
  if (status === "holds") return "holds";
  const fails = typeof status.fails === "string" ? status.fails : JSON.stringify(status.fails);
  return `pending until ${status.until}, fails with ${fails}`;
}

const ledger = [
  ["reference", "look", visualReferenceRelease],
  ...functionSpecs.flatMap(([section, spec]) =>
    spec.entries.map((entry) => [
      "function",
      section,
      entry.says,
      statusOf(entry.status),
      entry.id ?? "",
    ]),
  ),
  ...primitiveSpecs.flatMap(([section, spec]) =>
    spec.entries.map((entry) => [
      "function",
      section,
      entry.says,
      statusOf(entry.status),
      entry.id,
    ]),
  ),
  ...lookSpecs.flatMap(([section, spec]) =>
    spec.map((entry) => ["look", section, describeLook(entry), statusOf(entry.status)]),
  ),
  ...Object.entries(behaviourGapItems).map(([item, gap]) => [
    "behaviour",
    item,
    gap.says,
    `specified by ${gap.specifiedBy}`,
  ]),
];

process.stdout.write(ledger.map((line) => `${line.join("\t")}\n`).join(""));
