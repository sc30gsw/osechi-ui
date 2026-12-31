import { Box } from "@osechi/core";
import type { ComponentProps } from "solid-js";
import {
  type HookExampleSet,
  HookExamples,
} from "../playground/src/hook-examples/HookExamples.tsx";

export const hookStoryOf =
  <Hooks extends HookExampleSet>(hooks: Hooks) =>
  (hook: keyof Hooks & string) => ({
    render: (args: ComponentProps<typeof Box>) => (
      <Box {...args}>
        <HookExamples of={{ [hook]: hooks[hook] }} />
      </Box>
    ),
  });
