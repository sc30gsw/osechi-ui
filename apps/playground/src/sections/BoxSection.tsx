import { Box, Button } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { boxSectionId } from "#/src/sections/box-setups.ts";

export function BoxSection() {
  return (
    <Box
      component="section"
      id={boxSectionId}
      aria-label="Style props"
      p={{ base: "xs", xs: "sm", md: "lg" }}
      ref={refOf("Box")}
    >
      <Button bg="error">Background from a style prop</Button>
      <Box mt="xl">Style prop margin</Box>
      <Box mt="xl" class="roomy">
        Consumer class margin
      </Box>
      <Box mt="xl" class="roomy" style={{ "margin-top": "var(--playground-pinned-margin)" }}>
        Consumer style margin
      </Box>
      <Box p={{ base: "xs", md: "lg" }} pt={0}>
        Longhand padding
      </Box>
      <Box mt="xl">
        <Box mt="unset">Unset margin</Box>
      </Box>
      <Box variant="">Empty variant</Box>
      <Box>No variant</Box>
      <Box hiddenFrom="md">Hidden from md</Box>
      <Box visibleFrom="md">Visible from md</Box>
      <Box hidden display="flex">
        Hidden with a display
      </Box>
      <Box hidden="until-found" display="flex">
        Hidden until found with a display
      </Box>
      <Box ff="Courier New, monospace">Monospace family by name</Box>
      <Box ff="monospace">Monospace family by keyword</Box>
      <Box bd="2 solid red.6" p="xs">
        Border from the theme
      </Box>
      <Box pt="lg">
        <Box mt="-xs">Negative spacing margin</Box>
      </Box>
      <Box c="dimmed">Dimmed text</Box>
      <Box bd="solid error" p="0 calc(10px * 2 + 4px)">
        Border with no width
      </Box>
    </Box>
  );
}

placeOnPage(BoxSection, 210);
