import { Tabs, type TabsTabProps } from "@solix/core";

export function Demo(props: TabsTabProps) {
  const otherValue = () => `${props.value}-profile`;
  return (
    <Tabs defaultValue={otherValue()}>
      <Tabs.List aria-label="Account">
        <Tabs.Tab value={otherValue()}>Profile</Tabs.Tab>
        <Tabs.Tab {...props}>Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value={otherValue()}>Profile panel</Tabs.Panel>
      <Tabs.Panel value={props.value}>Security panel</Tabs.Panel>
    </Tabs>
  );
}
