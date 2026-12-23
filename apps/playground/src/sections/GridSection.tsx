import { Box, Grid } from "@osechi/core";
import { createMemo, For, Loading } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { gridSectionId, wideGridColumns, wideRowsName } from "#/src/sections/grid-setups.ts";

const containerBreakpoints = {
  xs: "10em",
  sm: "15em",
  md: "20em",
  lg: "25em",
  xl: "30em",
} as const;

const lateColumnDelay = 300;

function StreamedColumn() {
  const span = createMemo(async () => {
    await Promise.resolve();
    return 6;
  });
  return <Grid.Col span={{ base: 12, md: span() }}>Streamed half</Grid.Col>;
}

function LateStreamedColumn() {
  const span = createMemo(async () => {
    await new Promise((resolve) => setTimeout(resolve, lateColumnDelay));
    return 6;
  });
  return <Grid.Col span={{ base: 12, md: span() }}>Last streamed half</Grid.Col>;
}

const outlined = { outline: "1px dashed currentcolor" };

const wideGridWidth = "2200.234375px";

function WideGrid(props: { name: string; count: number }) {
  return (
    <Grid w={wideGridWidth} columns={wideGridColumns} gap="1rem" mb="md">
      <For each={Array.from({ length: props.count }, (_, index) => index + 1)}>
        {(position) => (
          <Grid.Col span={1} bg="surface">
            {`${props.name} ${position}`}
          </Grid.Col>
        )}
      </For>
    </Grid>
  );
}

export function GridSection() {
  return (
    <Box component="section" id={gridSectionId} aria-label="Grid">
      <Grid ref={refOf("Grid")} gap={{ base: "xs", md: "lg" }}>
        <Grid.Col span={{ base: 12, md: 6 }} ref={refOf("GridCol")}>
          Half from md
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>Other half from md</Grid.Col>
      </Grid>
      <Grid mt="md">
        <Grid.Col span={4}>A third</Grid.Col>
        <Grid.Col span={4} offset={4}>
          A third after an offset
        </Grid.Col>
      </Grid>
      <Grid mt="md">
        <Grid.Col span={6} order={{ base: 2, md: 1 }}>
          Ordered one
        </Grid.Col>
        <Grid.Col span={6} order={{ base: 1, md: 2 }}>
          Ordered two
        </Grid.Col>
      </Grid>
      <Grid mt="md">
        <Grid.Col span="content">Content column</Grid.Col>
        <Grid.Col span="auto">Auto column</Grid.Col>
        <Grid.Col span={3}>Fixed column</Grid.Col>
      </Grid>
      <Grid mt="md" columns={24} grow justify="center" align="flex-end" overflow="hidden">
        <Grid.Col span={6} h={80}>
          Grows to half
        </Grid.Col>
        <Grid.Col span={6}>Grows to the other half</Grid.Col>
      </Grid>
      <Box w={480} mt="md">
        <Grid type="container" breakpoints={containerBreakpoints}>
          <Grid.Col span={{ base: 12, md: 6 }}>Half of a wide container</Grid.Col>
          <Grid.Col span={{ base: 12, md: 6 }}>Cell</Grid.Col>
        </Grid>
      </Box>
      <Box w={480} mt="md">
        <Grid type="container" breakpoints={containerBreakpoints}>
          <Loading
            fallback={<Grid.Col span={{ base: 12, md: 6 }}>Waiting for streamed half</Grid.Col>}
          >
            <StreamedColumn />
          </Loading>
          <Grid.Col span={{ base: 12, md: 6 }}>After a streamed column</Grid.Col>
        </Grid>
      </Box>
      <Box w={480} mt="md">
        <Grid type="container" breakpoints={containerBreakpoints}>
          <Grid.Col span={{ base: 12, md: 6 }}>Before a streamed column</Grid.Col>
          <Loading
            fallback={<Grid.Col span={{ base: 12, md: 6 }}>Waiting for the last half</Grid.Col>}
          >
            <LateStreamedColumn />
          </Loading>
        </Grid>
      </Box>
      <Box w={240} mt="md">
        <Grid type="container" breakpoints={containerBreakpoints}>
          <Grid.Col span={{ base: 12, md: 6 }}>All of a narrow container</Grid.Col>
          <Grid.Col span={{ base: 12, md: 6 }}>Cell</Grid.Col>
        </Grid>
      </Box>
      <Box mt="md" style={{ overflow: "hidden" }}>
        <Box w={1024}>
          <Grid type="container">
            <Grid.Col span={{ base: 12, md: 6 }}>Half of a container past md</Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>Cell</Grid.Col>
          </Grid>
        </Box>
        <Box w={960} mt="md">
          <Grid type="container">
            <Grid.Col span={{ base: 12, md: 6 }}>All of a container short of md</Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>Cell</Grid.Col>
          </Grid>
        </Box>
      </Box>
      <Grid mt="md">
        <Grid.Col class="in-a-container-grid">Column of a grid with no type</Grid.Col>
      </Grid>
      <Grid type="container" mt="md">
        <Grid.Col class="in-a-container-grid">Column of a container grid</Grid.Col>
      </Grid>
      <Box w={360} mt="md">
        <Grid gap={0} style={outlined}>
          <Grid.Col span={6}>Styled half</Grid.Col>
          <Grid.Col span={6}>Other styled half</Grid.Col>
        </Grid>
        <Grid gap={0} mt="md" unstyled style={outlined}>
          <Grid.Col span={6}>Unstyled block</Grid.Col>
          <Grid.Col span={6}>Other unstyled block</Grid.Col>
        </Grid>
        <Grid gap="8" mt="md" style={outlined}>
          <Grid.Col span={6}>Spaced half</Grid.Col>
          <Grid.Col span={6}>Other spaced half</Grid.Col>
        </Grid>
        <Grid gap={0} mt="md" w="100%" p={20} style={outlined}>
          <Grid.Col span={6} p={20} bg="surface">
            Padded half
          </Grid.Col>
          <Grid.Col span={6} p={20} bg="surface">
            Other padded half
          </Grid.Col>
        </Grid>
      </Box>
      <Box
        mt="md"
        h={90}
        role="group"
        aria-label={wideRowsName}
        tabindex={0}
        style={{ "overflow-x": "auto", "overflow-y": "hidden" }}
      >
        <Box style={{ transform: "scale(0.5)", "transform-origin": "0 0" }}>
          <WideGrid name="Over" count={wideGridColumns + 1} />
          <WideGrid name="Full" count={wideGridColumns} />
        </Box>
      </Box>
    </Box>
  );
}

placeOnPage(GridSection, 300);
