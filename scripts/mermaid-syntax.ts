import { JSDOM } from "jsdom";
import { type Markdown } from "#/scripts/markdown.ts";

const reasonLines = 4;
const stateChart = /^\s*stateDiagram/m;
const regionAdvice =
  "Redraw the chart with the statechart of the tla skill instead of editing its text. The `--` that splits parallel regions stands on a line of its own inside the `state … {` block that holds them, never between two blocks.";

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
    const text = lines.join("\n");
    try {
      await mermaid.parse(text);
    } catch (error) {
      const advice = stateChart.test(text) ? `\n${regionAdvice}` : "";
      problems.push(
        `The mermaid chart number ${index + 1} of the body does not parse, so GitHub shows "Unable to render rich display" for it:\n${reasonOf(error)}${advice}`,
      );
    }
  }
  return problems;
}
