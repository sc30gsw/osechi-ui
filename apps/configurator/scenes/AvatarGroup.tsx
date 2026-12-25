import { Avatar, type AvatarGroupProps } from "@osechi/core";

export function Demo(props: AvatarGroupProps) {
  return (
    <Avatar.Group {...props}>
      <Avatar name="Ada Lovelace" color="initials" />
      <Avatar name="Grace Hopper" color="initials" />
      <Avatar name="Mina Sato" color="initials" />
      <Avatar>+5</Avatar>
    </Avatar.Group>
  );
}
