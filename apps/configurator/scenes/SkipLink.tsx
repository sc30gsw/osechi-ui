import { SkipLink, type SkipLinkProps, Stack, Text } from "@osechi/core";

export function Demo(props: SkipLinkProps) {
  return (
    <Stack w="100%" mih={120} style={{ contain: "paint" }}>
      <SkipLink {...props} />
      <Text>Press Tab: the link comes in over the page. Press Enter to go to the content.</Text>
      <Text id={props.target}>Orders of today</Text>
    </Stack>
  );
}
