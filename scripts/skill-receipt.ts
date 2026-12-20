export type Receipt = { readonly skill: string; readonly digest: string };

type ShardReceipt = Receipt & { readonly shard: number; readonly shards: number };

type ReceiptEntry = Receipt | { readonly malformed: string };

export const receiptLine = "- Skill checks: ";

const shardPrefix = (shard: number, shards: number) => `- Skill checks shard ${shard}/${shards}: `;

const entryPattern = /^(\S+) ([0-9a-f]{12})$/;

const shardPattern = /^- Skill checks shard (\d+)\/(\d+): ([a-z0-9-]+) ([0-9a-f]{12})$/;

const ciTimestamp = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z /;

const entryText = ({ skill, digest }: Receipt) => `${skill} ${digest}`;

export function receiptLineOf(receipts: readonly Receipt[]): string {
  return `${receiptLine}${receipts.map(entryText).join(", ")}`;
}

export function shardReceiptLineOf(
  shard: { readonly index: number; readonly count: number },
  receipts: readonly Receipt[],
): string {
  return `${shardPrefix(shard.index, shard.count)}${receipts.map(entryText).join(", ")}`;
}

function receiptLineBody(line: string): string | undefined {
  const text = line.replace(/\r$/, "").replace(ciTimestamp, "");
  return text.startsWith(receiptLine) ? text.slice(receiptLine.length) : undefined;
}

export function entriesOfReceiptLine(line: string): ReceiptEntry[] {
  const body = receiptLineBody(line);
  if (body === undefined) return [];
  return body
    .split(",")
    .map((text) => text.trim())
    .filter((text) => text.length > 0)
    .map((text) => {
      const match = entryPattern.exec(text);
      return match === null
        ? { malformed: text }
        : { skill: match[1] ?? "", digest: match[2] ?? "" };
    });
}

export function validReceipts(entries: readonly ReceiptEntry[]): Receipt[] {
  return entries.filter((entry): entry is Receipt => "skill" in entry);
}

export function receiptsOfReceiptLine(line: string): Receipt[] {
  return validReceipts(entriesOfReceiptLine(line));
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
      };
}
