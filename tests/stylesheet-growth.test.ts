import { expect, test } from "vite-plus/test";
import { allowedGrowth, growthProblem, growthReport } from "#/scripts/stylesheet-growth.ts";

const before = { "@osechi/core": 43_244, "@osechi/dates": 2_563 };
const grownBy = (bytes: number) => ({ ...before, "@osechi/core": 43_244 + bytes });
const cssWideKeywords = 6_852;

test(
  "a pull request may add the size of one large component to the stylesheets, whatever they weigh already, and no more",
  { tags: ["rule:stylesheet-growth"] },
  () => {
    const adding = (bytes: number) =>
      growthProblem({ before, after: grownBy(bytes), messages: "feat(core): add a part" });

    expect(adding(-300)).toBeUndefined();
    expect(adding(allowedGrowth)).toBeUndefined();
    expect(adding(allowedGrowth + 1)).toContain(`adds ${allowedGrowth + 1} bytes`);
    expect(adding(cssWideKeywords)).toContain(`"Stylesheet-Growth: ${cssWideKeywords} bytes, `);
  },
);

test(
  "the growth counts the stylesheet of every package, a new one included, and what one loses pays for what another gains",
  { tags: ["rule:stylesheet-growth"] },
  () => {
    const after = { "@osechi/core": 42_244, "@osechi/dates": 2_563, "@osechi/charts": 3_100 };

    expect(growthProblem({ before, after, messages: "" })).toContain("adds 2100 bytes");
    expect(
      growthProblem({ before, after: { ...after, "@osechi/core": 42_000 }, messages: "" }),
    ).toBeUndefined();
    expect(growthReport({ before, after })).toBe(
      "stylesheets, gzip: 45807 to 47907 bytes (+2100)\n  @osechi/charts 0 to 3100 (+3100)\n  @osechi/core 43244 to 42244 (-1000)",
    );
  },
);

test(
  "a line of a commit message that gives the size and a reason allows that much, and nothing else in a message does",
  { tags: ["rule:stylesheet-growth"] },
  () => {
    const saying = (line: string) =>
      growthProblem({
        before,
        after: grownBy(cssWideKeywords),
        messages: `feat(core): take CSS keywords\n\n${line}\n`,
      });

    expect(saying("Stylesheet-Growth: 6852 bytes, a class for each keyword")).toBeUndefined();
    expect(saying("Stylesheet-Growth: 6851 bytes, a class for each keyword")).toBeDefined();
    expect(saying("Stylesheet-Growth: 6852 bytes")).toBeDefined();
    expect(saying("The stylesheet grows by 6852 bytes, a class for each keyword")).toBeDefined();
  },
);
