import { Grid, type GridProps } from "@solix/core";

export function Demo(props: GridProps) {
  return (
    <Grid {...props}>
      <Grid.Col span={4}>One</Grid.Col>
      <Grid.Col span={4}>Two</Grid.Col>
      <Grid.Col span={4}>Three</Grid.Col>
    </Grid>
  );
}
