import { Tabs, type TabsPanelProps } from "@solix/core";

export function Demo(props: TabsPanelProps) {
  const otherValue = () => `${props.value}-security`;
  return (
    <Tabs defaultValue={props.value}>
      <Tabs.List aria-label="Account">
        <Tabs.Tab value={props.value}>Profile</Tabs.Tab>
        <Tabs.Tab value={otherValue()}>Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel {...props}>Profile panel</Tabs.Panel>
      <Tabs.Panel value={otherValue()}>Security panel</Tabs.Panel>
    </Tabs>
  );
}
