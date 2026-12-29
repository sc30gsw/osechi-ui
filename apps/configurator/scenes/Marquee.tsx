import { Badge, Marquee, type MarqueeProps } from "@osechi/core";

export function Demo(props: Partial<MarqueeProps>) {
  return (
    <Marquee mah={200} w="100%" {...props}>
      <Badge size="lg">Sencha</Badge>
      <Badge size="lg">Matcha</Badge>
      <Badge size="lg">Hojicha</Badge>
    </Marquee>
  );
}
