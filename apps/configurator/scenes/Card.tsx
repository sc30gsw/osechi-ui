import { Box, Card, type CardProps } from "@osechi/core";

export function Demo(props: CardProps) {
  return (
    <Box bg="var(--osechi-color-body)" p="xl" w="100%">
      <Card {...props}>
        <Card.Section>
          <Box bg="#115e59" c="white" h="100%" p="md">
            Uji tea fields
          </Box>
        </Card.Section>
        <Box p="md">A half-day walk through the fields</Box>
        <Card.Section withBorder inheritPadding>
          3,000 yen
        </Card.Section>
      </Card>
    </Box>
  );
}
