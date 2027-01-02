import { defineRule, type ESTree } from "vite-plus/lint/plugins";

const waits: ReadonlySet<string> = new Set(["expect.poll", "vi.waitFor", "vi.waitUntil"]);

const message =
  "This wait gives up after one second by the clock. A browser on a busy machine can draw no frame in that second, so the test fails though the component is right. Wait with `soon` of packages/core/spec/fixtures.ts, which gives up only after 60 drawn frames and one second. A wait for something that takes longer by design states its own `timeout`.";

function isWait(callee: ESTree.Node): boolean {
  if (callee.type !== "MemberExpression" || callee.computed) return false;
  const { object, property } = callee;
  return (
    object.type === "Identifier" &&
    property.type === "Identifier" &&
    waits.has(`${object.name}.${property.name}`)
  );
}

function statesItsLimit(options: ESTree.Node | undefined): boolean {
  if (options === undefined) return false;
  if (options.type !== "ObjectExpression") return true;
  return options.properties.some(
    (option) =>
      option.type === "SpreadElement" ||
      (option.key.type === "Identifier" && option.key.name === "timeout"),
  );
}

export const rule = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        if (isWait(node.callee) && !statesItsLimit(node.arguments[1])) {
          context.report({ node: node.callee, message });
        }
      },
    };
  },
});
