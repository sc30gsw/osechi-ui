import { Button, FileButton, type FileButtonProps, Group, Text } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: FileButtonProps<boolean>) {
  const [names, setNames] = createSignal<string[]>([]);
  return (
    <Group>
      <FileButton
        {...props}
        onChange={(picked) => setNames([picked ?? []].flat().map(({ name }) => name))}
      >
        {({ onClick }) => <Button onClick={onClick}>Upload a photo</Button>}
      </FileButton>
      <Text>{names().join(", ") || "Nothing yet"}</Text>
    </Group>
  );
}
