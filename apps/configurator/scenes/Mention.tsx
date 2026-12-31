import { type MentionProps, Mentions } from "@osechi/core";

export function Demo(props: MentionProps) {
  return (
    <Mentions aria-label="Comment" defaultValue="Hey @[Walter White](walter), ">
      <Mentions.Mention {...props} />
    </Mentions>
  );
}
