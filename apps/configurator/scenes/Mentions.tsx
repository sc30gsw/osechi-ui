import { Mentions, type MentionsProps } from "@osechi/core";

export function Demo(props: MentionsProps) {
  return (
    <Mentions {...props}>
      <Mentions.Mention
        data={[
          { id: "walter", display: "Walter White" },
          { id: "jesse", display: "Jesse Pinkman" },
        ]}
      />
    </Mentions>
  );
}
