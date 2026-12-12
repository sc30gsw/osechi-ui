import { JSDOM } from "jsdom";
import { type Markdown } from "#/scripts/markdown.ts";

const reasonLines = 3;

async function loadParser() {
  const { window } = new JSDOM("");
  Object.assign(globalThis, { window, document: window.document });
  const { default: mermaid } = await import("mermaid");
  return mermaid;
}

function reasonOf(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n").slice(0, reasonLines).join("\n").trim();
}

export async function chartSyntaxProblems({ blocks }: Markdown): Promise<string[]> {
  const charts = blocks.filter(({ info, closed }) => closed && info === "mermaid");
  if (charts.length === 0) return [];
  const mermaid = await loadParser();
  const problems: string[] = [];
  for (const [index, { lines }] of charts.entries()) {
    try {
      await mermaid.parse(lines.join("\n"));
    } catch (error) {
      problems.push(
        `The mermaid chart number ${index + 1} of the body does not parse, so GitHub shows "Unable to render rich display" for it:\n${reasonOf(error)}\nRedraw the chart with pstack statechart instead of editing its text. The \`--\` that splits parallel regions stands on a line of its own inside the \`state … {\` block that holds them, never between two blocks.`,
      );
    }
  }
  return problems;
}
