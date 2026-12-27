export type Receipt = { readonly skill: string; readonly digest: string };

export type NeededShard = {
  readonly skill: string;
  readonly shard: number;
  readonly shards: number;
};

type ShardReceipt = Receipt & {
  readonly shard: number;
  readonly shards: number;
  readonly needs: readonly NeededShard[];
};

const receiptLine = "- Skill checks: ";

const shardPrefix = (shard: number, shards: number) => `- Skill checks shard ${shard}/${shards}: `;

const entryPattern = /^(\S+) ([0-9a-f]{12})$/;

const shardPattern =
  /^- Skill checks shard (\d+)\/(\d+): ([a-z0-9-]+) ([0-9a-f]{12})((?: \+ [a-z0-9-]+ \d+\/\d+)*)$/;

const neededPattern = / \+ ([a-z0-9-]+) (\d+)\/(\d+)/g;

const ciTimestamp = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z /;

const entryText = ({ skill, digest }: Receipt) => `${skill} ${digest}`;

export function receiptLineOf(receipts: readonly Receipt[]): string {
  return `${receiptLine}${receipts.map(entryText).join(", ")}`;
}

export function shardReceiptLineOf(
  shard: { readonly index: number; readonly count: number },
  receipts: readonly Receipt[],
  needs: readonly NeededShard[] = [],
): string {
  const needed = needs.map(({ skill, shard, shards }) => ` + ${skill} ${shard}/${shards}`).join("");
  return `${shardPrefix(shard.index, shard.count)}${receipts.map(entryText).join(", ")}${needed}`;
}

function receiptLineBody(line: string): string | undefined {
  const text = line.replace(/\r$/, "").replace(ciTimestamp, "");
  return text.startsWith(receiptLine) ? text.slice(receiptLine.length) : undefined;
}

export function receiptsOfReceiptLine(line: string): Receipt[] {
  return (receiptLineBody(line) ?? "").split(",").flatMap((text) => {
    const [, skill, digest] = entryPattern.exec(text.trim()) ?? [];
    return skill === undefined || digest === undefined ? [] : [{ skill, digest }];
  });
}

export function shardReceiptOf(line: string): ShardReceipt | undefined {
  const match = shardPattern.exec(line.trim().replace(ciTimestamp, ""));
  return match === null
    ? undefined
    : {
        shard: Number(match[1]),
        shards: Number(match[2]),
        skill: match[3] ?? "",
        digest: match[4] ?? "",
        needs: [...(match[5] ?? "").matchAll(neededPattern)].map(([, skill, index, count]) => ({
          skill: skill ?? "",
          shard: Number(index),
          shards: Number(count),
        })),
      };
}
