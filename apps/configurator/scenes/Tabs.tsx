import { Tabs, type TabsProps } from "@osechi/core";

export function Demo(props: TabsProps) {
  return (
    <Tabs {...props}>
      <Tabs.List aria-label="Mail">
        <Tabs.Tab value="inbox">Inbox</Tabs.Tab>
        <Tabs.Tab value="drafts">Drafts</Tabs.Tab>
        <Tabs.Tab value="sent">Sent</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="inbox">Inbox panel</Tabs.Panel>
      <Tabs.Panel value="drafts">Drafts panel</Tabs.Panel>
      <Tabs.Panel value="sent">Sent panel</Tabs.Panel>
    </Tabs>
  );
}
