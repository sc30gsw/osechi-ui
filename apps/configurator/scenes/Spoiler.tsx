import { Spoiler, type SpoilerProps } from "@osechi/core";

export function Demo(props: SpoilerProps) {
  return (
    <Spoiler {...props}>
      <p>Rinse the rice three times, until the water runs clear.</p>
      <p>Leave it in fresh water for half an hour, then drain it.</p>
      <p>Cook it for twelve minutes, and let it stand for ten more.</p>
    </Spoiler>
  );
}
