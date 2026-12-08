import { Tabs, type TabsPanelProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: TabsPanelProps) {
  const [selected, setSelected] = createSignal<"profile" | "security">("profile");
  const values = () => ({
    profile: props.value,
    security: `${props.value}-security`,
  });
  return (
    <Tabs
      value={values()[selected()]}
      onChange={(value) => setSelected(value === props.value ? "profile" : "security")}
    >
      <Tabs.List aria-label="Account">
        <Tabs.Tab value={props.value}>Profile</Tabs.Tab>
        <Tabs.Tab value={values().security}>Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel {...props}>Profile panel</Tabs.Panel>
      <Tabs.Panel value={values().security}>Security panel</Tabs.Panel>
    </Tabs>
  );
}
