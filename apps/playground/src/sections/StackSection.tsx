import { Box, Button, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { stackSectionId } from "#/src/sections/stack-setups.ts";

const outlined = { outline: "1px dashed currentcolor" };

export function StackSection() {
  return (
    <Box component="section" id={stackSectionId} aria-label="Stack">
      <Stack ref={refOf("Stack")}>
        <Button>First in the stack</Button>
        <Button>Second in the stack</Button>
        <Button>Third in the stack</Button>
      </Stack>
      <Stack gap="xl" align="center">
        <span>Top of the centred stack</span>
        <span>Bottom of the centred stack</span>
      </Stack>
      <Stack
        role="group"
        aria-label="Laid out by props"
        gap={8}
        align="flex-start"
        w={360}
        h={120}
        my="md"
        style={outlined}
      >
        <Button>Prop stack 1</Button>
        <Button>Prop stack 2</Button>
      </Stack>
      <Stack
        role="group"
        aria-label="Laid out by variables"
        gap={8}
        align="flex-start"
        vars={() => ({
          root: {
            "--stack-gap": "40px",
            "--stack-align": "flex-end",
            "--stack-justify": "flex-end",
          },
        })}
        w={360}
        h={120}
        my="md"
        style={outlined}
      >
        <Button>Variable stack 1</Button>
        <Button>Variable stack 2</Button>
      </Stack>
      <Stack
        role="group"
        aria-label='Laid out by gap="24"'
        gap="24"
        align="flex-start"
        w={360}
        h={120}
        my="md"
        style={outlined}
      >
        <Button>String stack 1</Button>
        <Button>String stack 2</Button>
      </Stack>
      <Box w={360}>
        <Stack role="group" aria-label="Padded to its parent" w="100%" p={20} style={outlined}>
          <Button>Padded stack 1</Button>
        </Stack>
      </Box>
    </Box>
  );
}

placeOnPage(StackSection, 250);
