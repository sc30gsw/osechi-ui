import { TextInput, type TextInputProps } from "@solix/core";

export function Demo(props: TextInputProps) {
  return <TextInput aria-label="Name" placeholder="Your name" {...props} />;
}
