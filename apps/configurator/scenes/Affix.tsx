import { Affix, type AffixProps, Box, Button } from "@osechi/core";

export function Demo(props: AffixProps) {
  return (
    <Box h={160} w="100%" p="md" style={{ contain: "paint" }}>
      Your orders
      <Affix {...props}>
        <Button>Ask us</Button>
      </Affix>
    </Box>
  );
}
