import { Box, Card, type CardSectionProps } from "@osechi/core";

export function Demo(props: CardSectionProps) {
  return (
    <Box bg="var(--osechi-color-body)" p="xl" w="100%">
      <Card>
        <Box pb="md">A half-day walk through the fields</Box>
        <Card.Section {...props}>3,000 yen</Card.Section>
        <Box pt="md">Tea at the end</Box>
      </Card>
    </Box>
  );
}
