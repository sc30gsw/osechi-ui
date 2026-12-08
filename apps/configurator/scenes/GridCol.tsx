import { Grid, type GridColProps } from "@osechi/core";

export function Demo(props: GridColProps) {
  return (
    <Grid>
      <Grid.Col {...props}>The configured column</Grid.Col>
      <Grid.Col span="auto">The rest</Grid.Col>
    </Grid>
  );
}
