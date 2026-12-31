import { Switch, type SwitchGroupProps, Stack } from "@osechi/core";

export function Demo(props: SwitchGroupProps) {
  return (
    <Switch.Group {...props}>
      <Stack>
        <Switch label="Tokyo" value="Tokyo" />
        <Switch label="Osaka" value="Osaka" />
        <Switch label="Kyoto" value="Kyoto" />
      </Stack>
    </Switch.Group>
  );
}
