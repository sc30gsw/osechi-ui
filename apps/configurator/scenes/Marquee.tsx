import { Badge, Marquee, type MarqueeProps } from "@osechi/core";

export function Demo(props: Partial<MarqueeProps>) {
  return (
    <Marquee {...props}>
      <Badge size="lg">Sencha</Badge>
      <Badge size="lg">Matcha</Badge>
      <Badge size="lg">Hojicha</Badge>
    </Marquee>
  );
}
