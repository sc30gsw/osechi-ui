import { Box, Grid, SimpleGrid } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";
import {
  gridDetails,
  gridDetailsNames,
  gridDetailsSectionId,
} from "#/src/sections/grid-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function GridDetailsSection() {
  const { has, flip } = createToggles<(typeof gridDetails)[number]>([]);
  return (
    <section id={gridDetailsSectionId} aria-label="Grid details">
      <h2>Grid details</h2>
      <Grid
        role="group"
        aria-label={gridDetailsNames.days}
        w={560}
        columnGap={has("Widen the columns' gaps") ? 64 : 8}
      >
        <Grid.Col span={6} align={has("Put the low cell at the end") ? "flex-end" : undefined}>
          <Box bg="surface">{gridDetailsNames.low}</Box>
        </Grid.Col>
        <Grid.Col span={6}>
          <Box bg="surface" h={96}>
            {gridDetailsNames.tall}
          </Box>
        </Grid.Col>
      </Grid>
      <Grid
        role="group"
        aria-label={gridDetailsNames.steps}
        mt="md"
        w={560}
        gap={8}
        columns={has("Count 24 columns") ? 24 : 12}
      >
        <Grid.Col bg="surface">{gridDetailsNames.whole}</Grid.Col>
        <Grid.Col span={6} bg="surface">
          {gridDetailsNames.six}
        </Grid.Col>
      </Grid>
      <SimpleGrid
        role="group"
        aria-label={gridDetailsNames.boxes}
        mt="md"
        w={560}
        spacing={0}
        minColWidth={120}
        autoFlow={has("Let the boxes fill the row") ? "auto-fit" : "auto-fill"}
        autoRows={has("Make every row 80 pixels high") ? "80px" : undefined}
      >
        <Box bg="surface">First box</Box>
        <Box bg="surface">Second box</Box>
      </SimpleGrid>
      <ToggleButtons names={gridDetails} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(GridDetailsSection, 301);
