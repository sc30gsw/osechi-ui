export type Receipt = { readonly skill: string; readonly digest: string };

type ShardReceipt = Receipt & {
  readonly shard: number;
  readonly shards: number;
  readonly needs: readonly string[];
};

const receiptLine = "- Skill checks: ";

const failureLine = "- Skill checks failed: ";

const shardPrefix = (shard: number, shards: number) => `- Skill checks shard ${shard}/${shards}: `;

const entryPattern = /^(\S+) ([0-9a-f]{12})$/;

const shardPattern =
  /^- Skill checks shard (\d+)\/(\d+): ([a-z0-9-]+) ([0-9a-f]{12})((?: \+ [a-z0-9-]+)*)$/;

const ciTimestamp = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z /;

const entryText = ({ skill, digest }: Receipt) => `${skill} ${digest}`;

export function receiptLineOf(receipts: readonly Receipt[]): string {
  return `${receiptLine}${receipts.map(entryText).join(", ")}`;
}

export function failureLineOf(failures: readonly Receipt[]): string {
  return `${failureLine}${failures.map(entryText).join(", ")}`;
}

export function shardReceiptLineOf(
  shard: { readonly index: number; readonly count: number },
  receipt: Receipt,
  needs: readonly string[] = [],
): string {
  const needed = needs.map((skill) => ` + ${skill}`).join("");
  return `${shardPrefix(shard.index, shard.count)}${entryText(receipt)}${needed}`;
}

function entriesAfter(prefix: string, line: string): Receipt[] {
  const text = line.replace(/\r$/, "").replace(ciTimestamp, "");
  if (!text.startsWith(prefix)) return [];
  return text
    .slice(prefix.length)
    .split(",")
    .flatMap((entry) => {
      const [, skill, digest] = entryPattern.exec(entry.trim()) ?? [];
      return skill === undefined || digest === undefined ? [] : [{ skill, digest }];
    });
}

export function receiptsOfReceiptLine(line: string): Receipt[] {
  return entriesAfter(receiptLine, line);
}

export function failuresOfFailureLine(line: string): Receipt[] {
  return entriesAfter(failureLine, line);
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
        needs: (match[5] ?? "").split(" + ").slice(1),
      };
}
