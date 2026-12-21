import { Box, Space } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { spaceSectionId } from "#/src/sections/space-setups.ts";

export function SpaceSection() {
  return (
    <Box component="section" id={spaceSectionId} aria-label="Space">
      <p>Above the space</p>
      <Space h={{ base: "md", md: "xl" }} ref={refOf("Space")} />
      <p>Below the space</p>
      <Box display="flex">
        <span>Before the space</span>
        <Space w="lg" />
        <span>After the space</span>
      </Box>
      <p>Above the pinned space</p>
      <Space h="xl" mih="xs" />
      <p>Below the pinned space</p>
      <p>Above the space with a blank mih</p>
      <Space h="xl" mih={{ base: " " }} />
      <p>Above the space with mih from md</p>
      <Space h="xl" mih={{ md: "xs" }} />
      <p>Above the space with mih from md over h from lg</p>
      <Space h={{ base: "md", lg: "xl" }} mih={{ md: "xs" }} />
      <Box display="flex">
        <span>Before the space with miw from md</span>
        <Space w="lg" miw={{ md: "xs" }} />
      </Box>
      <p>A short column holding a space</p>
      <Box
        display="flex"
        h={4}
        mb="xl"
        style={{ "flex-direction": "column", outline: "1px dashed" }}
      >
        <Space h="xl" w="xl" bg="blue.3" />
      </Box>
      <p>A short column holding a space with an empty mih</p>
      <Box
        display="flex"
        h={4}
        mb="xl"
        style={{ "flex-direction": "column", outline: "1px dashed" }}
      >
        <Space h="xl" w="xl" bg="blue.3" mih="" />
      </Box>
    </Box>
  );
}

placeOnPage(SpaceSection, 230);
