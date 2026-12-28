import { Box, Code, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Block", "Long line", "Teal", "Violet with white text", "Preview"] as const;

type Toggle = (typeof toggles)[number];

const command = "npm install @osechi/core";

const lines = [
  'import { Button } from "@osechi/core";',
  "",
  "export function Save() {",
  "  return <Button>Save</Button>;",
  "}",
].join("\n");

const afterABlankLine = `\n${command}`;

const longLine = `${command} ${Array.from({ length: 12 }, (_, index) => `@scope/package-${index + 1}`).join(" ")}`;

export function CodeSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const color = () => {
    if (has("Violet with white text")) return "violet.6";
    return has("Teal") ? "teal.1" : undefined;
  };
  return (
    <section id="code" aria-label="Code">
      <h2>Code</h2>
      <Box maw={480} mb="md">
        Run{" "}
        <Code
          ref={refOf("Code")}
          data-testid="code-live"
          tabindex={has("Long line") ? 0 : undefined}
          block={has("Block")}
          color={color()}
          c={has("Violet with white text") ? "white" : undefined}
        >
          {has("Block") ? (has("Long line") ? longLine : lines) : command}
        </Code>{" "}
        in your project.
      </Box>
      <Stack maw={480} mb="md">
        <Code block data-testid="code-after-a-blank-line">
          {afterABlankLine}
        </Code>
        <Code block data-testid="code-preview">
          {has("Preview") ? command : "\n"}
        </Code>
      </Stack>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(CodeSection, 66);
