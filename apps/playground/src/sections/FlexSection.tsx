import { Box, Button, Flex } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { flexSectionId } from "#/src/sections/flex-setups.ts";

export function FlexSection() {
  return (
    <Box component="section" id={flexSectionId} aria-label="Flex">
      <Flex
        ref={refOf("Flex")}
        gap={{ base: "xs", md: "xl" }}
        rowGap="sm"
        direction={{ base: "column", md: "row" }}
        align="center"
        justify="space-between"
        wrap="wrap"
      >
        <Button>First in the flex</Button>
        <Button>Second in the flex</Button>
        <Button>Third in the flex</Button>
      </Flex>
      <Flex component="ul" aria-label="Flex list" gap="lg" justify="center" p={0}>
        <li>One</li>
        <li>Two</li>
      </Flex>
      <Flex role="group" aria-label="Gap of one value" gap="1rem" wrap="wrap" w={360} my="md">
        <Button>One-value gap 1</Button>
        <Button>One-value gap 2</Button>
        <Button>One-value gap 3</Button>
      </Flex>
      <Flex role="group" aria-label="Gap of two values" gap="1rem 2rem" wrap="wrap" w={360} my="md">
        <Button>Two-value gap 1</Button>
        <Button>Two-value gap 2</Button>
        <Button>Two-value gap 3</Button>
      </Flex>
    </Box>
  );
}

placeOnPage(FlexSection, 270);
