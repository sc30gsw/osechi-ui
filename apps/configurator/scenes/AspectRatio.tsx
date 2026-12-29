import { AspectRatio, type AspectRatioProps, Center } from "@osechi/core";

export function Demo(props: AspectRatioProps) {
  return (
    <AspectRatio {...props}>
      <Center bg="surface">Held to the ratio</Center>
    </AspectRatio>
  );
}
