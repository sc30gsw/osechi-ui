import { Tabs, type TabsTabProps } from "@solix/core";

export function Demo(props: TabsTabProps) {
  return (
    <Tabs defaultValue="profile">
      <Tabs.List aria-label="Account">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab {...props}>Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value={props.value}>Security panel</Tabs.Panel>
    </Tabs>
  );
}
