export type StylesheetSizes = Readonly<Record<string, number>>;

type Growth = {
  readonly before: StylesheetSizes;
  readonly after: StylesheetSizes;
  readonly messages: string;
};

export const allowedGrowth = 2_000;

const declaredLine = /^Stylesheet-Growth: (\d+) bytes, \S.*$/gm;
const declaredExample = (bytes: number) => `Stylesheet-Growth: ${bytes} bytes, <what needs them>`;

function total(sizes: StylesheetSizes): number {
  return Object.values(sizes).reduce((sum, size) => sum + size, 0);
}

function signed(bytes: number): string {
  return bytes > 0 ? `+${bytes}` : String(bytes);
}

export function growthReport({ before, after }: Pick<Growth, "before" | "after">): string {
  const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .toSorted()
    .map((name) => ({ name, from: before[name] ?? 0, to: after[name] ?? 0 }))
    .filter(({ from, to }) => from !== to)
    .map(({ name, from, to }) => `${name} ${from} to ${to} (${signed(to - from)})`);
  return `stylesheets, gzip: ${total(before)} to ${total(after)} bytes (${signed(total(after) - total(before))})${changed.map((line) => `\n  ${line}`).join("")}`;
}

export function growthProblem({ before, after, messages }: Growth): string | undefined {
  const growth = total(after) - total(before);
  const declared = [...messages.matchAll(declaredLine)].map(([, bytes]) => Number(bytes));
  if (growth <= Math.max(allowedGrowth, ...declared)) return undefined;
  return `This change adds ${growth} bytes to the stylesheets a page downloads. One pull request may add ${allowedGrowth}. Read which rules are new in dist/styles.css and write fewer, or give the size and the reason in a commit message, as a line such as "${declaredExample(growth)}".`;
}
