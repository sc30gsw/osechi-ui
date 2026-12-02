import { Tabs, type TabsListProps } from "@solix/core";

export function Demo(props: TabsListProps) {
  return (
    <Tabs defaultValue="profile">
      <Tabs.List aria-label="Account" {...props}>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="security">Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="security">Security panel</Tabs.Panel>
    </Tabs>
  );
}
